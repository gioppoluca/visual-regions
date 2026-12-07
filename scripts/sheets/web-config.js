import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class WebConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:720},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/web"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/web");}
  async _prepareContext(options){
    const c=await super._prepareContext(options),d=c.visual;c.showCommonColor=false;c.showSurfaceControls=false;
    const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:d[id],min,max,step,
      label:`VISUAL_REGIONS.Web.${id}`,hint:`VISUAL_REGIONS.Web.Help.${id}`}));
    c.layoutControls=rows([["density",0,6,0.1],["minSize",40,600,1],["maxSize",40,600,1],["seed",1,2147483647,1]]);
    c.layerControls=rows([["opacity",0,1,0.05],["lowerOpacity",0,1,0.05],["upperOpacity",0,1,0.05]]);
    c.motionControls=rows([["swayStrength",0,1,0.05],["swaySpeed",0,0.3,0.01]]);return c;
  }
}
