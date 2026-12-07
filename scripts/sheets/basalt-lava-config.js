import { LavaCracksConfig } from "./lava-cracks-config.js";
import { templatePath } from "../common.js";
export class BasaltLavaConfig extends LavaCracksConfig {
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/basalt-lava")}};
  static get visualTemplate(){return templatePath("visuals/basalt-lava");}
  async _prepareContext(options){
    const c=await super._prepareContext(options);
    c.colors.push({name:"system.crustColor",value:c.visual.crustColor,label:"VISUAL_REGIONS.BasaltLava.CrustColor"});
    c.depthControls.push({name:"system.relief",value:c.visual.relief,min:0,max:2,step:0.05,
      label:"VISUAL_REGIONS.BasaltLava.Relief",hint:"VISUAL_REGIONS.BasaltLava.ReliefHint"});
    return c;
  }
}
