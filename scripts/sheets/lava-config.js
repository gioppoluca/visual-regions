import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
import { isDeveloperMode } from "../settings.js";
export class LavaConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS = {position:{height:700},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS = {...super.PARTS,form:{...super.PARTS.form,classes:["scrollable","flex1"]}};
  static get visualTemplate() { return templatePath("visuals/lava"); }
  async _prepareContext(options) {
    const context=await super._prepareContext(options);
    context.showLavaDebug=isDeveloperMode()&&game.user.isGM;
    context.showCommonColor=false;
    context.opacityHint="VISUAL_REGIONS.Lava.Help.opacity";
    context.surfaceHint="VISUAL_REGIONS.Lava.Help.surfaceAboveTokens";
    context.particlesHint="VISUAL_REGIONS.Lava.Help.particlesAboveTokens";
    context.inlets=["auto","left","right","top","bottom","custom"].map(value=>({
      value,label:`VISUAL_REGIONS.Lava.Inlets.${value}`,selected:context.visual.inlet===value
    }));
    const rows=(items)=>items.map(([id,min,max,step])=>({
      name:`system.${id}`,value:context.visual[id],label:`VISUAL_REGIONS.Lava.${id}`,hint:`VISUAL_REGIONS.Lava.Help.${id}`,min,max,step
    }));
    context.flowControls=rows([["flowSpeed",0,2,0.01],["bankSlowdown",0,1,0.05]]);
    context.materialControls=rows([["crustScale",0.1,5,0.05],["crustCoverage",0,1,0.05],
      ["gapVariation",0,1,0.05],["turbulence",0,2,0.05],["bankWidth",0,2,0.05]]);
    context.liquidControls=rows([["liquidScale",0.1,5,0.05],["liquidContrast",0,3,0.1],
      ["boilSpeed",0,2,0.05],["emission",0,2,0.05]]);
    return context;
  }
}
