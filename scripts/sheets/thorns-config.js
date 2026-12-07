import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class ThornsConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:700},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/thorns"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/thorns");}
  async _prepareContext(options) {
    const context=await super._prepareContext(options),d=context.visual;
    const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:d[id],min,max,step,
      label:`VISUAL_REGIONS.Thorns.${id}`,hint:`VISUAL_REGIONS.Thorns.Help.${id}`}));
    context.scatterControls=rows([["density",0,6,0.1],["minSize",20,600,1],["maxSize",20,600,1],["seed",1,2147483647,1]]);
    context.reliefControls=rows([["relief",0,2,0.05],["lightAngle",0,360,5]]);
    context.palette=["color","color2","color3"].map((id,index)=>({name:`system.${id}`,value:d[id],label:`VISUAL_REGIONS.Thorns.Colors.${index+1}`}));
    context.windControls=rows([["windStrength",0,1,0.05],["windSpeed",0,0.3,0.01]]);
    context.shadowControls=rows([["shadowOpacity",0,1,0.05],["shadowDistance",0,100,1]]);
    return context;
  }
}
