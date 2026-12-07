import { MODULE_ID } from "../../common.js";
export const RIVER_SURFACE_TEXTURE=`modules/${MODULE_ID}/assets/river/water-normal.png`;
let loaded;
/** RGB is a normal and alpha is height data: never premultiply or color-convert. */
export function loadRiverSurfaceTexture() {
  return loaded??=(async()=>{
    const response=await fetch(RIVER_SURFACE_TEXTURE);
    if(!response.ok)throw new Error(`Cannot load river surface: ${response.status}`);
    const bitmap=await createImageBitmap(await response.blob(),{premultiplyAlpha:"none",colorSpaceConversion:"none"});
    const base=new PIXI.BaseTexture(bitmap,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,
      scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.ON,wrapMode:PIXI.WRAP_MODES.REPEAT,
      resourceOptions:{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,ownsImageBitmap:true}});
    return new PIXI.Texture(base);
  })().catch(error=>{loaded=null;throw error;});
}
