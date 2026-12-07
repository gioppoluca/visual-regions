import { BaseVisual } from "../core/base-visual.js";
import { LavaCracksShader } from "./lava-cracks/lava-cracks-shader.js";
const rgb=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255);
export class LavaCracksVisual extends BaseVisual {
  static get shaderClass(){return LavaCracksShader;}
  createDisplayObject(){this.time=0;return new foundry.canvas.placeables.regions.RegionMesh(this.region,this.constructor.shaderClass);}
  applyConfig(){
    super.applyConfig();this.surfaceRoot.setOrder(false);this.container.tint=0xffffff;
    const d=this.config,angle=d.lightAngle*Math.PI/180;
    Object.assign(this.container.shader.uniforms,{uGridSize:canvas.grid.size,uCellSize:d.cellSize,
      uCrackWidth:d.crackWidth,uIrregularity:d.irregularity,uSeed:d.seed,uDepth:d.depth,
      uLight:[Math.cos(angle),Math.sin(angle)],uColdColor:rgb(d.coldColor),uHotColor:rgb(d.hotColor),
      uTime:this.time,uTurbulence:d.turbulence,uGlow:d.glow});
    this.updateTicker();
  }
  updateTicker(){
    if(this.config.speed>0&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
    else if(this.config.speed===0&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
  }
  animate(deltaMS){
    // Both orbital frequencies repeat after 100 primary cycles.
    this.time=(this.time+Math.min(deltaMS,100)/1000*this.config.speed*Math.PI*2)%(Math.PI*200);
    this.container.shader.uniforms.uTime=this.time;
  }
}
