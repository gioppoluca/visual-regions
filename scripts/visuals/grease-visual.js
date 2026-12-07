import { BaseVisual } from "../core/base-visual.js";
import { buildRegionDistanceField } from "../core/region-distance-field.js";
import { GreaseShader } from "./grease/grease-shader.js";
const rgb=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255);
export class GreaseVisual extends BaseVisual {
  createDisplayObject(){
    this.time=0;this.field=buildRegionDistanceField(this.region.document.polygonTree,canvas.grid.size);
    this.boundaryTexture=PIXI.Texture.fromBuffer(this.field.data,this.field.width,this.field.height);
    Object.assign(this.boundaryTexture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.OFF});
    return new foundry.canvas.placeables.regions.RegionMesh(this.region,GreaseShader);
  }
  applyConfig(){
    super.applyConfig();this.surfaceRoot.setOrder(false);this.container.tint=0xffffff;
    const d=this.config,b=this.field.bounds;
    this.container.visible=d.coverage>0&&d.opacity>0;
    Object.assign(this.container.shader.uniforms,{uBoundary:this.boundaryTexture,uBounds:[b.x,b.y,b.width,b.height],
      uGridSize:canvas.grid.size,uDistanceRange:this.field.range,uFeather:Math.max(d.feather,this.field.cell*2/canvas.grid.size),
      uCoverage:d.coverage,uScale:d.scale,uRelief:d.relief,uGloss:d.gloss,uSeed:d.seed,
      uBase:rgb(d.baseColor),uHighlight:rgb(d.highlightColor),uIridescence:d.iridescence?1:0,uTime:this.time});
    const moving=this.container.visible&&d.speed>0&&d.relief>0;
    if(moving&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
    else if(!moving&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
  }
  animate(deltaMS){
    this.time=(this.time+Math.min(deltaMS,100)/1000*this.config.speed*Math.PI*2)%(Math.PI*2);
    this.container.shader.uniforms.uTime=this.time;
  }
  destroy(){super.destroy();this.boundaryTexture?.destroy(true);this.boundaryTexture=null;this.field=null;}
}
