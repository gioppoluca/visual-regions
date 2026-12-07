import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
import { isDeveloperMode } from "../settings.js";
import { pickFlowOrigin } from "./flow-origin-picker.js";
import { isFlowOriginInside } from "../core/flow-origin.js";
import { FLOW_QUALITY } from "../core/flow-geometry.js";
export class LavaConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS = {position:{height:700},window:{resizable:true,contentClasses:["flexcol"]},actions:{pickLavaOrigin:function(){return this.pickOrigin();}}};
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
    context.qualities=Object.keys(FLOW_QUALITY).map(value=>({value,
      label:`VISUAL_REGIONS.Lava.Qualities.${value}`,selected:context.visual.mappingQuality===value}));
    const rows=(items)=>items.map(([id,min,max,step])=>({
      name:`system.${id}`,value:context.visual[id],label:`VISUAL_REGIONS.Lava.${id}`,hint:`VISUAL_REGIONS.Lava.Help.${id}`,min,max,step
    }));
    context.flowControls=rows([["flowSpeed",0,2,0.01],["flowDistance",0.1,2,0.05],["channelInfluence",0,1,0.05],["bankSlowdown",0,1,0.05]]);
    context.materialControls=rows([["crustMinSize",0.15,3,0.05],["crustMaxSize",0.15,3,0.05],["crustDensity",0,5,0.1],["crustGap",0,0.5,0.01],["turbulence",0,2,0.05],["bankWidth",0,2,0.05]]);
    context.reliefControls=rows([["bumpStrength",0,2,0.05],["bevelStrength",0,2,0.05],["lightAngle",0,360,5]]);
    context.liquidControls=rows([["liquidScale",0.1,5,0.05],["liquidContrast",0,3,0.1],
      ["boilSpeed",0,2,0.05],["emission",0,2,0.05]]);
    return context;
  }
  async pickOrigin(){
    if(!this.isEditable)return;
    if(!canvas.ready||this.document.parent.parent?.id!==canvas.scene.id){ui.notifications.warn(game.i18n.localize("VISUAL_REGIONS.Lava.PickOriginScene"));return;}
    this._originPicker?.abort();this._originPicker=new AbortController();this._closingOrigin=false;
    const signal=this._originPicker.signal;
    await this.minimize();
    try{
      ui.notifications.info(game.i18n.localize("VISUAL_REGIONS.Lava.PickOriginHint"));
      const point=await pickFlowOrigin(this.document.parent.polygonTree,signal,"VISUAL_REGIONS.Lava.InvalidOrigin");
      if(!point||signal.aborted)return;
      for(const [name,value]of [["inlet","custom"],["inletX",point.x],["inletY",point.y]])this.form.elements.namedItem("system."+name).value=value;
    }finally{
      if(this._originPicker?.signal===signal){
        this._originPicker=null;
        if(!this._closingOrigin&&this.rendered&&this.minimized)await this.maximize();
      }
    }
  }
  _processFormData(event,form,formData){
    const data=super._processFormData(event,form,formData),d={...this.document.system.toObject(),...data.system};
    if(d.inlet==="custom"&&!isFlowOriginInside(this.document.parent.polygonTree,{x:Number(d.inletX),y:Number(d.inletY)}))
      throw new Error(game.i18n.localize("VISUAL_REGIONS.Lava.InvalidOrigin"));
    return data;
  }
  close(options){this._closingOrigin=true;this._originPicker?.abort();return super.close(options);}
}
