import { MODULE_ID } from "../../common.js";
import { loadSpriteAtlas } from "../../core/sprite-atlas.js";
export const THORNS_ATLAS=`modules/${MODULE_ID}/assets/thorns/brambles.png`;
const loaded=new Map();

/** Chamfer distance inside the exact silhouette gives stems a rounded cross-section. */
export function buildThornHeight(pixels,width,height) {
  const distance=new Float32Array(width*height),diagonal=Math.SQRT2;
  for(let i=0;i<distance.length;i++)distance[i]=pixels[i*4+3]>25?Math.min(width,height):0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const i=y*width+x;if(!distance[i])continue;
    distance[i]=Math.min(distance[i],x?distance[i-1]+1:1,y?distance[i-width]+1:1,
      x&&y?distance[i-width-1]+diagonal:diagonal,y&&x+1<width?distance[i-width+1]+diagonal:diagonal);
  }
  for(let y=height-1;y>=0;y--)for(let x=width-1;x>=0;x--) {
    const i=y*width+x;if(!distance[i])continue;
    distance[i]=Math.min(distance[i],x+1<width?distance[i+1]+1:1,y+1<height?distance[i+width]+1:1,
      x+1<width&&y+1<height?distance[i+width+1]+diagonal:diagonal,x&&y+1<height?distance[i+width-1]+diagonal:diagonal);
  }
  const output=new Uint8Array(width*height*4),radius=Math.max(2,width/4*0.04);
  for(let i=0;i<distance.length;i++) {
    const t=Math.min(distance[i]/radius,1),luma=(pixels[i*4]*0.2126+pixels[i*4+1]*0.7152+pixels[i*4+2]*0.0722)/255;
    const value=Math.round(255*Math.sqrt(t*(2-t))*(0.85+0.15*luma));
    output[i*4]=output[i*4+1]=output[i*4+2]=value;output[i*4+3]=255;
  }
  return output;
}
export function loadThornsAtlas(path,rows) {
  const key=JSON.stringify([path||THORNS_ATLAS,rows]);if(loaded.has(key))return loaded.get(key);
  const promise=loadSpriteAtlas(path||THORNS_ATLAS,rows).then(frames=>{
    const base=frames[0].baseTexture,width=base.realWidth,height=base.realHeight;
    const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
    const context=canvas.getContext("2d",{willReadFrequently:true});context.drawImage(base.resource.source,0,0,width,height);
    const pixels=context.getImageData(0,0,width,height).data;
    const heightTexture=PIXI.Texture.fromBuffer(buildThornHeight(pixels,width,height),width,height);
    heightTexture.baseTexture.alphaMode=PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA;
    heightTexture.baseTexture.scaleMode=PIXI.SCALE_MODES.LINEAR;heightTexture.baseTexture.mipmap=PIXI.MIPMAP_MODES.OFF;
    return {texture:new PIXI.Texture(base),heightTexture,width,height,rows};
  }).catch(error=>{loaded.delete(key);throw error;});
  loaded.set(key,promise);return promise;
}
