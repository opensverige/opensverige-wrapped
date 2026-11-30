export const hand='/static/wrapped-hand.png';
export const avatarClip='url(#wrapped-avatar-circle)';

export function profileAvatar(elements,stats,x,y,size,ink,paper) {
  const initial=Array.from((stats.name || '').trim())[0] || '•';
  elements.push(
    {tag:'rect',props:{x,y,width:size,height:size,rx:size/2,fill:ink}},
    {tag:'text',value:initial.toLocaleUpperCase('sv-SE'),props:{
      x:x+size/2,y:y+size*.68,fontSize:size*.51,fontFamily:'Familjen Grotesk, sans-serif',
      fontStyle:'normal',fontWeight:700,fill:paper,opacity:1,textAnchor:'middle'
    }}
  );
  if(stats.avatar)elements.push({tag:'image',props:{
    href:stats.avatar,x:x+2,y:y+2,width:size-4,height:size-4,clipPath:avatarClip
  }});
}

const font='Familjen Grotesk, sans-serif';
let measure;

export function sceneSignature(elements,stats,portrait,foreground,background){
  const x=portrait?81:52, y=portrait?1296:677, height=portrait?45:38;
  const size=portrait?25:22, name=String(stats.name || '').trim();
  measure ??= new OffscreenCanvas(1,1).getContext('2d');
  measure.font='700 '+size+'px '+font;
  const width=measure.measureText(name).width;
  const textSize=size*Math.min(1,555/Math.max(1,width));
  profileAvatar(elements,stats,x,y,height,foreground,background);
  elements.push({tag:'text',value:name,props:{x:x+height+10,y:y+height/2+textSize*.33,
    fontSize:textSize,fontFamily:font,fontStyle:'normal',fontWeight:700,fill:foreground,opacity:1}});
}
