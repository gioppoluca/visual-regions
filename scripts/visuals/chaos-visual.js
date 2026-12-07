import { BaseVisual } from "../core/base-visual.js";
import { buildRegionDistanceField } from "../core/region-distance-field.js";
import { ChaosShader } from "./chaos/chaos-shader.js";
const PERIOD=Math.PI*100;
export class ChaosVisual extends BaseVisual {
 createDisplayObject(){
  this.elapsed=0;this.field=buildRegionDistanceField(this.region.document.polygonTree,canvas.grid.size);
  this.boundaryTexture=PIXI.Texture.fromBuffer(this.field.data,this.field.width,this.field.height);
  Object.assign(this.boundaryTexture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.OFF});
  return new foundry.canvas.placeables.regions.RegionMesh(this.region,ChaosShader);
 }
 clock(){const time=(this.elapsed+this.config.timeOffset)%PERIOD;return {uFastTime:time%(Math.PI*2),uSlowTime:time*.02};}
 applyConfig(){
  super.applyConfig();const d=this.config,b=this.field.bounds,region=this.region.document.polygonTree.bounds;
  this.container.tint=0xffffff;this.container.visible=d.opacity>0&&d.intensity>0;
  // Use native Region bounds for the original resolution-normalized coordinates.
  Object.assign(this.container.shader.uniforms,{uBoundary:this.boundaryTexture,uBounds:[b.x,b.y,b.width,b.height],
   uGridSize:canvas.grid.size,uDistanceRange:this.field.range,uFeather:Math.max(d.feather,this.field.cell*2/canvas.grid.size),
   uRegionBounds:[region.x,region.y,Math.max(region.width,1),Math.max(region.height,1)],
   uScale:d.scale,uRotation:d.rotation*Math.PI/180,uDistortion:d.distortion,uDetail:d.detail,uIterations:d.iterations,
   uIntensity:d.intensity,uHue:d.hue*Math.PI/180,uSaturation:d.saturation,uBackgroundOpacity:d.backgroundOpacity,...this.clock()});
  const moving=this.container.visible&&d.speed>0;
  if(moving&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
  else if(!moving&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
 }
 animate(deltaMS){this.elapsed=(this.elapsed+Math.min(deltaMS,100)/1000*this.config.speed)%PERIOD;Object.assign(this.container.shader.uniforms,this.clock());}
 destroy(){super.destroy();this.boundaryTexture?.destroy(true);this.boundaryTexture=null;this.field=null;}
}
