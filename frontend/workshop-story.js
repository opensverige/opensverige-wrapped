import {hand, profileAvatar} from './brand';

export const filmSize = format => format === 'stats' ? [1080,1350] : [1280,720];
const yellow='#FFD60A', ink='#171714', rust='#A73715', cream='#FFF8E9';
const colors=[[yellow,ink,rust],[ink,cream,yellow],[cream,ink,rust],[rust,cream,yellow]];
const sans='"Familjen Grotesk", sans-serif', mono='"JetBrains Mono", monospace', serif='"Instrument Serif", serif';
let measure;
function wrap(value,width,size,font,weight) {
  measure ??= new OffscreenCanvas(1,1).getContext('2d');
  measure.font=weight+' '+size+'px '+font;
  const lines=[];
  let line='';
  for(const word of String(value || '').split(/\s+/)) {
    if(line && measure.measureText(line+' '+word).width>width) {lines.push(line);line='';}
    for(const char of word) {
      if(!line || measure.measureText(line+char).width<=width) line+=char;
      else {lines.push(line);line=char;}
    }
    line+=' ';
  }
  if(line.trim()) lines.push(line.trim());
  return lines;
}
export function storyFrame(stats,scenes,frame,fps) {
  const i=scenes.findLastIndex(s=>s.start<=frame), scene=scenes[i];
  const bookend=i===0 || i===scenes.length-1;
  const [bg,fg,accent]=colors[bookend?0:(i-1)%4];
  const e=[], t=(frame-scene.start)/fps;
  const progress=(frame-scene.start)/Math.max(1,scene.frames-1);
  const rect=(x,y,width,height,fill)=>e.push({tag:'rect',props:{x,y,width,height,fill}});
  const text=(value,x,y,fontSize,fontFamily=sans,fontWeight=700,fill=fg,fontStyle='normal')=>
    e.push({tag:'text',value,props:{x,y,fontSize,fontFamily,fontWeight,fill,fontStyle,opacity:1}});
  rect(0,0,1280,720,bg);
  if(bookend) {
    const zoom=1+.065*(i?1-progress:progress);
    e.push({tag:'image',props:{href:hand,x:1030-310*zoom,y:805-775*zoom,width:620*zoom,height:775*zoom}});
  }
  else {
    rect(790,0,490,720,accent);
    const mark=accent===rust?cream:ink;
    if(i%3===1) {
      const nodes=[[850,160],[1180,135],[1200,510],[900,560]];
      for(const [j,[cx,cy]] of nodes.entries()) {
        const x=cx+15*Math.sin(t*1.3+j), y=cy+20*Math.cos(t*1.1+j);
        const phase=(t*.48+j/nodes.length)%1;
        e.push({tag:'path',props:{d:'M1030 360 L'+x+' '+y,stroke:mark,strokeWidth:4}});
        e.push({tag:'rect',props:{x:1023+(x-1030)*phase,y:353+(y-360)*phase,width:14,height:14,rx:7,fill:mark}});
        e.push({tag:'rect',props:{x:x-22,y:y-22,width:44,height:44,rx:22,fill:mark}});
      }
      e.push({tag:'rect',props:{x:983,y:313,width:94,height:94,rx:47,fill:mark}});
    } else if(i%3===0) {
      for(let j=-5;j<10;j++) e.push({tag:'path',props:{d:'M'+(810+j*88+(t*30)%88)+' 720 l235 -720',stroke:cream,strokeWidth:31}});
      rect(0,0,790,720,bg);
    } else {
      text(String(i).padStart(2,'0'),900,447+6*Math.sin(t*1.7),236,sans,700,mark);
      for(let j=0;j<13;j++) {
        const height=12+24*(1+Math.sin(t*2.6-j*.55));
        rect(900+j*21,545-height,12,height,mark);
      }
    }
  }
  text('OpenSverige',54,51,25);
  text('WRAPPED / 2026',590,51,17,mono);
  rect(54,69,682,3,fg);
  const x=54, y=255+18*Math.exp(-7*t);
  text(bookend?(i?'SLUTBILD':'PREMIÄR')+' / 2026':scene.source || scene.title,x,y-52,20,mono,500);
  if(bookend) profileAvatar(e,stats,x,y+12,74,fg,bg);
  const width=bookend?570:688;
  let size=bookend?85:70, rows=wrap(scene.value,width,size,sans,700);
  while(rows.length>3 && size>22) rows=wrap(scene.value,width,--size,sans,700);
  rows.forEach((row,j)=>text(row,bookend?150:x,y+72+j*size,size));
  const start=y+98+(rows.length-1)*size;
  let bodySize=bookend?46:31, body=wrap(scene.detail,680,bodySize,bookend?serif:sans,400);
  while(start+body.length*bodySize*1.19>643 && bodySize>14) body=wrap(scene.detail,680,--bodySize,bookend?serif:sans,400);
  body.forEach((row,j)=>text(row,x,start+(j+1)*bodySize*1.19,bodySize,bookend?serif:sans,400,bookend?rust:fg,bookend?'italic':'normal'));
  const pitch=682/scenes.length;
  scenes.forEach((_,j)=>rect(x+j*pitch,673,pitch-5,j<i?5:2,fg));
  rect(x+i*pitch,673,(pitch-5)*progress,5,fg);
  return [{elements:e,opacity:1,radius:null,scale:1,y:0}];
}
