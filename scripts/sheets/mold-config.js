import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class MoldConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:700},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/mold"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/mold");}
  async _prepareContext(options){
    const c=await super._prepareContext(options);c.showCommonColor=false;c.showSurfaceControls=false;
    c.controls=[["opacity", 0, 1, 0.05], ["coverage", 0, 1, 0.05], ["colonySize", 0.25, 5, 0.05], ["detail", 0, 1, 0.05], ["relief", 0, 2, 0.05], ["feather", 0, 5, 0.05], ["seed", 1, 2147483647, 1]].map(([id,min,max,step])=>({name:`system.${id}`,value:c.visual[id],min,max,step,
      label:`VISUAL_REGIONS.Mold.${id}`,hint:`VISUAL_REGIONS.Mold.Help.${id}`}));
    c.colors=["centerColor", "marginColor", "filamentColor"].map(id=>({name:`system.${id}`,value:c.visual[id],
      label:`VISUAL_REGIONS.Mold.${id}`,hint:`VISUAL_REGIONS.Mold.Help.${id}`}));return c;
  }
}
