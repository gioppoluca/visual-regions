import { BaseVisual } from "../core/base-visual.js";
import { WebGroup } from "./web/web-group.js";
export class WebVisual extends BaseVisual {
  get particlesAboveTokens(){return true;}
  createDisplayObject(){this.time=0;const root=new PIXI.Container();this.lowerRoot=root.addChild(new PIXI.Container());this.lower=new WebGroup(this.lowerRoot,this.region,0);return root;}
  createParticleDisplayObject(){const root=new PIXI.Container();this.upperRoot=root.addChild(new PIXI.Container());this.upper=new WebGroup(this.upperRoot,this.region,1);return root;}
  applyConfig(){
    super.applyConfig();this.surfaceRoot.setOrder(false);
    this.lower.configure(this.config,this.time);this.upper.configure(this.config,this.time);this.updateTicker();
  }
  updateTicker(){
    const d=this.config,moving=d.density>0&&(d.lowerOpacity>0||d.upperOpacity>0)&&d.swayEnabled&&d.swayStrength>0&&d.swaySpeed>0;
    if(moving&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
    else if(!moving&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
  }
  animate(deltaMS){
    // The two sway frequencies realign after 100 primary cycles.
    this.time=(this.time+Math.min(deltaMS,100)/1000*this.config.swaySpeed*Math.PI*2)%(Math.PI*200);
    this.lower.animate(this.time);this.upper.animate(this.time);
  }
  destroy(){this.lower?.destroy();this.upper?.destroy();super.destroy();this.lower=this.upper=null;}
}
