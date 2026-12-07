import { BaseVisual } from "../core/base-visual.js";
import { LightningShader } from "./lightning/lightning-shader.js";
import { LightningEvents } from "./lightning/events.js";
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
export class LightningVisual extends BaseVisual {
 createDisplayObject(){
  this.events=new LightningEvents(this.region.document.polygonTree,canvas.grid.size);
  this.pathTexture=PIXI.Texture.fromBuffer(this.events.pathData,63,8);
  Object.assign(this.pathTexture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.NEAREST,mipmap:PIXI.MIPMAP_MODES.OFF});this.pathRevision=-1;
  return new foundry.canvas.placeables.regions.RegionMesh(this.region,LightningShader);
 }
 syncPaths(){Object.assign(this.container.shader.uniforms,this.events.uniforms());if(this.pathRevision!==this.events.pathRevision){this.pathRevision=this.events.pathRevision;this.pathTexture.baseTexture.resource.update();}}
 applyConfig(){
  super.applyConfig();this.surfaceRoot.setOrder(true);this.container.tint=0xffffff;const d=this.config;this.events.configure(d);
  this.container.visible=d.opacity>0&&d.intensity>0&&d.count>0&&d.rate>0;
  Object.assign(this.container.shader.uniforms,{uGridSize:canvas.grid.size,uColor:rgb(d.color),uIntensity:d.intensity,uWidth:d.width,uGlow:d.glow,uFlicker:d.flicker,uPaths:this.pathTexture});this.syncPaths();
  if(this.container.visible&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
  else if(!this.container.visible&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
 }
 animate(deltaMS){this.events.animate(Math.min(deltaMS,100)/1000);this.syncPaths();}
 destroy(){super.destroy();this.pathTexture?.destroy(true);this.pathTexture=null;this.events=null;}
}
