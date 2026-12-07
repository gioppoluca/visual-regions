import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class MossConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:720},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/moss"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/moss");}
  async _prepareContext(options){
    const c=await super._prepareContext(options),d=c.visual;c.showCommonColor=false;
    const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:d[id],min,max,step,
      label:`VISUAL_REGIONS.Moss.${id}`,hint:`VISUAL_REGIONS.Moss.Help.${id}`}));
    c.layoutControls=rows([["density",0,8,0.1],["continuity",0,1,0.05],["minSize",20,600,1],["maxSize",20,600,1],["seed",1,2147483647,1]]);
    c.appearanceControls=rows([["opacity",0,1,0.05],["colorizeStrength",0,1,0.05],["relief",0,2,0.05],["lightAngle",0,360,5]]);
    c.palette=[1,2,3].map(i=>({name:`system.color${i}`,value:d[`color${i}`],label:`VISUAL_REGIONS.Moss.color${i}`}));
    c.colorModes=["original","palette"].map(value=>({value,label:`VISUAL_REGIONS.Moss.Modes.${value}`,selected:value===d.colorMode}));return c;
  }
}
