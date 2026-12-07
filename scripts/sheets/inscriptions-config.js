import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
import { runeFonts } from "../visuals/runes/fonts.js";
export class InscriptionsConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:760},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/inscriptions"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/inscriptions");}
  async _prepareContext(options){
    const c=await super._prepareContext(options),d=c.visual;
    c.fonts=runeFonts.entries().map(f=>({value:f.id,label:f.label,selected:d.font===f.id}));
    c.modes=["random","text"].map(value=>({value,label:`VISUAL_REGIONS.Inscriptions.Modes.${value}`,selected:d.mode===value}));
    const rows=(items,prefix="Inscriptions")=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:d[id],min,max,step,
      label:`VISUAL_REGIONS.${prefix}.${id}`,hint:`VISUAL_REGIONS.${prefix}.Help.${id}`}));
    c.layoutControls=rows([["runeSize",8,200,1],["spacing",0,100,1],["lineSpacing",0,200,1],["padding",0,500,1],["rotation",0,360,5]]);
    c.scatterControls=rows([["density",0,10,0.1],["seed",1,2147483647,1]]);
    c.etchControls=rows([["etchDepth",0,3,0.05],["bevelWidth",0.2,8,0.1],["lightAngle",0,360,5]],"Runes");
    c.glowControls=rows([["glow",0,2,0.05],["glowWidth",0,1,0.05]],"Runes");return c;
  }
}
