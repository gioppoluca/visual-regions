import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class ChaosConfig extends BaseVisualConfig {
 static DEFAULT_OPTIONS={position:{height:720},window:{resizable:true,contentClasses:["flexcol"]}};
 static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/chaos"),classes:["scrollable","flex1"]}};
 static get visualTemplate(){return templatePath("visuals/chaos");}
 async _prepareContext(options){
  const c=await super._prepareContext(options);c.showCommonColor=false;c.showSurfaceControls=false;
  const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:c.visual[id],min,max,step,label:`VISUAL_REGIONS.Chaos.${id}`,hint:`VISUAL_REGIONS.Chaos.Help.${id}`}));
  c.appearanceControls=rows([["opacity",0,1,.05],["backgroundOpacity",0,1,.05],["intensity",0,3,.05],["hue",0,360,5],["saturation",0,2,.05],["feather",0,5,.05]]);
  c.patternControls=rows([["speed",0,3,.05],["scale",.25,4,.05],["rotation",0,360,5],["timeOffset",0,1000,.1],["distortion",0,2,.05],["detail",.25,3,.05],["iterations",8,18,1]]);return c;
 }
}
