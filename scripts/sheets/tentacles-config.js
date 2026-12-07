import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
import { TENTACLE_QUALITY } from "../visuals/tentacles/domain.js";
export class TentaclesConfig extends BaseVisualConfig {
 static DEFAULT_OPTIONS={position:{height:740},window:{resizable:true,contentClasses:['flexcol']}};
 static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath('visuals/tentacles'),classes:['scrollable','flex1']}};
 static get visualTemplate(){return templatePath('visuals/tentacles');}
 async _prepareContext(options){
  const c=await super._prepareContext(options);c.showCommonColor=false;c.showSurfaceControls=false;
  const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:c.visual[id],min,max,step,label:`VISUAL_REGIONS.Tentacles.${id}`,hint:`VISUAL_REGIONS.Tentacles.Help.${id}`}));
  c.colors=['color','color2','color3','color4'].map(id=>({name:`system.${id}`,value:c.visual[id],label:`VISUAL_REGIONS.Tentacles.${id}`,hint:`VISUAL_REGIONS.Tentacles.Help.${id}`}));
  c.appearance=rows([['opacity',0,1,.05],['relief',0,4,.1],['gloss',0,1,.05],['shadow',0,.6,.05],['feather',0,2,.05],['threshold',.005,.2,.005]]);
  c.simulation=rows([['density',0,256,1],['groups',1,4,1],['thickness',.02,1.5,.01],['speed',.05,2,.05],['sensorDistance',.05,2,.05],['turn',1,120,1],['attraction',0,3,.1],['variation',0,1,.05],['spin',-180,180,1],['persistence',.9,.999,.001],['diffusion',0,1,.01],['seed',0,65535,1],['warmup',30,600,1]]);
  c.animations=['static','dynamic'].map(value=>({value,label:`VISUAL_REGIONS.Tentacles.Animations.${value}`,selected:c.visual.animation===value}));c.qualities=Object.keys(TENTACLE_QUALITY).map(value=>({value,label:`VISUAL_REGIONS.Tentacles.Qualities.${value}`,selected:c.visual.quality===value}));return c;
 }
}
