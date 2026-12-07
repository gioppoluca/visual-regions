import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class FireConfig extends BaseVisualConfig {
 static DEFAULT_OPTIONS={position:{height:720},window:{resizable:true,contentClasses:["flexcol"]}};
 static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/fire"),classes:["scrollable","flex1"]}};
 static get visualTemplate(){return templatePath("visuals/fire");}
 async _prepareContext(options){
  const c=await super._prepareContext(options);c.showCommonColor=false;c.showSurfaceControls=false;
  const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:c.visual[id],min,max,step,label:`VISUAL_REGIONS.Fire.${id}`,hint:`VISUAL_REGIONS.Fire.Help.${id}`}));
  c.colors=["lowColor","bodyColor","coreColor"].map(id=>({name:`system.${id}`,value:c.visual[id],label:`VISUAL_REGIONS.Fire.${id}`,hint:`VISUAL_REGIONS.Fire.Help.${id}`}));
  c.generalControls=rows([["opacity",0,1,.05],["intensity",0,2,.05],["speed",0,3,.05],["seed",1,2147483647,1]]);
  c.groundControls=rows([["groundOpacity",0,1,.05],["coverage",0,1,.05],["scale",.25,6,.05]]);
  c.flameControls=rows([["flameDensity",0,6,.1],["minSize",.2,3,.05],["maxSize",.2,3,.05],["flameOpacity",0,1,.05],["upperFraction",0,1,.05]]);
  c.borderControls=rows([["feather",0,5,.05],["overflow",0,.75,.05],["embersDensity",0,4,.1]]);
  c.smokeControls=rows([["smokeDensity",0,6,.1],["smokeLowerOpacity",0,1,.05],["smokeUpperOpacity",0,1,.05],["smokeScale",.5,8,.1],["smokeSpeed",0,3,.05]]);return c;
 }
}
