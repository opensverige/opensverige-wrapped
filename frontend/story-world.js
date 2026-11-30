import {drawWorkshopObject} from './workshop-objects';
import {hand,sceneSignature} from './brand';

const night='#171714', gold='#FFD60A', ivory='#FFF8E9', copper='#A73715';
const grotesk='"Familjen Grotesk", sans-serif', mono='"JetBrains Mono", monospace';
const ease=x=>{const p=Math.max(0,Math.min(1,x));return p*p*(3-2*p)};

export function storyWorld(scene,index,progress,wrap,fitsWords,stats){
  const elements=[];
  const rect=(x,y,width,height,fill,rx=0)=>elements.push({tag:'rect',props:{x,y,width,height,fill,rx}});
  const disc=(x,y,r,color)=>rect(x-r,y-r,r*2,r*2,color,r);
  const line=(d,stroke,strokeWidth)=>elements.push({tag:'path',props:{d,stroke,strokeWidth,fill:'none'}});
  const text=(value,x,y,fontSize,fill,fontFamily=grotesk,fontWeight=700)=>elements.push({
    tag:'text',value,props:{x,y,fontSize,fill,fontFamily,fontWeight,fontStyle:'normal',opacity:1}});
  const handAt=(x,y,w)=>elements.push({tag:'image',props:{href:hand,x,y,width:w,height:w*1.25}});
  const phase=progress*Math.PI*2;
  const world=scene.world;
  const orbit=world==='orbit', press=world==='press';
  const custom=!orbit && !press && world!=='conversation';
  const bg=custom?[night,ivory,gold,copper][index%4]:orbit?night:press?gold:copper;
  const fg=bg===gold || bg===ivory?night:ivory;
  rect(0,0,1280,720,bg);
  if(custom){
    drawWorkshopObject(world,progress,{rect,disc,line},fg,bg===gold||bg===ivory?copper:gold,bg);
  }else if(orbit){
    // Parallax dots and elliptical orbits surround a rotating brass film reel.
    const cx=941+35*Math.cos(phase*.65),cy=331+22*Math.sin(phase);
    for(let j=0;j<38;j++)disc(726+(j*137+progress*(36+j%4*32))%562,(j*103)%720,1+j%3,ivory);
    for(let j=0;j<3;j++){
      const r=148+j*56,h=73+j*41;
      line(`M ${cx-r} ${cy} a ${r} ${h} -20 1 0 ${2*r} 0 a ${r} ${h} -20 1 0 ${-2*r} 0`,j===1?gold:copper,3);
    }
    disc(cx+12,cy+15,115,copper);disc(cx,cy,114,gold);
    for(let j=0;j<5;j++){const a=phase*.8+j*Math.PI*2/5;disc(cx+65*Math.cos(a),cy+65*Math.sin(a),28,night);}
    disc(cx,cy,12,night);
    handAt(cx-110+28*Math.sin(phase*.5),cy+80,340);
  }else if(press){
    // A paper sheet advances between two turning ink rollers.
    rect(0,0,1280,128,night);rect(0,586,1280,134,night);
    for(let j=0;j<2;j++){
      const y=j?600:117;
      rect(0,y-13,1280,26,copper);
      for(let k=-1;k<26;k++)rect(k*56+((progress*240)%56),y-9,25,18,ivory,6);
    }
    rect(67,151,1147,411,copper);rect(54,139,1147,411,ivory);
  }else{
    // Offset chat sheets slide past each other like a physical stack of proofs.
    for(let j=0;j<9;j++)line(`M ${-400+j*220+progress*80} 720 l 450 -720`,gold,2);
    const lift=26*Math.sin(phase*.65);
    rect(83,122+lift,1020,434,night,28);rect(112,102+lift*.6,1020,434,gold,28);
    rect(145,82,1020,434,ivory,28);
    disc(1060,455,70,copper);text('”',1022,499,121,ivory);
  }
  const x=orbit||custom?58:press?91:188, width=orbit||custom?630:press?1070:810;
  const radioQuote=world==='radio' && !scene.detail;
  const top=orbit?207:radioQuote?204:press?235:184, color=custom||orbit?fg:night;
  const fitted=(value,size,maxHeight,available=width)=>{
    const minimum=size>40?34:22;
    while(size>minimum && !fitsWords(value,available,size,grotesk,700))size--;
    let rows=wrap(value,available,size,grotesk,700);
    while(rows.length*size>maxHeight && size>16)rows=wrap(value,available,--size,grotesk,700);
    return {rows,size};
  };
  let {rows,size}=fitted(scene.value,custom?108:orbit?86:93,radioQuote?294:custom?247:205);
  text(scene.source || scene.title,x,top-42,19,custom?fg:orbit?gold:copper,mono,500);
  rows.forEach((r,j)=>text(r,x+(1-ease(progress*7-j*.14))*18,top+size*(j+.8),size,color));
  if(orbit && scene.detail){
    const detail=fitted(scene.detail,49,164,639);
    const leading=detail.size*1.08;
    const base=612-(detail.rows.length-1)*leading;
    rect(x,base-detail.size-22,106,6,gold);
    detail.rows.forEach((r,j)=>text(r,x,base+j*leading,detail.size,ivory));
  }else if(radioQuote){
    // The tuner feeds a full-width signal trace below the quote.
    const points=[];
    for(let j=0;j<=204;j++){
      const u=j/204,amplitude=48*Math.sin(Math.PI*u)**.7;
      const wave=Math.sin(phase*1.4-u*36)*Math.cos(u*15+phase*.6);
      points.push((j?'L':'M')+(52+1176*u)+' '+(575+wave*amplitude));
    }
    line(points.join(' '),bg===gold?night:gold,5);
  }else if(custom && scene.detail){
    // Set the story as a broad printed caption below the headline and machine.
    const panel=bg===night?ivory:night, lettering=panel===night?ivory:night;
    const detail=fitted(scene.detail,46,135,1100);
    rect(0,504,1280,150,panel);
    rect(54,523,6,111,bg===gold?copper:gold);
    const leading=detail.size*1.06;
    const baseline=579-(detail.rows.length-1)*leading/2+detail.size*.32;
    detail.rows.forEach((r,j)=>text(r,82,baseline+j*leading,detail.size,lettering));
  }else{
    const detail=fitted(scene.detail,30,orbit?150:100);
    const bottom=press?519:480;
    const bodyY=Math.max(top+rows.length*size+25,bottom-(detail.rows.length-1)*detail.size*1.1);
    detail.rows.forEach((r,j)=>text(r,x,bodyY+j*detail.size*1.1,detail.size,color));
  }
  text('OpenSverige',52,49,24,press?ivory:fg);
  text('WRAPPED / 2026',1001,48,17,press?ivory:fg,mono);
  rect(52,669,1176,3,press?ivory:fg);rect(52,663,Math.max(2,1176*progress),9,orbit||press?gold:night);
  sceneSignature(elements,stats,false,press?ivory:fg,press?night:bg);
  return {elements,opacity:1,radius:null,scale:1,y:0};
}
