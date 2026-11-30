const families={
  project:['press','loom','crane','gears'],change:['switch','prism','orbit'],
  detour:['orbit','prism','radar'],help:['patch','switch','conversation'],
  milestone:['stamp','crane','press'],quote:['conversation','radio','loom'],
  humor:['radio','stamp','conversation']
};
const catalog=[...new Set(Object.values(families).flat())];

export function nextWorld(kind,used) {
  return [...(families[kind] || []),...catalog].find(key=>!used.includes(key));
}

export function drawWorkshopObject(world,p,{rect,disc,line},fg,accent,bg){
  const t=p*Math.PI*2;
  const bar=(x,y,a,b,w=8,color=fg)=>line('M'+x+' '+y+' L'+a+' '+b,color,w);
  const pin=(x,y,r=12)=>{disc(x,y,r,fg);disc(x,y,r*.45,bg)};
  switch(world){
    case 'loom':
      for(let i=0;i<12;i++)bar(800+i*30,160,800+i*30,515,4);
      for(let i=0;i<10;i++)bar(778,496-i*29,778+Math.min(1,Math.max(0,p*13-i))*380,496-i*29,14,accent);
      rect(789+150*(1+Math.cos(t*4)),184,91,30,fg,15);break;
    case 'crane':{
      const x=855+190*p,y=355+58*Math.cos(t);
      bar(775,166,1190,166,18);rect(x-30,141,60,42,accent,8);
      bar(x,180,x,y,4);bar(x,y,x-62,y+47,5);bar(x,y,x+62,y+47,5);
      rect(x-83,y+46,166,100,fg,7);
      for(let j=0;j<3;j++)bar(x-59+j*54,y+55,x-59+j*54,y+137,5,bg);break;}
    case 'gears':
      for(const [x,y,r,dir] of [[905,310,101,1],[1079,399,88,-1]]){
        for(let j=0;j<12;j++){const a=j*Math.PI/6+t*dir;disc(x+r*Math.cos(a),y+r*Math.sin(a),18,accent);}
        disc(x,y,r,accent);pin(x,y,r*.34);
        for(let j=0;j<3;j++){const a=j*Math.PI*2/3+t*dir;disc(x+r*.62*Math.cos(a),y+r*.62*Math.sin(a),13,bg);}
      }break;
    case 'switch':{
      const a=-1.05+2.1*(.5-.5*Math.cos(t));
      for(let j=0;j<9;j++){const b=-1.05+j*.2625;pin(968+167*Math.sin(b),398-167*Math.cos(b),10);}
      bar(968,398,968+145*Math.sin(a),398-145*Math.cos(a),23,accent);pin(968,398,35);break;}
    case 'prism':
      line('M 889 437 L 974 200 L 1085 437 Z',fg,7);
      bar(731,307,932,328,9);
      for(let j=0;j<7;j++)bar(932,328,1227,248+j*30+22*Math.sin(t+j*.3),7,j%2?fg:accent);break;
    case 'radar':
      for(let j=1;j<=3;j++)line('M '+(977-j*53)+' 328 a '+j*53+' '+j*53+' 0 1 0 '+j*106+' 0 a '+j*53+' '+j*53+' 0 1 0 -'+j*106+' 0',fg,2);
      bar(977,328,977+159*Math.cos(t),328+159*Math.sin(t),6,accent);
      for(let j=0;j<4;j++){const a=j*1.8;disc(977+(55+j*28)*Math.cos(a),328+(55+j*28)*Math.sin(a),4+9*Math.pow((1+Math.cos(t-a))/2,7),accent);}break;
    case 'patch':
      for(let j=0;j<3;j++){
        const y=220+j*96;line('M 822 '+y+' C 917 '+(y+117*Math.sin(t+j))+' 1040 '+(460-j*78)+' 1128 '+(412-j*96),accent,12);
        pin(822,y);pin(1128,412-j*96);
      }break;
    case 'stamp':{
      const lift=80*Math.abs(Math.cos(t));
      rect(816,435,334,29,fg,5);rect(849,394-lift,268,34,accent,9);
      rect(946,281-lift,76,116,fg,18);disc(984,273-lift,57,fg);
      if(lift<35)for(let j=0;j<5;j++)bar(840+j*70,467,822+j*78,485+(35-lift),4,accent);break;}
    case 'radio':
      rect(782,204,403,243,fg,22);rect(810,234,347,56,bg,6);
      for(let j=0;j<26;j++)rect(817+j*13,246,2,j%5?12:28,fg);
      rect(824+291*p,240,6,41,accent);
      for(let j=0;j<12;j++)rect(814+j*19,319,8,97,accent,4);
      disc(1100,365,43,bg);bar(1100,365,1100+26*Math.sin(t),365-26*Math.cos(t),5,accent);break;
  }
}
