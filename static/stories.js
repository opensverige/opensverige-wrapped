const runsList = document.querySelector('#wrapped-runs');
const storyStatus = document.querySelector('#story-status');
let currentYearStats;
async function loadRuns() {
  const response = await fetch('/data/wrappers');
  if (!response.ok) throw new Error('Historiken kunde inte läsas.');
  const {runs} = await response.json();
  runsList.replaceChildren();
  if (!runs.length) runsList.textContent = 'Inga sparade versioner ännu.';
  for (const run of runs) {
    const details=document.createElement('details');
    details.id='underlag-'+run.id;
    const summary=document.createElement('summary');
    summary.textContent='Dataversion '+run.version+' · '+new Date(run.time).toLocaleString('sv-SE',{timeZone:'Europe/Stockholm'})+' · '+run.count+' inlägg';
    details.append(summary);
    const filmsLink=document.createElement('a');
    filmsLink.href='/filmer#version-'+run.id;
    filmsLink.textContent='Filmer från dataversion '+run.version;
    details.append(filmsLink);
    const input=document.createElement('details'), label=document.createElement('summary'), json=document.createElement('pre');
    label.textContent='Visa filmens input (JSON)';
    json.className='wrapped-input';
    input.ontoggle=()=>{ if(input.open) json.textContent=JSON.stringify(filmInput(run, channels),null,2); };
    input.append(label,json);
    details.append(input);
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
let generationId;
let analysedCount=0;
let analysisAfter='0', analysing=false;
async function generateStories(stats, resume=false) {
  if (analysing) return;
  currentYearStats=stats;
  if (!resume) {
    generationId=crypto.randomUUID();
    analysisAfter='0';
    analysedCount=0;
  }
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
    retry.onclick=()=>generateStories(currentYearStats,true);
  } finally {analysing=false;button.disabled=false;}
}
if (!yearView) loadRuns().then(openLinkedVersion).catch(error=>{runsList.textContent=error.message;});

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
  const response=await fetch('/filmer/underlag/'+id+'?view=production');
  if(!response.ok) throw new Error('Manuset är sparat men kunde inte öppnas. Försök igen.');
  const payload=await response.json();
  if(!window.showYear) await new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='/static/year-player.js';
    script.onload=resolve;
    script.onerror=()=>reject(new Error('Filmspelaren kunde inte laddas. Försök igen.'));
    document.head.append(script);
  });
  const panel=document.querySelector('#production-film');
  if (new URLSearchParams(location.search).has('manus')) {
    panel.nextElementSibling.hidden=true;
  } else {
    history.replaceState(null,'','/mitt-ar?manus='+id);
  }
  panel.hidden=false;
  productionStage(3,0,0,'Ditt manus är klart');
  yearProgress.textContent='Läs scenerna här nedanför och välj Skapa min film.';
  const status=document.querySelector('#video-status');
  new MutationObserver(()=>{
    const message=status.textContent;
    if(!message) return;
    const saved=!document.querySelector('#saved-film-link').hidden;
    const percent=message.match(/(\d+)\s*%/);
    productionStage(saved?5:4,saved?100:Number(percent?.[1]),saved||percent?100:0,saved?'Din film är klar':message);
    yearProgress.textContent=saved?'Din privata MP4 är sparad.': 'Behåll fliken öppen medan filmen skapas.';
  }).observe(status,{childList:true,subtree:true,characterData:true});
  window.showYear({...filmInput(payload.run,payload.channels),runId:id});
}
