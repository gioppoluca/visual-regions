import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
import { runeFonts } from "../visuals/runes/fonts.js";
export class RunesConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:700},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/runes"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/runes");}
  async _prepareContext(options) {
    const context=await super._prepareContext(options),d=context.visual;
    context.fonts=runeFonts.entries().map(f=>({value:f.id,label:f.label,selected:d.font===f.id}));
    const choices=(id,values)=>values.map(value=>({value,label:`VISUAL_REGIONS.Runes.${id}.${value}`,selected:d[id]===value}));
    context.corners=choices("corners",["round","sharp"]);context.animations=choices("animation",["steady","pulse","chase"]);
    const controls=items=>items.map(([id,min,max,step])=>({id,name:`system.${id}`,value:d[id],min,max,step,
      label:`VISUAL_REGIONS.Runes.${id}`,hint:`VISUAL_REGIONS.Runes.Help.${id}`}));
    context.layoutControls=controls([["inset",0,1000,1],["runeSize",4,200,1],["spacing",0,200,1]]);
    context.lightControls=controls([["glow",0,2,0.05],["glowWidth",0,1,0.05],["animationSpeed",0,3,0.05]]);
    context.etchControls=controls([["etchDepth",0,3,0.05],["bevelWidth",0.2,8,0.1],["lightAngle",0,360,5]]);
    context.lineControls=controls([["lineDistance",1,500,1],["lineWidth",0.2,10,0.2]]);
    context.scrollControls=controls([["scrollSpeed",-300,300,1]]);
    return context;
  }
}
