const ink='#171714',gold='#FFD60A',rust='#A73715',cream='#FFF8E9';
const ease=value=>{const p=Math.max(0,Math.min(1,value));return p*p*(3-2*p)};
const mix=(a,b,p)=>a+(b-a)*p;

// A cut straddles the story boundary. The two scenes keep their own local clocks.
export function mechanicalCut(outgoing,incoming,world,next,p){
  const elements=[];
  const rect=(x,y,width,height,fill,rx=0)=>elements.push({tag:'rect',props:{x,y,width,height,fill,rx}});
  const disc=(x,y,r,color)=>rect(x-r,y-r,2*r,2*r,color,r);
  const overlay={elements,scale:1,x:0,y:0,radius:null,opacity:1};
  if(world==='orbit'){
    const inHalf=p<.5;
    const q=inHalf?ease(p*2):ease(2-2*p);
    // Pick up the reel at its final orbital position, then land on the incoming stock.
    const x=inHalf?mix(921,640,q):mix(next==='press'?0:1280,640,q);
    const y=inHalf?mix(331,360,q):mix(next==='press'?117:425,360,q);
    const r=inHalf?mix(114,790,q):790*q;
    if(r>0){
      disc(x,y,r,gold);
      const hole=inHalf?28*(1-ease(p*2.8)):0;
      if(hole>0)for(let j=0;j<5;j++){
        const a=(j+.01)*Math.PI*2/5+Math.PI*1.6+p*5;
        disc(x+65*Math.cos(a),y+65*Math.sin(a),hole,ink);
      }
    }
    return [inHalf?outgoing:incoming,overlay];
  }
  const q=ease(p);
  if(world==='press'){
    // The black roller carries the edge of the printed sheet across the new scene.
    const edge=mix(1328,-50,q);
    rect(edge-28,0,56,720,ink,24);
    for(let j=-1;j<13;j++)rect(edge-13,j*72+((q*260)%72),26,36,gold,9);
    return [incoming,{...outgoing,x:edge-1328},overlay];
  }
  // The outgoing conversation sheet lifts, revealing two offset proofs underneath.
  const travel=ease(p)*930;
  rect(22,680-travel,1236,58,rust,12);
  rect(43,707-travel,1194,48,cream,12);
  return [incoming,overlay,{...outgoing,y:-travel}];
}
