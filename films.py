from datetime import date
"""Private, per-member MP4 exports. Only metadata lives in the history database."""
import base64
import hashlib
import hmac
import os
import re
import time
from functools import lru_cache
from urllib.parse import quote, urlencode, urlsplit
from zoneinfo import ZoneInfo

import requests
from flask import abort, redirect, render_template, request

from stories import KIND as STORY, VERSIONED_RUNS
from worker import history

FILM = "wrapped-film-v1"
BLOB_API = "https://vercel.com/api/blob"
MAX_BYTES = 64 * 1024 * 1024


def headers():
    token = (os.environ.get("OSW_FILMS_BLOB_READ_WRITE_TOKEN") or os.environ.get("BLOB_READ_WRITE_TOKEN", "")).strip()
    if not token:
        abort(503, "Filmlagringen är inte ansluten.")
    return {"Authorization": "Bearer " + token, "x-api-version": "13"}


def private_location(url, path):
    location = urlsplit(url)
    return (location.scheme == "https" and location.path == "/" + path and
            re.fullmatch(r"[a-zA-Z0-9-]+\.private\.blob\.vercel-storage\.com", location.netloc))


@lru_cache(maxsize=1)
def require_private_store(authorization):
    # A presigned PUT can succeed against a public store. Verify the actual
    # storage hostname before granting the browser access to upload any film.
    path = "wrapped/config/private-store.txt"
    auth = {"Authorization": authorization, "x-api-version": "13"}
    def lookup():
        return requests.get(BLOB_API, headers=auth, params={"url":path}, timeout=15)
    info = lookup()
    if info.status_code == 404:
        requests.put(BLOB_API + "/", params={"pathname":path}, data=b"OpenSverige Wrapped",
                     headers={**auth, "x-vercel-blob-access":"private", "x-add-random-suffix":"0",
                              "x-allow-overwrite":"0", "content-type":"text/plain"}, timeout=15)
        info = lookup()
    if not info.ok or not private_location(info.json().get("url", ""), path):
        abort(503, "Filmer kräver en privat Blob-butik.")


def signed_link(path, operation, url=None, size=None):
    # Vercel Signed URLs. The delegation and signature are safe to send to the
    # browser; the store credential and delegation signing key stay here.
    scope = dict(pathname=path, operations=[operation],
                 validUntil=int(time.time() + (900 if operation == "put" else 1800)) * 1000)
    options = {}
    if operation == "put":
        scope.update(maximumSizeInBytes=size, allowedContentTypes=["video/mp4"])
        options = {"vercel-blob-add-random-suffix": "false", "vercel-blob-allow-overwrite": "false"}
    response = requests.post(BLOB_API + "/signed-token", headers=headers(), json=scope, timeout=15)
    if not response.ok:
        abort(503, "Filmlagringen kunde inte utfärda en länk.")
    keys = response.json()
    fields = {"operation": operation, "pathname": path, **options}
    canonical = "\n".join(sorted(k + "=" + v for k, v in fields.items())).encode()
    signature = hmac.digest(keys["clientSigningToken"].encode(), canonical, hashlib.sha256)
    params = {**options, "vercel-blob-delegation": keys["delegationToken"],
              "vercel-blob-signature": base64.urlsafe_b64encode(signature).rstrip(b"=").decode()}
    if operation == "put":
        url = BLOB_API + "/"
        params["pathname"] = path
    return url + "?" + urlencode(params)


FORMATS = {"editorial": "Din årsberättelse", "stats": "Ditt år i siffror"}


PUBLIC_TYPES = {"stats": "siffror", "editorial": "arsberattelse"}


def short_film_url(key):
    run, digest = key.split("/")
    return "https://wrapped.opensverige.se/f/" + run[:8] + digest[:8]


def public_base(name, fmt):
    nick = re.sub(r"[/\\?#%]+", "-", name).strip(" .") or "medlem"
    return "https://wrapped.opensverige.se/" + quote(nick, safe="") + "/" + PUBLIC_TYPES[fmt]


def numbered_url(db, uid, key, name, fmt):
    base = public_base(name, fmt)
    namespace = base.rsplit("/", 2)[1].lower()
    kind = "film-link-" + fmt
    def existing():
        return db.execute("""select cache_key from public.osw_generated_results
            where member_id=%s and kind=%s and result->>'owner'=%s and result->>'film'=%s""",
            (namespace, kind, uid, key)).fetchone()
    row = existing()
    if not row:
        db.execute("select pg_advisory_xact_lock(hashtextextended(%s,0))", (kind + ":" + namespace,))
        row = existing()
        if not row:
            row = db.execute("""select coalesce(max(cache_key::bigint),0)+1 from public.osw_generated_results
                where member_id=%s and kind=%s""", (namespace, kind)).fetchone()
            history.save_generated(db, namespace, kind, str(row[0]), {"owner":uid,"film":key})
    return base + "-" + str(row[0])


def film_format(value):
    if value not in FORMATS:
        abort(400, "Okänt filmformat.")
    return value


def stats_input(stats):
    """Only disclose the aggregates used on screen for this format."""
    def counts(record, fields):
        return {key: record[key] for key in fields
                if type(record.get(key)) is int and record[key] >= 0}

    totals = counts(stats, ("messages", "days", "reactions"))
    activity = counts(stats.get("activity") or {}, ("longestStreak", "replies"))
    voice = counts(stats.get("voice") or {}, ("minutes",))
    months = {key: n for key, n in (stats.get("months") or {}).items()
              if re.fullmatch(r"2026-(?:0[1-9]|1[0-2])", key) and type(n) is int and n >= 0}
    extra = counts(stats, ("count", "uses"))
    for field in ("channels", "emoji"):
        if isinstance(stats.get(field), str):
            extra[field] = stats[field]
    peak = stats.get("peak") or {}
    if isinstance(peak, dict) and isinstance(peak.get("date"), str):
        try:
            day = date.fromisoformat(peak["date"])
        except ValueError:
            pass
        else:
            if day.year == 2026 and "count" in counts(peak, ("count",)):
                extra["peak"] = {"date": day.isoformat(), "count": peak["count"]}
    return dict(name=stats["name"], avatar=stats.get("avatar"), format="stats",
                activity=activity, months=months, voice=voice, **extra, **totals)


def saved(db, uid, channels):
    rows = db.execute(f"""with runs as ({VERSIONED_RUNS})
        select f.cache_key,f.result,f.saved_at,r.cache_key,r.version,r.result->'channels'
        from public.osw_generated_results f left join runs r on r.cache_key=split_part(f.cache_key,'/',1)
        where f.member_id=%s and f.kind=%s order by f.saved_at desc,f.cache_key""", (uid, STORY, uid, FILM))
    return [dict(key=key, date=when.astimezone(ZoneInfo("Europe/Stockholm")), name=data["name"],
                 share=numbered_url(db, uid, key, data["name"], data.get("format","editorial")),
                 run_id=run_id, version=version, format=data.get("format","editorial"), format_label=FORMATS[data.get("format", "editorial")])
            for key,data,when,run_id,version,source_channels in rows
            if set(data["channels"]) <= channels.keys() and set(source_channels or []) <= channels.keys()]


def snapshots(db, uid, channels):
    rows = db.execute(f"""with runs as ({VERSIONED_RUNS})
        select cache_key,version,saved_at,result->'channels',result->'count',result->'stats'->'days',
               jsonb_array_length(result->'stories')
        from runs order by version desc""", (uid, STORY))
    return [dict(id=key, version=version, date=when.astimezone(ZoneInfo("Europe/Stockholm")),
                 posts=posts, days=days, stories=stories)
            for key,version,when,required,posts,days,stories in rows if set(required) <= channels.keys()]


DM_KIND = "wrapped-premiere-dm-v1"


def premiere_dm(uid, run_id, choice=None):
    key = str(run_id)
    with history.connect() as db:
        db.execute("select pg_advisory_xact_lock(hashtextextended(%s,0))", (f"premiere:{uid}:{key}",))
        state = (history.get_generated(db, uid, DM_KIND, key) or {}).get("state", "off")
        if state == "sent":
            return state
        if choice is not None:
            state = "pending" if choice else "off"
            history.save_generated(db, uid, DM_KIND, key, {"state":state})
        if state != "pending":
            return state
        formats = db.execute("""select distinct coalesce(result->>'format','editorial')
            from public.osw_generated_results where member_id=%s and kind=%s
            and split_part(cache_key,'/',1)=%s""", (uid, FILM, key)).fetchall()
        if not {"stats", "editorial"}.issubset(row[0] for row in formats):
            return state
        auth = {"Authorization":"Bot " + os.environ["DISCORD_BOT_TOKEN"]}
        api = "https://discord.com/api/v10"
        try:
            channel = requests.post(api+"/users/@me/channels", headers=auth,
                                    json={"recipient_id":uid}, timeout=5)
            channel.raise_for_status()
            message = requests.post(f"{api}/channels/{channel.json()['id']}/messages", headers=auth,
                json={"content":"🦞 Dina filmer är klara! Se ditt år i OpenSverige: https://wrapped.opensverige.se/",
                      "allowed_mentions":{"parse":[]}, "enforce_nonce":True,
                      "nonce":hashlib.sha256(f"{uid}:{key}".encode()).hexdigest()[:24]}, timeout=5)
            message.raise_for_status()
            state = "sent"
        except requests.HTTPError as error:
            if error.response.status_code == 403:
                state = "blocked"
        except requests.RequestException:
            pass
        history.save_generated(db, uid, DM_KIND, key, {"state":state})
        return state


def install(app, member_for_request, readable_channels):
    @app.post("/data/films/<uuid:run_id>/premiere-dm")
    def update_premiere_dm(run_id):
        member = member_for_request()
        if not isinstance(member, dict):
            return {"error":"Logga in igen."}, 401
        choices = {"on":True, "off":False, "status":None}
        action = request.form.get("choice")
        if action not in choices:
            abort(400)
        return {"state":premiere_dm(member["user"]["id"], run_id, choices[action])}

    @app.post("/data/films/<uuid:run_id>/<digest>/<action>")
    def save_film(run_id, digest, action):
        member = member_for_request()
        if not isinstance(member, dict):
            return {"error": "Logga in igen för att spara filmen."}, 401
        if not re.fullmatch("[0-9a-f]{64}", digest) or action not in ("upload", "confirm"):
            abort(404)
        selected_format = film_format(request.form.get("format", "editorial"))
        size = request.form.get("size", type=int)
        if not size or not 16 <= size <= MAX_BYTES:
            abort(413)
        uid = member["user"]["id"]
        key = str(run_id) + "/" + digest
        path = f"wrapped/2026/{uid}/{key}.mp4"
        channels = readable_channels(member)
        with history.connect() as db:
            run = history.get_generated(db, uid, STORY, str(run_id))
            if not run or not run["done"] or not set(run["channels"]) <= channels.keys():
                abort(404)
            stored = history.get_generated(db, uid, FILM, key)
            if stored and not stored.get("name"):
                return {"saved": True}
            if stored:
                return {"saved": True, "share": numbered_url(db, uid, key, stored["name"], stored.get("format","editorial"))}
        if action == "upload":
            require_private_store(headers()["Authorization"])
            return {"url": signed_link(path, "put", size=size)}
        # Resolve the path ourselves and verify the stored object before listing it.
        head = requests.get(BLOB_API, headers=headers(), params={"url": path}, timeout=15)
        if not head.ok:
            abort(409, "Filmen har inte sparats än.")
        metadata = head.json()
        url = metadata["url"]
        if (not private_location(url, path)
                or metadata["pathname"] != path or metadata["size"] != size
                or metadata["contentType"] != "video/mp4"):
            abort(409, "Den privata filmen kunde inte verifieras.")
        with requests.get(url, headers={**headers(), "Range": "bytes=0-15"}, stream=True,
                          allow_redirects=False, timeout=15) as media:
            if media.status_code not in (200, 206) or media.raw.read(12)[4:8] != b"ftyp":
                abort(422, "Filen kunde inte verifieras som MP4.")
        with history.connect() as db:
            history.save_generated(db, uid, FILM, key, dict(url=url, name=run["stats"]["name"],
                                   channels=run["channels"], format=selected_format))
            share = numbered_url(db, uid, key, run["stats"]["name"], selected_format)
        premiere_dm(uid, run_id)
        return {"saved": True, "share":share}

    @app.get("/<nick>/siffror-<int:number>", defaults={"fmt":"stats"})
    @app.get("/<nick>/arsberattelse-<int:number>", defaults={"fmt":"editorial"})
    def numbered_film(nick, number, fmt):
        with history.connect() as db:
            alias = history.get_generated(db, quote(nick,safe="").lower(), "film-link-"+fmt, str(number))
            film = history.get_generated(db, alias["owner"], FILM, alias["film"]) if alias else None
        if not film or film.get("format","editorial") != fmt:
            abort(404)
        return serve_public_film(alias["owner"], alias["film"], film["name"], film["url"], fmt)

    @app.get("/f/<code>")
    def short_public_film(code):
        if not re.fullmatch("[a-f0-9]{16}", code):
            abort(404)
        with history.connect() as db:
            rows = db.execute("""select member_id,cache_key,result->>'name',result->>'url',
                coalesce(result->>'format','editorial') from public.osw_generated_results
                where kind=%s and left(cache_key,8)=%s and left(split_part(cache_key,'/',2),8)=%s
                limit 2""", (FILM,code[:8],code[8:])).fetchall()
        if len(rows) != 1:
            abort(404)
        uid, key, name, url, fmt = rows[0]
        if request.args.get("media") != "1":
            with history.connect() as db:
                return redirect(numbered_url(db, uid, key, name, fmt))
        return serve_public_film(uid, key, name, url, fmt)

    @app.get("/<nick>/siffror", defaults={"fmt": "stats"})
    @app.get("/<nick>/arsberattelse", defaults={"fmt": "editorial"})
    def public_film(nick, fmt):
        key = request.args.get("film")
        if key is not None and not re.fullmatch(r"[a-f0-9-]{36}/[a-f0-9]{64}", key):
            abort(404)
        with history.connect() as db:
            rows = db.execute("""select member_id,cache_key,result->>'name',result->>'url'
                from public.osw_generated_results where kind=%s and coalesce(result->>'format','editorial')=%s
                and ((%s::text is not null and cache_key=%s) or
                     (%s::text is null and lower(result->>'name')=lower(%s)))
                order by saved_at desc,cache_key desc""", (FILM,fmt,key,key,key,nick)).fetchall()
        if not rows or len({row[0] for row in rows}) != 1:
            abort(404)
        uid, key, name, url = rows[0]
        base = public_base(name, fmt)
        if base.split("/")[-2].lower() != quote(nick, safe="").lower():
            abort(404)
        if request.args.get("film") and request.args.get("media") != "1":
            return redirect(short_film_url(key))
        return serve_public_film(uid, key, name, url, fmt)

    def serve_public_film(uid, key, name, url, fmt):
        path = f"wrapped/2026/{uid}/{key}.mp4"
        if not private_location(url, path):
            abort(404)
        if request.args.get("media") == "1":
            response = redirect(signed_link(path, "get", url=url))
            response.cache_control.no_store = True
            return response
        return render_template("public-film.html", name=name, title=FORMATS[fmt], fmt=fmt,
                               media=short_film_url(key) + "?media=1")

    @app.get("/filmer/<uuid:run_id>/<digest>")
    def play_film(run_id, digest):
        member = member_for_request()
        if not isinstance(member, dict):
            return member
        if not re.fullmatch("[0-9a-f]{64}", digest):
            abort(404)
        uid = member["user"]["id"]
        with history.connect() as db:
            film = history.get_generated(db, uid, FILM, str(run_id) + "/" + digest)
        if not film or not set(film["channels"]) <= readable_channels(member).keys():
            abort(404)
        path = urlsplit(film["url"]).path.lstrip("/")
        target = signed_link(path, "get", url=film["url"])
        if request.args.get("download") == "1":
            target += "&download=1"
        return redirect(target, code=302)
