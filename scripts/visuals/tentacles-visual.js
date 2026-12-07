import { BaseVisual } from "../core/base-visual.js";
import { reportError } from "../common.js";
import { TentacleSimulation } from "./tentacles/simulation.js";
import { TentaclesShader } from "./tentacles/tentacles-shader.js";
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
export class TentaclesVisual extends BaseVisual {
 createDisplayObject(){this.simulation=null;this.layoutKey=null;this.simulationKey=null;this.warmupRemaining=0;this.accumulator=0;return new foundry.canvas.placeables.regions.RegionMesh(this.region,TentaclesShader);}
 applyConfig(){
  super.applyConfig();this.container.tint=0xffffff;const d=this.config;
  const layout=JSON.stringify([d.quality,d.density,d.seed,d.groups,d.warmup]),parameters=JSON.stringify([d.speed,d.thickness,d.sensorDistance,d.turn,d.attraction,d.variation,d.spin,d.persistence,d.diffusion]);
  const rebuild=layout!==this.layoutKey||(d.animation==='static'&&parameters!==this.simulationKey);
  if(rebuild){
   this.simulation?.destroy();this.simulation=null;this.layoutKey=layout;this.warmupRemaining=0;this.accumulator=0;
   if(d.density>0)try{this.simulation=new TentacleSimulation(this.region.document.polygonTree,canvas.grid.size,d);this.warmupRemaining=this.simulation.seed.count?d.warmup:0;}catch(error){reportError(error,'Creating tentacle simulation');}
  }
  this.simulationKey=parameters;this.simulation?.configure(d);this.container.visible=!!this.simulation?.seed.count&&d.opacity>0&&d.density>0;
  if(this.simulation){
   const s=this.simulation,b=s.domain.bounds;
   Object.assign(this.container.shader.uniforms,{uDomain:s.domainTexture,uBounds:[b.x,b.y,b.width,b.height],uTexel:[1/s.domain.width,1/s.domain.height],uCell:s.domain.cell,uGridSize:canvas.grid.size,uColors:new Float32Array([d.color,d.color2,d.color3,d.color4].flatMap(rgb)),uRelief:d.relief,uGloss:d.gloss,uShadow:d.shadow,uFeather:d.feather,uThreshold:d.threshold});this.syncTexture();
  }
  this.updateTicker();
 }
 syncTexture(){if(this.simulation)this.container.shader.uniforms.uTrail=this.simulation.texture;}
 updateTicker(){const moving=this.container.visible&&(this.warmupRemaining>0||this.config.animation==='dynamic');if(moving&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}else if(!moving&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}}
 animate(deltaMS){
  if(!this.simulation||!this.container.visible)return;
  if(this.warmupRemaining){const count=Math.min(4,this.warmupRemaining);for(let i=0;i<count;i++)this.simulation.step();this.warmupRemaining-=count;this.accumulator=0;}
  else if(this.config.animation==='dynamic'){this.accumulator+=Math.min(deltaMS,100)/1000;for(let i=0;i<3&&this.accumulator>=1/30;i++){this.simulation.step();this.accumulator-=1/30;}}
  this.syncTexture();this.updateTicker();
 }
 destroy(){super.destroy();this.simulation?.destroy();this.simulation=null;this.warmupRemaining=0;}
}
