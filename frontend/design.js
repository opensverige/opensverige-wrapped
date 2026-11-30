import {nextWorld} from './workshop-objects';
import {chooseMotion} from './workshop-gesture';
import {workshopScenes} from './workshop-stats';
import {validPlan,defaultPlan} from './motion-plan';
export const fps = 20;
const statsCut = index => Math.round(index * 8 * 60 / 122 * fps);
// The mastered excerpt spans the opening and five figures, ending in a two-second fade.
const statsMusicFrames = statsCut(6);
export const soundtrack = format => format === 'stats'
  ? '/static/workshop-stats.m4a'
  : '/static/workshop-story.m4a';
const soundtrackFrames = 120 * fps;
export function musicSections(frames, format) {
  if (format === 'stats') return [{start:0, from:0, frames}];
  const end = soundtrackFrames;
  const coda=Math.min(7*fps,Math.floor(end/3)), body=end-coda;
  if(frames===end) return [{start:0,from:0,frames}];
  const tail=Math.min(coda,frames), first=Math.min(body,frames-tail);
  const sections=first ? [{start:0,from:0,frames:first}] : [];
  let start=first;
  while(frames-start>end) {
    sections.push({start,from:0,frames:body});
    start+=body;
  }
  const remaining=frames-start;
  sections.push({start,from:end-remaining,frames:remaining});
  return sections;
}
const labels = {
  project:'Från verkstaden', detour:'Årets sidospår', quote:'Årets replik',
  help:'En hjälpande hand', milestone:'Ett ögonblick att minnas', change:'När året tog en vändning',
  humor:'Årets glimt i ögat'
};
const number = n => Number(n || 0).toLocaleString('sv-SE');
function openingScene(stats) {
  return {title:'Ett år i OpenSverige', value:stats.name, detail:'Wrapped 2026', source:'', kind:'stat'};
}
export function buildScenes(stats) {
  if (stats.format === 'stats') return workshopScenes(stats,fps);
  const scenes = [openingScene(stats)];
  const add = (title,value,detail='',source='',kind='stat') => scenes.push({title,value,detail,source,kind});
  const stories = stats.stories || [];
  const ordered = stories.slice(0,12).sort((a,b)=>(a.date || '').localeCompare(b.date || ''));
  const motionHistory=[];
  const worlds=[];
  for (const item of ordered) {
    const channel=item.channel?.replace(/^[^\p{L}\p{N}_]+|[^\p{L}\p{N}_-]+$/gu,'');
    add(labels[item.kind] || 'Ur året',item.kind==='quote'?'”'+item.story+'”':item.title,
      item.kind==='quote'?'':item.story,[item.date,channel && '#'+channel].filter(Boolean).join('   /   '),item.kind);
    const scene=scenes.at(-1);
    scene.motion=validPlan(item.visual) && motionHistory.length % 3 === 1 ? null : chooseMotion(scene.kind,motionHistory);
    motionHistory.push(scene.motion);
    scene.world=nextWorld(item.kind,worlds);
    worlds.push(scene.world);
    scene.storyIndex=stories.indexOf(item);
    scene.visual=validPlan(item.visual)?item.visual:defaultPlan(scene);
  }
  const facts = [];
  function fact(score,...scene) { facts.push({score,scene}); }
  if(stats.messages>0) fact(6,'Året i inlägg',number(stats.messages)+' inlägg',number(stats.days)+' aktiva dagar i OpenSverige.');
  if(stats.activity?.longestStreak>=4) fact(3,'Längsta sviten',number(stats.activity.longestStreak)+' dagar','Med minst ett inlägg varje dag.');
  if(stats.voice?.streamSeconds>=60) fact(3,'Skärmen delades',number(Math.floor(stats.voice.streamSeconds/60))+' minuter','Registrerad skärmdelning sedan 23 november 2026.');
  if(stats.activity?.replies>=3) fact(2,'Samtalen fortsatte',number(stats.activity.replies)+' direkta svar','');
  if (stats.voice?.minutes>=1) fact(stats.messages ? 1 : 5,'I röstchatten',
    number(stats.voice.minutes)+' minuter','Registrerad rösttid sedan 23 november 2026');
  if (stats.laugh?.count>=2 && !stories.some(s=>s.kind==='humor'))
    fact(4,'Inlägget som fick folk att skratta',number(stats.laugh.count)+' skrattreaktioner',
      'I #'+stats.laugh.channel,stats.laugh.date);
  if (stats.peak?.count>=3 && stats.days>1 && stats.peak.count>=2*stats.messages/stats.days)
    fact(3,'Årets intensivaste dag',number(stats.peak.count)+' inlägg','',stats.peak.date);
  if (stats.count>0) fact(2,'Hemmaplan',stats.channels,number(stats.count)+(stats.channels.includes(' / ')?' egna inlägg per kanal':' egna inlägg här'));
  if (stats.uses>1) fact(1,'Årets signatur',stats.emoji,number(stats.uses)+' gånger i inläggen');
  if (stats.reactions>0) fact(0,'Reaktioner i chatten',number(stats.reactions),'Kvarvarande reaktioner');
  if (!ordered.length) {
    for (const {scene} of facts.sort((a,b)=>b.score-a.score).slice(0,4)) add(...scene);
  }
  scenes[0].detail=ordered.length?'Vi spolar tillbaka till ögonblicken i din Discord.':'Vi spolar tillbaka till ditt år i OpenSverige.';
  add('OpenSverige / 2026',stats.name,'Vilket år.');
  let start=0;
  const timed=scenes.map((scene,i)=>{
    const words=(scene.value+' '+scene.detail).trim().split(/\s+/).length;
    const seconds=i===0 || i===scenes.length-1 ? 5 : Math.min(13,Math.max(scene.detail?7:6,words/3));
    const entry={...scene,start,frames:Math.round(seconds*fps)};
    start+=entry.frames;
    return entry;
  });
  return timed;
}
export const totalFrames=scenes=>scenes.at(-1).start+scenes.at(-1).frames;
