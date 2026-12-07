import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class GreaseConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:700},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/grease"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/grease");}
  async _prepareContext(options){
    const c=await super._prepareContext(options);c.showCommonColor=false;c.showSurfaceControls=false;
    c.controls=[["opacity", 0, 1, 0.05], ["coverage", 0, 1, 0.05], ["scale", 0.25, 8, 0.05], ["relief", 0, 2, 0.05], ["gloss", 0, 1, 0.05], ["speed", 0, 0.2, 0.005], ["feather", 0, 5, 0.05], ["seed", 1, 2147483647, 1]].map(([id,min,max,step])=>({name:`system.${id}`,value:c.visual[id],min,max,step,
      label:`VISUAL_REGIONS.Grease.${id}`,hint:`VISUAL_REGIONS.Grease.Help.${id}`}));
    c.colors=["baseColor", "highlightColor"].map(id=>({name:`system.${id}`,value:c.visual[id],
      label:`VISUAL_REGIONS.Grease.${id}`,hint:`VISUAL_REGIONS.Grease.Help.${id}`}));return c;
  }
}
