import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
export class FrostConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:730},window:{resizable:true,contentClasses:["flexcol"]}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/frost"),classes:["scrollable","flex1"]}};
  static get visualTemplate(){return templatePath("visuals/frost");}
  async _prepareContext(options){
    const c=await super._prepareContext(options),d=c.visual;c.showCommonColor=false;c.showSurfaceControls=false;
    const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:d[id],min,max,step,
      label:`VISUAL_REGIONS.Frost.${id}`,hint:`VISUAL_REGIONS.Frost.Help.${id}`}));
    c.coverageControls=rows([["amount",0,1,0.05],["crystalSize",0.25,3,0.05],["fineDetail",0,1,0.05],["feather",0.1,5,0.05],["seed",1,2147483647,1]]);
    c.materialControls=rows([["filmOpacity",0,1,0.05],["opacity",0,1,0.05],["relief",0,2,0.05],["lightAngle",0,360,5],["emission",0,4,0.05]]);
    c.animationControls=rows([["sparkleStrength",0,2,0.05],["sparkleSpeed",0,0.5,0.01],["growthDuration",0.25,30,0.25]]);
    c.colors=["filmColor","frostColor","edgeColor"].map(id=>({name:`system.${id}`,value:d[id],label:`VISUAL_REGIONS.Frost.${id}`}));
    c.toggles=["sparklesEnabled","growthEnabled"].map(id=>({name:`system.${id}`,value:d[id],label:`VISUAL_REGIONS.Frost.${id}`,hint:`VISUAL_REGIONS.Frost.Help.${id}`}));return c;
  }
}
