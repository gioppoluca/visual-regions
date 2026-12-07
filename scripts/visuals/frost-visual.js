import { BaseVisual } from "../core/base-visual.js";
import { buildRegionDistanceField } from "../core/region-distance-field.js";
import { FrostShader } from "./frost/frost-shader.js";
const rgb=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255);
export class FrostVisual extends BaseVisual {
  static get shaderClass(){return FrostShader;}
  createDisplayObject(){
    this.time=0;this.progress=1;this.wasGrowthEnabled=false;
    this.field=buildRegionDistanceField(this.region.document.polygonTree,canvas.grid.size);
    this.boundaryTexture=PIXI.Texture.fromBuffer(this.field.data,this.field.width,this.field.height);
    Object.assign(this.boundaryTexture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.OFF});
    return new foundry.canvas.placeables.regions.RegionMesh(this.region,this.constructor.shaderClass);
  }
  amount(){const p=this.progress;return this.config.amount*(this.config.growthEnabled?p*p*(3-2*p):1);}
  applyConfig(){
    super.applyConfig();this.surfaceRoot.setOrder(false);this.container.tint=0xffffff;
    const d=this.config,b=this.field.bounds,angle=d.lightAngle*Math.PI/180,length=Math.hypot(1,1.2);
    if(d.growthEnabled&&!this.wasGrowthEnabled)this.progress=0;
    else if(!d.growthEnabled)this.progress=1;
    this.wasGrowthEnabled=d.growthEnabled;
    this.container.visible=d.amount>0&&d.opacity>0;
    Object.assign(this.container.shader.uniforms,{uBoundary:this.boundaryTexture,uBounds:[b.x,b.y,b.width,b.height],
      uGridSize:canvas.grid.size,uDistanceRange:this.field.range,uFeather:Math.max(d.feather,this.field.cell*2/canvas.grid.size),
      uMinFeather:this.field.cell*2/canvas.grid.size,
      uCrystalSize:d.crystalSize,uAmount:this.amount(),uDetail:d.fineDetail,uFilmOpacity:d.filmOpacity,
      uFilmColor:rgb(d.filmColor),uFrostColor:rgb(d.frostColor),uEdgeColor:rgb(d.edgeColor),uRelief:d.relief,
      uLight:[Math.cos(angle)/length,Math.sin(angle)/length,1.2/length],uEmission:d.emission,
      uSparkles:d.sparklesEnabled?d.sparkleStrength:0,uTime:this.time,uSeed:d.seed});
    this.updateTicker();
  }
  updateTicker(){
    const d=this.config,moving=d.amount>0&&d.opacity>0&&((d.growthEnabled&&this.progress<1)||(d.sparklesEnabled&&d.sparkleStrength>0&&d.sparkleSpeed>0));
    if(moving&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
    else if(!moving&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
  }
  animate(deltaMS){
    const d=this.config,seconds=Math.min(deltaMS,100)/1000;
    if(d.growthEnabled)this.progress=Math.min(1,this.progress+seconds/d.growthDuration);
    if(d.sparklesEnabled&&d.sparkleStrength>0)this.time=(this.time+seconds*d.sparkleSpeed*Math.PI*2)%(Math.PI*2);
    Object.assign(this.container.shader.uniforms,{uAmount:this.amount(),uTime:this.time});this.updateTicker();
  }
  destroy(){super.destroy();this.boundaryTexture?.destroy(true);this.boundaryTexture=null;this.field=null;}
}
