import { MODULE_ID } from "../../common.js";
let loaded;
/** Packed material channels are data, not premultiplied display colors. Shared per client. */
export function loadMoldAtlas(){
  return loaded??=(async()=>{
    const response=await fetch(`modules/${MODULE_ID}/assets/mold/mold-material.png`);
    if(!response.ok)throw new Error(`Cannot load mold atlas: ${response.status}`);
    const bitmap=await createImageBitmap(await response.blob(),{premultiplyAlpha:"none",colorSpaceConversion:"none"});
    return new PIXI.Texture(new PIXI.BaseTexture(bitmap,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,
      scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.ON,wrapMode:PIXI.WRAP_MODES.CLAMP,
      resourceOptions:{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,ownsImageBitmap:true}}));
  })().catch(error=>{loaded=null;throw error;});
}
