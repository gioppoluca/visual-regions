import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class SmokeConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:720},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/smoke"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/smoke");}
  async _prepareContext(options){
    const c=await super._prepareContext(options),d=c.visual;c.showCommonColor=false;c.showSurfaceControls=false;
    const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:d[id],min,max,step,
      label:`VISUAL_REGIONS.Smoke.${id}`,hint:`VISUAL_REGIONS.Smoke.Help.${id}`}));
    c.coverageControls=rows([["density",0,8,0.1],["minSize",40,800,1],["maxSize",40,800,1],["edgeFade",0,5,0.05],["seed",1,2147483647,1]]);
    c.layerControls=rows([["opacity",0,1,0.05],["lowerOpacity",0,1,0.05],["upperOpacity",0,1,0.05]]);
    c.motionControls=rows([["direction",0,360,5],["speed",0,2,0.01],["turbulence",0,2,0.05],["evolution",0,0.5,0.01]]);
    c.components=["veilEnabled","banksEnabled"].map(id=>({name:`system.${id}`,value:d[id],label:`VISUAL_REGIONS.Smoke.${id}`,hint:`VISUAL_REGIONS.Smoke.Help.${id}`}));
    c.colors=["shadowColor","lightColor"].map(id=>({name:`system.${id}`,value:d[id],label:`VISUAL_REGIONS.Smoke.${id}`}));return c;
  }
}
