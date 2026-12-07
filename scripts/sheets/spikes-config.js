import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class SpikesConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:700},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/spikes"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/spikes");}
  async _prepareContext(options) {
    const context=await super._prepareContext(options),d=context.visual;context.showCommonColor=false;
    const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:d[id],min,max,step,
      label:`VISUAL_REGIONS.Spikes.${id}`,hint:`VISUAL_REGIONS.Spikes.Help.${id}`}));
    context.layoutControls=rows([["spacing",0.2,5,0.05],["size",10,300,1],["seed",1,2147483647,1]]);
    context.motionControls=rows([["riseTime",0.1,10,0.1],["holdTime",0,30,0.1],["fallTime",0.1,10,0.1],["restTime",0,30,0.1]]);
    return context;
  }
}
