const runsList = document.querySelector('#wrapped-runs');
const storyStatus = document.querySelector('#story-status');
let currentYearStats;
async function loadRuns() {
  const response = await fetch('/data/wrappers');
  if (!response.ok) throw new Error('Historiken kunde inte läsas.');
  const {runs} = await response.json();
  runsList.replaceChildren();
  if (!runs.length) runsList.textContent = 'Inga sparade berättelser ännu.';
  for (const run of (testView ? runs : runs.slice(0,1))) {
    const details=document.createElement(testView ? 'details' : 'div');
    if(testView){
      details.id='underlag-'+run.id;
      const summary=document.createElement('summary');
      summary.textContent='Dataversion '+run.version+' · '+new Date(run.time).toLocaleString('sv-SE',{timeZone:'Europe/Stockholm'})+' · '+run.count+' inlägg';
      details.append(summary);
      const filmsLink=document.createElement('a');
      filmsLink.href='/filmer/underlag/'+run.id;
      filmsLink.textContent='Filmunderlag för dataversion '+run.version;
      details.append(filmsLink);
      const input=document.createElement('details'), label=document.createElement('summary'), json=document.createElement('pre');
      label.textContent='Visa filmens input (JSON)';
      json.className='wrapped-input';
      input.ontoggle=()=>{ if(input.open) json.textContent=JSON.stringify(filmInput(run, channels),null,2); };
      input.append(label,json);
      details.append(input);
    }
    if (!run.stories.length) details.append('Underlaget gav inga säkra berättelser.');
    for (const story of run.stories) {
      const title=document.createElement('h3'), body=document.createElement('p');
      title.textContent=story.title;
      body.textContent=story.story;
      details.append(title,body);
      for (const source of story.sources) {
        const link=document.createElement('a');
        link.textContent='#'+channels[source.channel]+' · '+source.date;
        link.href='https://discord.com/channels/1466847548864987289/'+source.channel+'/'+source.id;
        link.target='_blank';link.rel='noopener noreferrer';
        details.append(link,' ');
      }
    }
    runsList.append(details);
  }
}
let generationId=savedAnalysis?.id;
let analysedCount=savedAnalysis?.count ?? 0;
let analysisAfter=savedAnalysis?.after ?? '0', analysing=false;
async function generateStories(stats) {
  if (analysing) return;
  currentYearStats=stats;
  generationId ??= crypto.randomUUID();
  analysing=true;
  button.disabled=true;
  const retry=document.querySelector('#retry-story');
  retry.hidden=true;
  try {
    storyStatus.textContent='Letar efter berättelser i dina sparade inlägg …';
    yearProgress.textContent='Underlaget är klart. Letar efter berättelser i årets inlägg …';
    for (;;) {
      const editing=analysedCount>=stats.messages;
      productionStage(editing?2:1,analysedCount,editing?0:stats.messages,
        editing?'Manuset tar form':analysedCount.toLocaleString('sv-SE')+' / '+stats.messages.toLocaleString('sv-SE')+' inlägg');
      yearProgress.textContent=editing?'Väljer scener och granskar dem mot originalinläggen …':'Läser dina sparade inlägg och letar efter berättelser …';
      const response=await fetch('/data/wrappers',{method:'POST',body:new URLSearchParams({
        csrf,run:generationId,after:analysisAfter,stats:JSON.stringify(stats)
      })});
      if(response.status===401) throw new Error('Din inloggning har gått ut. Logga in igen.');
      if(!response.headers.get('content-type')?.includes('application/json')) throw new Error('Servern svarade inte. Fortsätt från senaste sparade steg.');
      const step=await response.json();
      if(!response.ok) throw new Error(step.error || 'Analysen avbröts.');
      analysisAfter=step.after;
      analysedCount=step.count;
      storyStatus.textContent=step.count+' inlägg genomgångna.';
      yearProgress.textContent=storyStatus.textContent+' Förbereder ditt granskade manus …';
      if(step.done) break;
    }
    await openProductionFilm(generationId);
  } catch(error) {
    yearProgress.textContent=error.message;
    storyStatus.textContent=error.message;
    retry.hidden=false;
    retry.onclick=()=>generateStories(currentYearStats);
  } finally {analysing=false;button.disabled=false;}
}
if (testView) loadRuns().then(openLinkedVersion).catch(error=>{runsList.textContent=error.message;});

function openLinkedVersion() {
  const target=document.getElementById(location.hash.slice(1));
  if (target && target.parentElement===runsList) {
    target.open=true;
    target.scrollIntoView({block:'start'});
  }
}
window.addEventListener('hashchange',openLinkedVersion);

async function openProductionFilm(id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error('Ogiltigt manus.');
  const panel=document.querySelector('#production-film');
  if (new URLSearchParams(location.search).has('manus')) panel.nextElementSibling.hidden=true;
  history.replaceState(null,'','/mitt-ar?manus='+id);
  const {saveFilm}=await import('/static/film-storage.mjs');
  function showFilm(format, url, shareBase) {
    const card=panel.querySelector('[data-player="'+format+'"]');
    const video=card.querySelector('video');
    const source = new URL(url, location.href);
    const share=new URL(shareBase);
    share.searchParams.set('film',source.pathname.slice('/filmer/'.length));
    card.querySelector('.film-share').href=share.href;
    source.searchParams.set('download','1');
    card.querySelector('.film-download').href=source.href;
    const preview=url+'#t=0.15';
    if(video.getAttribute('src')!==preview) video.src=preview;
    card.querySelector('.premiere-cover').onclick=()=>{
      card.classList.add('playing');
      video.controls=true;
      video.focus();
      video.play().catch(()=>{video.controls=false;card.classList.remove('playing');card.querySelector('.premiere-cover').focus();});
    };
    card.hidden=false;
    panel.hidden=false;
  }
  async function produce() {
    for (const [format,index,name] of [['stats',3,'Ditt år i siffror'],['editorial',4,'Din årsberättelse']]) {
      productionStage(index,0,0,'Förbereder '+name);
      yearProgress.textContent='Behåll fliken öppen medan dina filmer skapas.';
      const response=await fetch('/filmer/underlag/'+id+'?view=production&format='+format,{cache:'no-store'});
      if(response.redirected || response.status===401) throw Object.assign(new Error('Logga in igen för att fortsätta.'),{status:401});
      if(!response.ok) throw Object.assign(new Error('Filmunderlaget kunde inte hämtas.'),{status:response.status});
      const payload=await response.json();
      if(payload.playback[format]) {
        showFilm(format,payload.playback[format],payload.share_base);
        continue;
      }
      const input=payload.stats ?? filmInput(payload.run,payload.channels);
      const file=await new Promise((resolve,reject)=>{
        const worker=new Worker('/static/year-export.js');
        const failed=()=>{worker.terminate();reject(new Error('Det gick inte att skapa '+name+'.'));};
        worker.onerror=failed;
        worker.onmessage=({data})=>{
          if(data.error) return failed();
          if(data.file){worker.terminate();resolve(data.file);return;}
          productionStage(index,data.percent,100,data.percent+'\u00a0%');
        };
        worker.postMessage({...input,format});
      });
      productionStage(index,100,100,'Sparar '+name);
      showFilm(format,await saveFilm(file,id,csrf,format),payload.share_base);
    }
    productionStage(5,100,100,'Båda filmerna är klara');
    yearProgress.textContent='Spela upp dina filmer här nedanför.';
    panel.hidden=false;
  }
  async function completePair() {
    for(let attempt=0;;attempt++) {
      try { await produce(); return; }
      catch(error) {
        if(attempt>=2 || (error.status>=400 && error.status<500 && error.status!==429)) throw error;
        yearProgress.textContent='Försöker igen om en stund …';
        await new Promise(resolve=>setTimeout(resolve,5000 * (attempt+1)));
      }
    }
  }
  try {
    if(navigator.locks) await navigator.locks.request('wrapped-filmer-'+id,completePair);
    else await completePair();
  } catch(error) {
    yearProgress.textContent=error.message;
    const retry=document.querySelector('#retry-story');
    retry.hidden=false;
    const stage=document.querySelector('.production-stages li[data-active]');
    if(stage){stage.removeAttribute('data-active');stage.querySelector('small').textContent='Pausad';}
    if(error.status===401){
      retry.textContent='Logga in och fortsätt';
      retry.onclick=()=>location.assign('/login');
      return;
    }
    retry.textContent='Fortsätt skapa filmerna';
    retry.onclick=()=>{retry.hidden=true;openProductionFilm(id);};
  }
}
