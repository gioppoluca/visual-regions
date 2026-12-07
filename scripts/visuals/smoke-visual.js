import { BaseVisual } from "../core/base-visual.js";
import { buildRegionDistanceField } from "../core/region-distance-field.js";
import { SmokeLayer } from "./smoke/layer.js";
export class SmokeVisual extends BaseVisual {
  get particlesAboveTokens(){return true;}
  createDisplayObject(){
    this.time=0;this.travel={x:0,y:0};this.field=buildRegionDistanceField(this.region.document.polygonTree,canvas.grid.size);
    this.boundaryTexture=PIXI.Texture.fromBuffer(this.field.data,this.field.width,this.field.height);
    Object.assign(this.boundaryTexture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.OFF});
    this.lower=new SmokeLayer(this.region,0,this.field,this.boundaryTexture);return this.lower.root;
  }
  createParticleDisplayObject(){this.upper=new SmokeLayer(this.region,1,this.field,this.boundaryTexture);return this.upper.root;}
  applyConfig(){
    super.applyConfig();this.surfaceRoot.setOrder(false);
    this.lower.configure(this.config,this.time,this.travel);this.upper.configure(this.config,this.time,this.travel);
    const d=this.config,moving=d.density>0&&(d.lowerOpacity>0||d.upperOpacity>0)&&(d.veilEnabled||d.banksEnabled)&&(d.speed>0||d.evolution>0);
    if(moving&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
    else if(!moving&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
  }
  animate(deltaMS){
    const d=this.config,seconds=Math.min(deltaMS,100)/1000,angle=d.direction*Math.PI/180;
    this.travel.x+=Math.cos(angle)*seconds*d.speed;this.travel.y+=Math.sin(angle)*seconds*d.speed;
    this.time=(this.time+seconds*d.evolution*Math.PI*2)%(Math.PI*200);
    this.lower.animate(seconds,this.time,this.travel);this.upper.animate(seconds,this.time,this.travel);
  }
  destroy(){
    this.lower?.destroy();this.upper?.destroy();super.destroy();this.lower=this.upper=null;
    this.boundaryTexture?.destroy(true);this.boundaryTexture=null;this.field=null;
  }
}
