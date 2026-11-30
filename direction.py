"""Direct a complete, already reviewed manuscript with bounded illustration primitives."""
import requests

DIRECTOR = """Du regisserar en årsfilm för en medlem i OpenSverige. Läs hela det redan granskade
manuset som data. Behåll dess fakta och ord. Visa ett utgångsläge, en handling och ett resultat.
Låt objekt uppstå, mötas, dela upp sig och förändras över tid. Anpassa dig till allt från skämt
och samtal till hjälp, skapande och projekt. Hitta aldrig på siffror, försäljningar eller framgångar.
Använd stiliserade former. Variera rytm och komposition mellan scener. Avsluta gärna en rörelse
där nästa tar vid. Svara med {"plans":[...]} i exakt samma ordning som scenerna.
Varje plan har {"version":1,"layout":"stage" eller "spread","objects":[...]}.
Tillåtna typer är window, phone, sheet, message, node, scanner, cards, cursor.
Varje objekt har endast type och keys. Ge varje objekt 2–8 nyckelbilder [tid,x,y,storlek].
Alla tal ligger i [0,1]. Tider stiger strikt inom objektet. Tid gäller andel av scenen.
Objektet dyker upp vid första nyckeln och stannar vid sista. Storlek 0 gömmer det.
Använd 1–8 objekt per scen. Planera överlappande rörelser och lämna nedre textytan fri.
Inga extra fält, texter, länkar eller kod. Objekten är illustrationer, inte mätetal."""

def valid(plan):
    if not isinstance(plan,dict) or set(plan)!={"version","layout","objects"} or plan["version"]!=1 or plan["layout"] not in ("stage","spread"):
        return False
    objects=plan["objects"]
    if not isinstance(objects,list) or not 1<=len(objects)<=8:
        return False
    for obj in objects:
        if not isinstance(obj,dict) or set(obj)!={"type","keys"} or obj["type"] not in ("window","phone","sheet","message","node","scanner","cards","cursor"):
            return False
        keys=obj["keys"]
        if not isinstance(keys,list) or not 2<=len(keys)<=8:
            return False
        previous=-1
        for key in keys:
            if not isinstance(key,list) or len(key)!=4 or not all(type(v) in (float,int) and 0<=v<=1 for v in key) or key[0]<=previous:
                return False
            previous=key[0]
    return True

def direct(stories,ask):
    if not stories:
        return
    manuscript=[{k:s.get(k) for k in ("title","story","kind")} for s in stories]
    try:
        plans=ask(DIRECTOR,manuscript)["plans"]
    except (requests.RequestException,KeyError,IndexError,TypeError,ValueError):
        return
    if isinstance(plans,list) and len(plans)==len(stories):
        for story,plan in zip(stories,plans):
            if valid(plan):
                story["visual"]=plan
