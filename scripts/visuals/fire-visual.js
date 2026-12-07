import { BaseVisual } from "../core/base-visual.js";
import { buildFireBoundary } from "./fire/boundary.js";
import { FireGroundShader } from "./fire/fire-shaders.js";
import { FireFlames } from "./fire/flames.js";
import { FireSmoke } from "./fire/smoke.js";
import { FireEmbers } from "./fire/embers.js";
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
export class FireVisual extends BaseVisual {
 get particlesAboveTokens(){return true;}
 createDisplayObject(){
  this.time=0;this.field=buildFireBoundary(this.region.document.polygonTree,canvas.grid.size);
  this.boundaryTexture=PIXI.Texture.fromBuffer(this.field.data,this.field.width,this.field.height);
  Object.assign(this.boundaryTexture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.OFF});
  const root=new PIXI.Container();this.ground=root.addChild(new foundry.canvas.placeables.regions.RegionMesh(this.region,FireGroundShader));this.lowerFlames=root.addChild(new PIXI.Container());return root;
 }
 createParticleDisplayObject(){
  const root=new PIXI.Container(),upper=root.addChild(new PIXI.Container());
  this.flames=new FireFlames(this.lowerFlames,upper,this.region.document.polygonTree,canvas.grid.size,this.field);
  this.embers=new FireEmbers(root,this.region.document.polygonTree,canvas.grid.size,this.field);
  this.smoke=new FireSmoke(this.region,this.container,root,this.field);return root;
 }
 applyConfig(){
  super.applyConfig();this.surfaceRoot.setOrder(false);const d=this.config,b=this.field.bounds;
  const uniforms={uBoundary:this.boundaryTexture,uBounds:[b.x,b.y,b.width,b.height],uGridSize:canvas.grid.size,uDistanceRange:this.field.range,
   uFeather:Math.max(d.feather,this.field.cell*2/canvas.grid.size),uOverflow:d.overflow,uIntensity:d.intensity,
   uLow:rgb(d.lowColor),uBody:rgb(d.bodyColor),uCore:rgb(d.coreColor)};
  const hash=Math.imul(d.seed^(d.seed>>>16),0x45d9f3b);
  this.ground.tint=0xffffff;this.ground.alpha=d.groundOpacity;this.ground.visible=d.groundEnabled&&d.coverage>0&&d.intensity>0&&d.groundOpacity>0;
  Object.assign(this.ground.shader.uniforms,uniforms,{uOverflow:0,uCoverage:d.coverage,uScale:d.scale,uTime:this.time,uOffset:[hash&255,(hash>>>8)&255]});
  this.flames.configure(d,uniforms);this.embers.configure(d);this.smoke.configure(d);this.updateTicker();
 }
 updateTicker(){
  const d=this.config,fire=d.intensity>0&&(this.ground.visible||(d.flamesEnabled&&d.flameOpacity>0&&this.flames.patches.length>0)||this.embers.particles.length>0),moving=d.opacity>0&&d.speed>0&&(fire||this.smoke.moving);
  if(moving&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
  else if(!moving&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
 }
 animate(deltaMS){
  const seconds=Math.min(deltaMS,100)/1000;this.time=(this.time+seconds*this.config.speed*.8)%(Math.PI*2);this.ground.shader.uniforms.uTime=this.time;
  this.flames.animate(seconds);this.embers.animate(seconds);this.smoke.animate(seconds);
 }
 destroy(){this.flames?.destroy();this.embers?.destroy();this.smoke?.destroy();super.destroy();this.flames=this.embers=this.smoke=null;this.boundaryTexture?.destroy(true);this.boundaryTexture=null;this.field=null;}
}
