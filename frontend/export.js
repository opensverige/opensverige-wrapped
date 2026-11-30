import {filmSize} from './workshop-story';
importScripts('/static/year-codec.js');
import {loadImages,paint} from './paint';

import {addMusic} from './music';
import {fps,totalFrames,buildScenes} from './design';

self.onmessage = async ({data}) => {
  const stats=data.stats ?? data;
  let encoder;
  try {
    await Promise.all([
      ['Familjen Grotesk','familjen',{weight:'400 700'}],
      ['Instrument Serif','instrument',{style:'italic'}],
      ['JetBrains Mono','jetbrains',{weight:'400 500'}]
    ].map(async ([name,file,options])=>{
      const face=new FontFace(name,'url(/static/fonts/'+file+'.ttf)',options);
      self.fonts.add(await face.load());
    }));
    const scenes = data.scenes ?? buildScenes(stats);
    const frames = totalFrames(scenes);
    const image = await loadImages(stats);
    const canvas = new OffscreenCanvas(...filmSize(stats.format));
    const ctx = canvas.getContext('2d',{willReadFrequently:true});
    encoder = await self.HME.createH264MP4Encoder();
    encoder.width = canvas.width;
    encoder.height = canvas.height;
    encoder.frameRate = fps;
    encoder.initialize();
    for (let frame=0; frame<frames; frame++) {
      paint(canvas,stats,frame,scenes,image);
      const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data;
      encoder.addFrameRgba(pixels);
      if (frame % 12 === 0) self.postMessage({percent:Math.round(frame/frames*100)});
    }
    encoder.finalize();
    const file = await addMusic(encoder.FS.readFile(encoder.outputFilename),frames/fps,stats.format);
    self.postMessage({file});
  } catch {
    self.postMessage({error:true});
  } finally {
    encoder?.delete();
  }
};
