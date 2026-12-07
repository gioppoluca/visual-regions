import { MODULE_ID } from "../../common.js";
let loaded;
/** Shared grayscale+alpha textures: retain HD detail without storing four GPU channels. */
export function loadBlackTentacleAtlases(){
  if(loaded)return loaded;
  const textures=[];
  loaded=(async()=>{
    for(let i=1;i<=8;i++){
      const path=`modules/${MODULE_ID}/assets/black-tentacles/motion-hd-${i}.png`,response=await fetch(path);
      if(!response.ok)throw new Error(`Loading tentacle atlas: ${path}`);
      const bitmap=await createImageBitmap(await response.blob(),{premultiplyAlpha:"none",colorSpaceConversion:"none"});
      const width=bitmap.width,height=bitmap.height,canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
      const context=canvas.getContext("2d",{willReadFrequently:true});context.drawImage(bitmap,0,0);
      const pixels=context.getImageData(0,0,width,height).data;bitmap.close();
      const data=new Uint8Array(width*height*2);
      for(let p=0,j=0;p<pixels.length;p+=4,j+=2){data[j]=Math.round(pixels[p]*pixels[p+3]/255);data[j+1]=pixels[p+3];}
      canvas.width=canvas.height=1;
      textures.push(PIXI.Texture.fromBuffer(data,width,height,{format:PIXI.FORMATS.RG,type:PIXI.TYPES.UNSIGNED_BYTE,
        alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.ON}));
    }
    return textures;
  })().catch(error=>{for(const texture of textures)texture.destroy(true);loaded=null;throw error;});
  return loaded;
}
