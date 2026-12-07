import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class BlackTentaclesConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:700},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/black-tentacles"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/black-tentacles");}
  async _prepareContext(options){
    const c=await super._prepareContext(options),d=c.visual;
    const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:d[id],min,max,step,
      label:`VISUAL_REGIONS.BlackTentacles.${id}`,hint:`VISUAL_REGIONS.BlackTentacles.Help.${id}`}));
    c.layoutControls=rows([["density",0,3,0.05],["edgeInset",0,400,1],["minSize",30,400,1],["maxSize",30,400,1],["seed",1,2147483647,1]]);
    c.motionControls=rows([["speed",0,1,0.01]]);
    c.smokeControls=rows([["smokeOpacity",0,1,0.05],["smokeSize",30,200,1]]);
    return c;
  }
}
