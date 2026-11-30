import {mechanicalCut} from './mechanical-cut';
import {storyWorld} from './story-world';
import {workshopGesture} from './workshop-gesture';
import {drawPlan} from './motion-plan';
import {storyArt} from './story-art';
import {hand, profileAvatar, sceneSignature} from './brand';

export const filmSize = format => format === 'stats' ? [1080,1350] : [1280,720];
const yellow='#FFD60A', ink='#171714', rust='#A73715', cream='#FFF8E9';
const colors=[[yellow,ink,rust],[ink,cream,yellow],[cream,ink,rust],[rust,cream,yellow]];
const sans='"Familjen Grotesk", sans-serif', mono='"JetBrains Mono", monospace', serif='"Instrument Serif", serif';
const graphemes=new Intl.Segmenter('sv',{granularity:'grapheme'});
let measure;
function fitsWords(value,width,size,font,weight){
  measure ??= new OffscreenCanvas(1,1).getContext('2d');
  measure.font=weight+' '+size+'px '+font;
  return String(value || '').split(/\s+/u).every(word=>measure.measureText(word).width<=width);
}
function wrap(value,width,size,font,weight) {
  measure ??= new OffscreenCanvas(1,1).getContext('2d');
  measure.font=weight+' '+size+'px '+font;
  const fits=text=>measure.measureText(text).width<=width;
  const lines=[];
  let line='';
  for(const word of String(value || '').trim().split(/\s+/u)){
    const candidate=line ? line+' '+word : word;
    if(fits(candidate)){line=candidate;continue;}
    if(line)lines.push(line);
    line='';
    if(fits(word)){line=word;continue;}
    // Unusually long handles can still exceed the column at the minimum size.
    for(const {segment} of graphemes.segment(word)){
      if(line && !fits(line+segment)){lines.push(line);line='';}
      line+=segment;
    }
  }
  if(line)lines.push(line);
  return lines;
}
// The first story is already playing inside the leading film cell when the camera moves in.
function filmLeader(intro,cells,time){
  const ease=v=>{const p=Math.max(0,Math.min(1,v));return p*p*(3-2*p)};
  const travel=ease((time-.30)/.42), zoom=ease((time-.73)/.27);
  const scale=.23+.77*zoom;
  const left=1310*(1-travel)+190*travel*(1-zoom);
  const top=(492-38*Math.sin(Math.PI*travel))*(1-zoom);
  const strip=[];
  const rect=(x,y,width,height,fill)=>strip.push({tag:'rect',props:{x,y,width,height,fill}});
  // Draw in film coordinates so the perforations grow with the camera move.
  rect(-27,-80,cells.length*1328+6,880,ink);
  for(let cell=0;cell<cells.length;cell++){
    const x=cell*1328;
    for(let hole=0;hole<12;hole++){
      for(const y of [-58,740]) rect(x+hole*110,y,58,34,cream);
    }
  }
  const camera={scale,x:left-540*(1-scale),y:top-675*(1-scale),opacity:1,radius:null};
  const previews=cells.map((scene,cell)=>({...scene,...camera,x:camera.x+cell*1328*scale,cropCell:true}));
  return [intro,{...camera,elements:strip},...previews];
}
export function storyFrame(stats,scenes,frame,fps) {
  const i=scenes.findLastIndex(s=>s.start<=frame);
  const current=sceneLayer(stats,scenes,i,frame,fps);
  const elapsed=frame-scenes[i].start;
  const overlap=Math.round(.45*fps);
  if(i===0 && scenes[1]?.visual){
    const cells=scenes.slice(1,6).map((scene,cell)=>sceneLayer(stats,scenes,cell+1,
      scene.start+(cell ? Math.floor(scene.frames*.35) : 0),fps));
    return filmLeader(current,cells,elapsed/Math.max(1,scenes[0].frames-1));
  }
  const half=Math.round(.56*fps);
  const remaining=scenes[i].frames-elapsed;
  const from=remaining<=half && scenes[i].world && i+1<scenes.length ? i :
    elapsed<half && scenes[i-1]?.world ? i-1 : -1;
  if(from>=0){
    const boundary=scenes[from+1].start;
    const outgoing=sceneLayer(stats,scenes,from,Math.min(frame,boundary-1),fps);
    const incoming=sceneLayer(stats,scenes,from+1,Math.max(frame,boundary),fps);
    return mechanicalCut(outgoing,incoming,scenes[from].world,scenes[from+1].world,
      (frame-boundary+half)/(2*half));
  }
  if(scenes[i-1]?.world)return [current];
  if(i===1 && scenes[1].visual)return [current];
  if(i===0 || elapsed>=overlap) return [current];
  const p=elapsed/overlap, ease=p*p*(3-2*p);
  const previous=sceneLayer(stats,scenes,i-1,scenes[i].start-1,fps);
  return [previous,{...current,opacity:ease,y:18*(1-ease)}];
}
function sceneLayer(stats,scenes,i,frame,fps){
  const scene=scenes[i];
  const bookend=i===0 || i===scenes.length-1;
  const [bg,fg,accent]=colors[bookend?0:(i-1)%4];
  const e=[], t=(frame-scene.start)/fps;
  const progress=(frame-scene.start)/Math.max(1,scene.frames-1);
  if(scene.world)return storyWorld(scene,i,progress,wrap,fitsWords,stats);
  const rect=(x,y,width,height,fill)=>e.push({tag:'rect',props:{x,y,width,height,fill}});
  const text=(value,x,y,fontSize,fontFamily=sans,fontWeight=700,fill=fg,fontStyle='normal')=>
    e.push({tag:'text',value,props:{x,y,fontSize,fontFamily,fontWeight,fill,fontStyle,opacity:1}});
  rect(0,0,1280,720,bg);
  if(bookend) {
    const zoom=1+.065*(i?1-progress:progress);
    e.push({tag:'image',props:{href:hand,x:1030-310*zoom,y:805-775*zoom,width:620*zoom,height:775*zoom}});
  }
  else if(scene.visual){
    if(scene.motion) workshopGesture(scene.motion,progress,e,fg,bg,accent);
    else drawPlan(scene.visual,progress,e,fg,bg,accent);
  }else {
    rect(790,0,490,720,accent);
    const mark=accent===rust?cream:ink;
    storyArt(scene,t,e,mark,accent);
  }
  text('OpenSverige',52,49,24);
  text('WRAPPED / 2026',1001,48,17,mono);
  rect(52,69,1176,3,fg);
  const x=scene.visual?.layout==="spread"?108:54, y=(scene.visual?449:255)+18*Math.exp(-7*t);
  text(bookend?(i?'SLUTBILD':'PREMIÄR')+' / 2026':scene.source || scene.title,x,y-52,20,mono,500);
  if(bookend && i){
    profileAvatar(e,stats,x,y+3,88,fg,bg);
    let nameSize=89;
    while(nameSize>14 && !fitsWords(scene.value,575,nameSize,sans,700))nameSize--;
    const names=wrap(scene.value,575,nameSize,sans,700);
    while(names.length*nameSize>175 && nameSize>14){
      nameSize--;
      names.splice(0,names.length,...wrap(scene.value,575,nameSize,sans,700));
    }
    names.forEach((row,j)=>text(row,161,y+70+j*nameSize,nameSize));
    const signSize=126+5*Math.sin(progress*Math.PI);
    text(scene.detail,x,601,signSize,serif,400,rust,'italic');
    rect(52,669,1176,3,fg);
    rect(52,663,Math.max(2,1176*progress),9,rust);
    return {elements:e,opacity:1,radius:null,scale:1,y:0};
  }
  if(bookend) profileAvatar(e,stats,x,y+12,74,fg,bg);
  const width=scene.visual?1100:bookend?570:688;
  let size=bookend?85:scene.visual?54:70, rows=wrap(scene.value,width,size,sans,700);
  while(rows.length>(scene.visual?2:3) && size>22) rows=wrap(scene.value,width,--size,sans,700);
  rows.forEach((row,j)=>text(row,bookend?150:x,y+72+j*size,size));
  const start=y+98+(rows.length-1)*size;
  let bodySize=bookend?46:31, body=wrap(scene.detail,scene.visual?1090:680,bodySize,bookend?serif:sans,400);
  while(start+body.length*bodySize*1.19>643 && bodySize>14) body=wrap(scene.detail,scene.visual?1090:680,--bodySize,bookend?serif:sans,400);
  body.forEach((row,j)=>text(row,x,start+(j+1)*bodySize*1.19,bodySize,bookend?serif:sans,400,bookend?rust:fg,bookend?'italic':'normal'));
  const pitch=682/scenes.length;
  scenes.forEach((_,j)=>rect(x+j*pitch,673,pitch-5,j<i?5:2,fg));
  rect(x+i*pitch,673,(pitch-5)*progress,5,fg);
  if(!bookend)sceneSignature(e,stats,false,fg,bg);
  return {elements:e,opacity:1,radius:null,scale:1,y:0};
}
