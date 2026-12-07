import { MOSS_ATLAS,MOSS_MASK } from "../../common.js";
import { loadSpriteAtlas } from "../../core/sprite-atlas.js";
import { buildMossData } from "./data.js";
const loaded=new Map();
function dataTexture(data,width,height){
  const texture=PIXI.Texture.fromBuffer(data,width,height);
  texture.baseTexture.alphaMode=PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA;
  texture.baseTexture.scaleMode=PIXI.SCALE_MODES.LINEAR;texture.baseTexture.mipmap=PIXI.MIPMAP_MODES.OFF;
  return texture;
}
export function loadMossAtlas(path,maskPath,rows) {
  const source=path||MOSS_ATLAS,maskSource=maskPath||(source===MOSS_ATLAS?MOSS_MASK:""),key=JSON.stringify([source,maskSource,rows]);
  if(loaded.has(key))return loaded.get(key);
  const promise=(async()=>{
    const frames=await loadSpriteAtlas(source,rows),base=frames[0].baseTexture,width=base.realWidth,height=base.realHeight;
    const externalMask=maskSource?await PIXI.Assets.load(maskSource):null;
    if(externalMask&&(externalMask.width!==width||externalMask.height!==height))throw new Error(game.i18n.localize("VISUAL_REGIONS.Moss.InvalidMask"));
    const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
    const context=canvas.getContext("2d",{willReadFrequently:true});context.drawImage(base.resource.source,0,0,width,height);
    const data=buildMossData(context.getImageData(0,0,width,height).data,width,height,rows);
    return {texture:new PIXI.Texture(base),mask:externalMask??dataTexture(data.mask,width,height),
      heightTexture:dataTexture(data.height,width,height),width,height,rows};
  })().catch(error=>{loaded.delete(key);throw error;});
  loaded.set(key,promise);return promise;
}
