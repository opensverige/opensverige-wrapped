const motifs=[
  [/knappen|knappstorlek/i,'button'],[/kontrakt|avtal/i,'contract'],
  [/trall|virke/i,'timber'],[/butik|affilat|affiliat/i,'shop'],
  [/modell|geometri|3d/i,'cube'],[/bugg|felsök/i,'debug'],
  [/testfall|checklista/i,'checks'],[/arbetsyt/i,'workspace'],
  [/beta|release/i,'release'],[/harness|android/i,'devices'],
  [/flight|testar appar|testrigg/i,'flight'],[/agent|nätverk/i,'network']
];
export function storyArt(scene,t,e,mark,panel) {
  const copy=[scene.value,scene.detail].join(' ');
  const motif=motifs.find(([pattern])=>pattern.test(copy))?.[1] || 'conversation';
  const wave=(Math.sin(t*1.7)+1)/2;
  const box=(x,y,width,height,fill=mark,rx=0)=>e.push({tag:'rect',props:{x,y,width,height,fill,rx}});
  const line=(d,w=6)=>e.push({tag:'path',props:{d,stroke:mark,strokeWidth:w,fill:'none'}});
  const dot=(x,y,r)=>box(x-r,y-r,2*r,2*r,mark,r);
  const frame=(x,y,w,h,r=10)=>{box(x,y,w,h,mark,r);box(x+6,y+6,w-12,h-12,panel,Math.max(0,r-5));};
  const tick=(x,y,p)=>line('M'+x+' '+y+' l'+9*p+' '+9*p+' l'+22*p+' '+(-26*p),7);
  switch(motif) {
    case 'contract':
      frame(910,175,245,340);
      for(let j=0;j<4;j++) box(943,229+j*38, j%2?111:169,6);
      line('M946 451 q15 -42 22 -12 t25 -11 t23 0',4);
      dot(1128,467,30+3*wave); box(1110,462,36,9,panel);
      break;
    case 'flight': {
      frame(865,234,339,237); line('M870 272 H1198',4);
      const p=(t*.25)%1,x=900+260*p,y=386-55*Math.sin(p*Math.PI);
      line('M900 386 Q1030 276 1160 386',3);
      line('M'+(x-16)+' '+(y+9)+' l34 -10 l-30 -12 l6 11 z',5);
      dot(900,386,6); dot(1160,386,6); break;
    }
    case 'timber':
      for(let j=0;j<5;j++){const x=878+j*63;frame(x,214+8*j,55,255);line('M'+(x+16)+' 295 q12 40 0 85',2);}
      box(869+13*wave,489,319,22); for(let j=0;j<14;j++) box(878+13*wave+j*22,490,3,j%3?7:15,panel);
      break;
    case 'shop':
      frame(906,300,250,187);box(929,345,94,76);frame(1051,340,74,147);
      for(let j=0;j<7;j++)box(887+j*42,250,42,74+6*Math.sin(t+j*.35),j%2?panel:mark,9);
      line('M885 249 H1184',7);break;
    case 'cube': {
      const vertices=[];
      for(const h of [-1,1]) for(let j=0;j<4;j++){const a=t*.48+j*Math.PI/2;vertices.push([1035+129*Math.cos(a),355+84*h+42*Math.sin(a)]);}
      for(let j=0;j<8;j++){const a=vertices[j],b=vertices[(j<4?0:4)+(j+1)%4];line('M'+a+' L'+b);if(j<4)line('M'+a+' L'+vertices[j+4]);}
      break;
    }
    case 'debug':
      frame(875,229,314,245);
      for(let j=0;j<5;j++)box(902,270+j*34,78+j%3*27,5);
      {const x=1083+25*Math.sin(t),y=349+29*Math.cos(t);dot(x,y,37);box(x-29,y-29,58,58,panel,29);line('M'+(x+24)+' '+(y+26)+' l38 40',12);dot(x,y,9);}
      break;
    case 'checks':
      frame(916,195,235,322);
      for(let j=0;j<4;j++){const y=252+j*60;frame(937,y-12,35,35,4);box(988,y,129-j*12,7);tick(940,y+2,Math.min(1,Math.max(.01,(t%4)*2-j)));}
      break;
    case 'workspace':
      for(let j=0;j<3;j++){const x=876+j*48+wave*j*12,y=216+j*44;box(x,y,215,152,panel);frame(x,y,215,152);line('M'+x+' '+(y+28)+' h215',4);dot(x+15,y+14,4);}
      break;
    case 'release':
      line('M951 506 V215 M951 404 C1080 404 1098 351 1098 240');
      for(const [x,y] of [[951,474],[951,404],[951,268],[1098,240]])dot(x,y,13);
      dot(1098,240,22+6*wave);box(1088,230,20,20,panel,10);break;
    case 'devices':
      frame(864,240,241,152);box(973,390,18,30);box(924,419,116,7);frame(1121,290,73,152);
      for(let j=0;j<3;j++)box(887,277+j*28,68+wave*(64-j*14),6);dot(1157,426,4);break;
    case 'button': {
      const w=153+158*wave,x=1034-w/2;box(x,302,w,94,mark,45);box(x+44,342,w-88,12,panel,6);
      line('M1090 373 l14 64 l14 -22 l24 -7 z',5);break;
    }
    case 'network':
      for(let j=0;j<5;j++){const a=j*Math.PI*.4+t*.13,x=1034+145*Math.cos(a),y=360+135*Math.sin(a),p=(t*.45+j*.2)%1;line('M1034 360 L'+x+' '+y,4);dot(x,y,17);dot(1034+(x-1034)*p,360+(y-360)*p,7);}
      dot(1034,360,31);break;
    default:
      frame(872,245,223,109,24);frame(1006,369,187,92,22);
      for(let j=0;j<3;j++)dot(921+j*49,299+5*Math.sin(t*3-j),9);
      box(1036,409,105*wave+20,7);
  }
}
