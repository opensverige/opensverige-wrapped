import {hand, profileAvatar, sceneSignature} from './brand';

const yellow='#FFD60A', ink='#171714', rust='#AD3915', paper='#FFF8E9';
const fmt=value=>value.toLocaleString('sv-SE');
const sans='"Familjen Grotesk", sans-serif', serif='"Instrument Serif", serif', mono='"JetBrains Mono", monospace';
const dateLabel=(date,options)=>new Intl.DateTimeFormat('sv-SE',{...options,timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));

export function workshopScenes(s,fps) {
  const slides=[];
  function add(title,value,detail,palette,extra='',note='',graphic='') {
    slides.push({title,value,detail,palette,extra,note,graphic});
  }
  add('Premiär / 2026',s.name,'Ditt år i siffror.',[yellow,ink],'','','profile');
  const months=Object.entries(s.months||{}).filter(([,v])=>v>0);
  if(s.messages!=null) add('Du hade saker att säga',s.messages,'inlägg i OpenSverige.',[ink,yellow],s.activity?.replies,'av inläggen var direkta svar.');
  if(s.days>0) add('Du dök upp',s.days,s.days===1?'aktiv dag.':'aktiva dagar.',[paper,ink],months.length||'',months.length===1?'månad med inlägg.':'månader med inlägg.');
  if(s.activity?.longestStreak>0) add('Din längsta svit',s.activity.longestStreak,'dagar i rad.',[rust,paper],'','', 'streak');
  if(s.channels && s.count>0 && s.messages>0) add('Din hemmaplan',s.channels,fmt(s.count)+' inlägg '+(s.channels.includes(' / ')?'per kanal.':'här.'),[yellow,ink],Math.round(100*s.count/s.messages)+' %','av dina inlägg '+(s.channels.includes(' / ')?'per kanal.':'skrevs här.'),'share');
  if(s.peak?.count>0){
    const date=s.peak.date, month=s.months?.[date.slice(0,7)];
    add(dateLabel(date,{day:'numeric',month:'long'})+' / Årets toppdag',s.peak.count,'inlägg på en dag.',[ink,yellow],month,'inlägg under hela '+dateLabel(date,{month:'long'})+'.');
  }
  if(s.reactions>0) add('Du fick respons',s.reactions,'reaktioner på dina inlägg.',[paper,ink],s.emoji,s.uses>0?'Din egen favoritemoji · '+fmt(s.uses)+' gånger':'');
  if(s.voice?.minutes>0 && slides.length<7) add('I röstchatten',s.voice.minutes,'minuter i röstkanaler.',[rust,paper]);
  add('OpenSverige / Wrapped',s.name,'Vilket år.',[yellow,ink],'','','profile');
  const total=32*fps;
  return slides.map((s,i)=>({...s,start:Math.round(i*total/slides.length),frames:Math.round((i+1)*total/slides.length)-Math.round(i*total/slides.length)}));
}

let measure;
export function workshopFrame(stats,scenes,frame,fps) {
  const index=scenes.findLastIndex(s=>s.start<=frame);
  const current=statLayer(stats,scenes,index,frame,fps);
  const half=Math.round(.42*fps);
  const elapsed=frame-scenes[index].start;
  const from=index+1<scenes.length && scenes[index].frames-elapsed<=half ? index :
    index>0 && elapsed<half ? index-1 : -1;
  if(from<0)return [current];
  const boundary=scenes[from+1].start;
  const outgoing=from===index?current:statLayer(stats,scenes,from,boundary-1,fps);
  const incoming=from===index?statLayer(stats,scenes,from+1,boundary,fps):current;
  const p=(frame-boundary+half)/(2*half), q=p*p*(3-2*p);
  const elements=[];
  const bar=(x,y,width,height,fill)=>elements.push({tag:'rect',props:{x,y,width,height,fill}});
  if(from%2===0){
    // Advance both frames through the gate on one continuous vertical film strip.
    const travel=1430*q, edge=1350-travel;
    bar(0,edge,1080,80,ink);
    for(let x=20;x<1080;x+=76)bar(x,edge+25,47,27,paper);
    return [{...outgoing,y:-travel},{...incoming,y:1430-travel},{elements,scale:1,y:0,opacity:1,radius:null}];
  }
  const edge=1110*(1-q)-15;
  bar(edge-19,0,38,1350,rust);
  for(let y=-80;y<1350;y+=80)bar(edge-10,y+(q*240)%80,20,42,yellow);
  return [incoming,{...outgoing,x:-1110*q},{elements,scale:1,y:0,opacity:1,radius:null}];
}
function statLayer(stats,scenes,index,frame,fps){
  const s=scenes[index],t=(frame-s.start)/fps;
  const [bg,fg]=s.palette, elements=[];
  const rect=(x,y,width,height,fill)=>elements.push({tag:'rect',props:{x,y,width,height,fill}});
  const text=(value,x,y,size,color=fg,font=sans,weight=700,italic=false)=>{
    elements.push({tag:'text',value:String(value),props:{x,y,fontSize:size,fontFamily:font,fontWeight:weight,fontStyle:italic?'italic':'normal',fill:color,opacity:1,textAnchor:'start'}});
  };
  // Measure with the same loaded face in the player and export worker.
  function fitted(value,size,width){
    const ctx=measure ??= new OffscreenCanvas(1,1).getContext('2d');
    ctx.font='700 '+size+'px '+sans;
    return Math.min(size,size*width/Math.max(1,ctx.measureText(value).width));
  }
  rect(0,0,1080,1350,bg);
  text('OpenSverige',81,118,36);text('WRAPPED / 2026',713,118,36);rect(81,144,918,4,fg);
  const profile=s.graphic==='profile';
  if(profile) elements.push({tag:'image',props:{href:hand,x:243,y:430,width:972,height:972,preserveAspectRatio:'none'}});
  const dy=58*Math.exp(-9*t), value=typeof s.value==='number'?fmt(Math.round(s.value*Math.min(1,t/.8))):s.value;
  text(s.title.toLocaleUpperCase('sv-SE'),81,307+dy,31,fg,mono,400);
  const left=profile?198:81, size=fitted(value,profile?132:typeof s.value==='number'?275:195,1000-left);
  const baseline=(profile?454:562)+dy;
  if(profile) profileAvatar(elements,stats,81,baseline-size*.33-48,96,paper,ink);
  text(value,left,baseline,size);
  text(s.detail,81,baseline+96,Math.min(78,1450/s.detail.length),bg===yellow||bg===paper?rust:fg,serif,400,true);
  const progress=Math.max(0,Math.min(1,(t-.3)/.9));
  if(!profile && (s.graphic==='streak'||(s.extra!=null && s.extra!==''))){
    rect(81,937,918*progress,4,fg);
    if(s.graphic==='streak'){
      const perRow=Math.ceil(s.value/Math.ceil(s.value/16)), rows=Math.ceil(s.value/perRow);
      const h=Math.min(43,145/rows);
      for(let i=0;i<Math.round(s.value*progress);i++) rect(81+i%perRow*(918/perRow),975+Math.floor(i/perRow)*h,918/perRow-5,h-4,fg);
      text('En ruta för varje dag i sviten.',81,1193,39,fg,sans,400);
    }else{
      const extra=typeof s.extra==='number'?fmt(s.extra):s.extra;
      text(extra,81,1091,fitted(extra,115,918));
      if(s.graphic==='share')rect(81,1114,918*parseInt(extra,10)/100*progress,15,fg);
      text(s.note,81,1193,39,fg,sans,400);
    }
  }
  if(!profile)sceneSignature(elements,stats,true,fg,bg);
  scenes.forEach((_,i)=>rect(81+47*i,1280,36,i<=index?7:2,fg));
  return {elements,scale:1,y:0,opacity:1,radius:null};
}
