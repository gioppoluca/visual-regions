import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
import { CLOUD_QUALITY } from "../visuals/thundercloud/quality.js";
export class ThundercloudConfig extends BaseVisualConfig {
 static DEFAULT_OPTIONS={position:{height:720},window:{resizable:true,contentClasses:["flexcol"]}};
 static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/thundercloud"),classes:["scrollable","flex1"]}};
 static get visualTemplate(){return templatePath("visuals/thundercloud");}
 async _prepareContext(options){
  const c=await super._prepareContext(options);c.showCommonColor=false;c.showSurfaceControls=false;
  const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:c.visual[id],min,max,step,label:`VISUAL_REGIONS.Thundercloud.${id}`,hint:`VISUAL_REGIONS.Thundercloud.Help.${id}`}));
  c.colors=["cloudColor","shadowColor","flashColor"].map(id=>({name:`system.${id}`,value:c.visual[id],label:`VISUAL_REGIONS.Thundercloud.${id}`,hint:`VISUAL_REGIONS.Thundercloud.Help.${id}`}));
  c.cloudControls=rows([["opacity",0,1,.05],["density",0,3,.05],["scale",.5,8,.1],["depth",.5,8,.1],["roughness",0,3,.05],["cloudSpeed",0,2,.05],["feather",0,5,.05]]);
  c.flashControls=rows([["flashRate",0,10,.1],["flashCount",0,8,1],["flashDuration",.2,2,.05],["flashIntensity",0,10,.1],["flashRadius",.25,5,.1]]);
  c.qualities=Object.keys(CLOUD_QUALITY).map(value=>({value,label:`VISUAL_REGIONS.Thundercloud.Qualities.${value}`,selected:c.visual.quality===value}));return c;
 }
}
