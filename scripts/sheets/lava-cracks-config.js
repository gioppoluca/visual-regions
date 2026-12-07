import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class LavaCracksConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:720},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/lava-cracks"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/lava-cracks");}
  async _prepareContext(options){
    const c=await super._prepareContext(options),d=c.visual;c.showCommonColor=false;c.showSurfaceControls=false;
    const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:d[id],min,max,step,
      label:`VISUAL_REGIONS.LavaCracks.${id}`,hint:`VISUAL_REGIONS.LavaCracks.Help.${id}`}));
    c.fractureControls=rows([["cellSize",0.3,6,0.05],["crackWidth",0.015,0.6,0.005],["irregularity",0,1.5,0.05],["seed",1,2147483647,1]]);
    c.depthControls=rows([["depth",0,1,0.05],["lightAngle",0,360,5]]);
    c.lavaControls=rows([["speed",0,0.5,0.01],["turbulence",0,2,0.05],["glow",0,2,0.05],["opacity",0,1,0.05]]);
    c.colors=["coldColor","hotColor"].map(id=>({name:`system.${id}`,value:d[id],label:`VISUAL_REGIONS.LavaCracks.${id}`}));return c;
  }
}
