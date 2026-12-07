import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class HazeConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:700},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/haze"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/haze");}
  async _prepareContext(options){
    const c=await super._prepareContext(options),d=c.visual;c.showCommonColor=false;c.showSurfaceControls=false;
    const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:d[id],min,max,step,
      label:`VISUAL_REGIONS.Haze.${id}`,hint:`VISUAL_REGIONS.Haze.Help.${id}`}));
    c.coverageControls=rows([["density",0,6,0.05],["scale",0.5,12,0.1],["variation",0,1,0.05],["edgeFade",0,5,0.05],["seed",1,2147483647,1]]);
    c.layerControls=rows([["opacity",0,1,0.05],["lowerOpacity",0,1,0.05],["upperOpacity",0,1,0.05]]);
    c.motionControls=rows([["direction",0,360,5],["speed",0,2,0.01],["evolution",0,0.5,0.005]]);return c;
  }
}
