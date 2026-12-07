import { BaseVisual } from "../core/base-visual.js";
import { buildRegionDistanceField } from "../core/region-distance-field.js";
import { ThundercloudShader,ThundercloudDisplayShader } from "./thundercloud/thundercloud-shader.js";
import { CloudFlashes } from "./thundercloud/flashes.js";
import { CLOUD_QUALITY } from "./thundercloud/quality.js";
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
export class ThundercloudVisual extends BaseVisual {
 createDisplayObject(){
  this.time=0;this.field=buildRegionDistanceField(this.region.document.polygonTree,canvas.grid.size);
  this.boundaryTexture=PIXI.Texture.fromBuffer(this.field.data,this.field.width,this.field.height);
  Object.assign(this.boundaryTexture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.OFF});
  this.flashes=new CloudFlashes(this.region.document.polygonTree);
  this.compute=new foundry.canvas.placeables.regions.RegionMesh(this.region,ThundercloudShader);this.compute.tint=0xffffff;
  this.qualityKey=null;this.sinceRender=0;
  return new foundry.canvas.placeables.regions.RegionMesh(this.region,ThundercloudDisplayShader);
 }
 flashUniforms(){const b=this.region.document.polygonTree.bounds;return this.flashes.uniforms({x:b.x+b.width*.5,y:b.y+b.height*.5},canvas.grid.size,this.config.scale,this.config.depth);}
 applyConfig(){
  super.applyConfig();this.surfaceRoot.setOrder(true);this.container.tint=0xffffff;const d=this.config,b=this.field.bounds,region=this.region.document.polygonTree.bounds;
  const quality=CLOUD_QUALITY[d.quality];this.flashes.configure({...d,flashDuration:Math.max(d.flashDuration,2/quality.fps)});this.container.visible=d.opacity>0&&d.density>0;
  if(this.qualityKey!==d.quality){
   this.qualityKey=d.quality;this.cloudTexture?.destroy(true);
   const factor=Math.min(1,quality.size/Math.max(region.width,region.height)),width=Math.max(2,Math.ceil(region.width*factor)),height=Math.max(2,Math.ceil(region.height*factor));
   this.cloudTexture=PIXI.RenderTexture.create({width,height,scaleMode:PIXI.SCALE_MODES.LINEAR});
   this.compute.scale.set(width/Math.max(1,region.width),height/Math.max(1,region.height));this.compute.position.set(-region.x*this.compute.scale.x,-region.y*this.compute.scale.y);
  }
  Object.assign(this.container.shader.uniforms,{uCloudMap:this.cloudTexture,uRegionBounds:[region.x,region.y,Math.max(1,region.width),Math.max(1,region.height)]});
  Object.assign(this.compute.shader.uniforms,{uBoundary:this.boundaryTexture,uBounds:[b.x,b.y,b.width,b.height],
   uCenter:[region.x+region.width*.5,region.y+region.height*.5],uGridSize:canvas.grid.size,uDistanceRange:this.field.range,uFeather:Math.max(d.feather,this.field.cell*2/canvas.grid.size),
   uScale:d.scale,uDepth:d.depth/d.scale,uDensity:d.density,uRoughness:d.roughness,uTime:this.time,uCloudColor:rgb(d.cloudColor),uShadowColor:rgb(d.shadowColor),uFlashColor:rgb(d.flashColor),
   uFlashIntensity:d.flashIntensity,uFlashRadius:d.flashRadius/d.scale,uSteps:quality.steps,uShadowSteps:quality.shadows,uFlashes:this.flashUniforms()});
  this.renderCloud();
  const moving=this.container.visible&&(d.cloudSpeed>0||(d.flashRate>0&&d.flashCount>0&&d.flashIntensity>0)||this.flashes.events.length>0);
  if(moving&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
  else if(!moving&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
 }
 animate(deltaMS){
  const seconds=Math.min(deltaMS,100)/1000;this.time+=seconds*this.config.cloudSpeed;this.flashes.animate(seconds);
  Object.assign(this.compute.shader.uniforms,{uTime:this.time,uFlashes:this.flashUniforms()});
  this.sinceRender+=seconds;if(this.sinceRender>=1/CLOUD_QUALITY[this.config.quality].fps)this.renderCloud();
 }
 renderCloud(){canvas.app.renderer.render(this.compute,{renderTexture:this.cloudTexture,clear:true});this.sinceRender=0;}
 destroy(){this.compute?.destroy();this.compute=null;this.cloudTexture?.destroy(true);this.cloudTexture=null;super.destroy();this.boundaryTexture?.destroy(true);this.boundaryTexture=null;this.field=null;this.flashes=null;}
}
