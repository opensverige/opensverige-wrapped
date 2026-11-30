const vocab = {
  project:['assembly','relay','blueprint'], help:['relay','waves','assembly'],
  milestone:['imprint','assembly','waves'], change:['blueprint','relay','imprint'],
  detour:['blueprint','waves','relay'], quote:['waves','imprint','relay'],
  humor:['imprint','waves','assembly']
};

export function chooseMotion(kind, history) {
  const options = vocab[kind] || ['assembly','waves','relay','blueprint','imprint'];
  const last = motion => history.lastIndexOf(motion);
  return options.slice().sort((a,b)=>last(a)-last(b))[0];
}

// Each gesture unfolds across the horizontal illustration area above the caption.
export function workshopGesture(kind,time,e,ink,paper,accent) {
  const clamp = v=>Math.max(0,Math.min(1,v));
  const ease = v=>{const p=clamp(v);return p*p*(3-2*p)};
  const rect=(x,y,width,height,fill)=>e.push({tag:'rect',props:{x,y,width,height,fill}});
  const line=(x,y,a,b,color,width,p=1)=>e.push({tag:'path',props:{
    d:'M'+x+' '+y+' L'+(x+(a-x)*p)+' '+(y+(b-y)*p),stroke:color,strokeWidth:width,fill:'none'}});
  if(kind==='blueprint'){
    function branch(x,y,length,angle,depth,start){
      const p=ease((time-start)/.24), a=x+length*Math.cos(angle), b=y+length*.32*Math.sin(angle);
      if(p===0)return;
      line(x,y,a,b,depth%2?ink:accent,3+depth*2,p);
      if(depth){for(const sign of [-1,1])branch(a,b,length*.66,angle+sign*.40,depth-1,start+.18);}
    }
    branch(174,235,340,0,4,0);
  }else if(kind==='assembly'){
    for(let i=0;i<9;i++){
      const p=ease((time-i*.058)/.52), x=195+i*99, y=170+(1-p)*(i%2?145:-70);
      rect(x,y,86,92,i%3?ink:accent);
      rect(x+16,y+19,53,5,paper);
      rect(x+16,y+31,32,5,paper);
    }
  }else if(kind==='relay'){
    const points=[[117,276],[337,276],[445,153],[727,153],[850,272],[1155,272]];
    points.slice(1).forEach(([a,b],i)=>{
      const [x,y]=points[i],p=ease(time*5-i);
      line(x,y,a,b,ink,3);
      if(p){line(x,y,a,b,accent,12,p);rect(x+(a-x)*p-9,y+(b-y)*p-9,18,18,ink);}
    });
  }else if(kind==='waves'){
    for(let i=0;i<58;i++){
      const u=i/57, wave=Math.sin(u*13-time*9), envelope=Math.sin(Math.PI*u);
      const h=10+148*envelope*(.2+.8*wave*wave);
      rect(107+i*18,230-h/2,10,h,wave>0?ink:accent);
    }
  }else {
    for(let i=0;i<5;i++){
      const p=ease((time-i*.15)/.4),x=225+i*205,y=219+(i%2)*28;
      if(!p)continue;
      const r=63*p;
      e.push({tag:'rect',props:{x:x-r,y:y-r,width:2*r,height:2*r,rx:r,fill:i%2?accent:ink}});
      line(x-r*.5,y,x-r*.12,y+r*.33,paper,6,p);
      line(x-r*.12,y+r*.33,x+r*.50,y-r*.4,paper,6,p);
    }
  }
}
