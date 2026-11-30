/* Positions refer to the illustration stage; time is a fraction of scene duration. */
const kinds=['window','phone','sheet','message','node','scanner','cards','cursor'];
const smooth=p=>p*p*(3-2*p);
export function validPlan(plan){
  return plan?.version===1 && ['stage','spread'].includes(plan.layout) &&
    Array.isArray(plan.objects) && plan.objects.length>0 && plan.objects.length<=8 &&
    plan.objects.every(o=>o && kinds.includes(o.type) && Array.isArray(o.keys) && o.keys.length>=2 && o.keys.length<=8 &&
      o.keys.every((k,i)=>Array.isArray(k) && k.length===4 && k.every(Number.isFinite) &&
        k.every(v=>v>=0 && v<=1) && (!i || k[0]>o.keys[i-1][0])));
}
const object=(type,...keys)=>({type,keys});
export function defaultPlan(scene){
  const copy=scene.value+' '+scene.detail;
  const actor=object('cursor',[0,.14,.7,0],[.14,.22,.5,.65],[.42,.47,.43,.65],[.73,.78,.44,.65],[1,.66,.5,.5]);
  let objects;
  if(/butik|webbshop|affiliat/i.test(copy)){
    objects=[object('window',[0,.38,.54,0],[.4,.34,.48,.86],[.78,.34,.48,.86],[1,.5,.46,1]),
      object('phone',[.22,.4,.55,0],[.62,.78,.47,.68],[1,.86,.48,.56]),actor];
  }else if(/bugg|felsök/i.test(copy)){
    objects=[object('window',[0,.5,.47,.65],[.32,.48,.46,1],[.8,.31,.48,.7],[1,.25,.48,.56]),
      object('scanner',[.1,.22,.32,0],[.2,.22,.32,.8],[.67,.65,.59,.8],[.8,.7,.55,0]),
      object('sheet',[.58,.46,.5,0],[.9,.74,.48,.84],[1,.7,.48,.94])];
  }else if(/arbetsyt|delas upp|förgrena/i.test(copy)){
    objects=[object('window',[0,.5,.5,.75],[.25,.5,.5,.9],[.78,.24,.42,.53],[1,.18,.4,.48]),
      object('window',[.23,.5,.5,0],[.7,.52,.64,.55],[1,.46,.65,.55]),
      object('window',[.36,.5,.5,0],[.76,.78,.39,.52],[1,.74,.43,.78]),actor];
  }else{
    const main={quote:'message',humor:'message',project:'cards',milestone:'sheet',change:'window',help:'message',detour:'node'}[scene.kind] || 'cards';
    objects=[object(main,[0,.18,.63,.15],[.35,.34,.48,.82],[.68,.42,.48,.8],[1,.6,.47,.95]),
      object('node',[.12,.12,.67,0],[.38,.18,.68,.4],[.72,.7,.43,.45],[1,.8,.43,.28])];
  }
  return {version:1,layout:scene.kind==='quote'?'spread':'stage',objects};
}
function pose(keys,time){
  if(time<keys[0][0]) return null;
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1],b=keys[i];
    if(time<=b[0]){
      const p=smooth((time-a[0])/(b[0]-a[0]));
      return a.slice(1).map((v,j)=>v+(b[j+1]-v)*p);
    }
  }
  return keys.at(-1).slice(1);
}
export function drawPlan(plan,time,e,ink,paper,accent){
  for(const o of plan.objects){
    const point=pose(o.keys,time);
    if(!point || point[2]<.015) continue;
    const [u,v,z]=point,x=185+u*910,y=115+v*280;
    const rect=(dx,dy,w,h,color,r=0)=>e.push({tag:'rect',props:{x:x+dx*z,y:y+dy*z,width:w*z,height:h*z,rx:r*z,fill:color}});
    const shape=(points,width)=>e.push({tag:'path',props:{d:points.map(([a,b],i)=>(i?'L':'M')+(x+a*z)+' '+(y+b*z)).join(' '),stroke:ink,strokeWidth:width*z,fill:'none'}});
    if(o.type==='cursor'){shape([[0,0],[18,57],[29,34],[56,24],[0,0]],8);continue;}
    if(o.type==='node'){rect(-48,-48,96,96,accent,48);rect(-20,-20,40,40,ink,20);continue;}
    if(o.type==='scanner'){rect(-50,-54,100,108,accent,14);rect(-41,-45,82,90,paper,9);rect(-50,0,100,6,ink);continue;}
    const w=o.type==='phone'?127:o.type==='sheet'?235:345,h=o.type==='phone'?232:185;
    rect(-w/2+9,-h/2+12,w,h,accent,16);
    rect(-w/2,-h/2,w,h,ink,16);
    rect(-w/2+5,-h/2+5,w-10,h-10,paper,12);
    if(o.type==='window'||o.type==='phone') rect(-w/2+12,-h/2+26,w-24,4,ink);
    if(o.type==='cards'||o.type==='window'){
      for(let j=0;j<3;j++){rect(-w*.41+j*w*.29,-30,w*.24,52,accent,5);rect(-w*.41+j*w*.29,37,w*.19,5,ink);}
    }else{
      for(let j=0;j<3;j++)rect(-w*.35,-28+j*31,w*(j===2?.45:.7),8,j===0?accent:ink,3);
      if(o.type==='message')shape([[-95,88],[-109,110],[-63,90]],5);
    }
  }
}
