import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
import { isDeveloperMode } from "../settings.js";
import { RIVER_DRIFT_GROUPS } from "../visuals/river/drift-groups.js";
import { FLOW_QUALITY } from "../core/flow-geometry.js";
import { pickFlowOrigin } from "./flow-origin-picker.js";
import { isFlowOriginInside } from "../core/flow-origin.js";
export class RiverConfig extends BaseVisualConfig {
  static DEFAULT_OPTIONS={position:{height:700},window:{resizable:true,contentClasses:["flexcol"]},
    actions:{pickRiverOrigin:function(){return this.pickOrigin();},riverRecommendedDefaults:function(){return this.applyRecommendedDefaults();}}};
  static PARTS={...super.PARTS,form:{...super.PARTS.form,classes:["scrollable","flex1"]}};
  static get visualTemplate() { return templatePath("visuals/river"); }
  async _prepareContext(options) {
    const context=await super._prepareContext(options);
    context.showCommonColor=false;context.showRiverDebug=isDeveloperMode()&&game.user.isGM;
    for(const [key,field]of [['opacityHint','opacity'],['surfaceHint','surfaceAboveTokens'],['particlesHint','particlesAboveTokens']]) {
      context[key]=`VISUAL_REGIONS.River.Help.${field}`;
    }
    context.inlets=["auto","left","right","top","bottom","custom"].map(value=>({value,
      label:`VISUAL_REGIONS.River.Inlets.${value}`,selected:context.visual.inlet===value}));
    context.qualities=Object.keys(FLOW_QUALITY).map(value=>({value,
      label:`VISUAL_REGIONS.River.Qualities.${value}`,selected:context.visual.mappingQuality===value}));
    const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:context.visual[id],
      label:`VISUAL_REGIONS.River.${id}`,hint:`VISUAL_REGIONS.River.Help.${id}`,min,max,step}));
    context.flowControls=rows([["flowSpeed",0,3,0.05],["channelInfluence",0,1,0.05],["flowDistance",0.1,2,0.05],["bankSlowdown",0,0.95,0.05]]);
    context.waterControls=rows([["rippleScale",0.1,5,0.05],["rippleStrength",0,2,0.05],
      ["currentStrength",0,1,0.05],["bankWidth",0,2,0.05]]);
    context.bedControls=rows([["clarity",0,1,0.05],["distortion",0,2,0.05],["bedTextureScale",0.25,30,0.25]]);
    context.obstacleControls=rows([["obstacleWidth",0.05,1,0.05],["obstacleStrength",0,1,0.05]]);
    context.driftGroups=RIVER_DRIFT_GROUPS.map(g=>({label:`VISUAL_REGIONS.River.Groups.${g.id}`,
      enabledName:`system.${g.enabled}`,enabled:context.visual[g.enabled],hint:`VISUAL_REGIONS.River.Help.${g.enabled}`,
      textureName:`system.${g.id}Texture`,texture:context.visual[g.id+"Texture"],
      rowsName:`system.${g.id}Rows`,rows:context.visual[g.id+"Rows"],
      controls:rows([[g.id+"Density",0,10,0.1],[g.id+"MinSize",2,128,1],[g.id+"MaxSize",2,128,1]])}));
    return context;
  }
  async pickOrigin(){
    if(!this.isEditable)return;
    if(!canvas.ready||this.document.parent.parent?.id!==canvas.scene.id){ui.notifications.warn(game.i18n.localize("VISUAL_REGIONS.River.PickOriginScene"));return;}
    this._originPicker?.abort();this._originPicker=new AbortController();this._closingOrigin=false;
    const signal=this._originPicker.signal;
    await this.minimize();
    try{
      ui.notifications.info(game.i18n.localize("VISUAL_REGIONS.River.PickOriginHint"));
      const point=await pickFlowOrigin(this.document.parent.polygonTree,signal);
      if(!point||signal.aborted)return;
      for(const [name,value]of [["inlet","custom"],["inletX",point.x],["inletY",point.y]])this.form.elements.namedItem("system."+name).value=value;
    }finally{
      if(this._originPicker?.signal===signal){
        this._originPicker=null;
        if(!this._closingOrigin&&this.rendered&&this.minimized)await this.maximize();
      }
    }
  }
  applyRecommendedDefaults(){
    if(!this.isEditable)return;
    this.form.elements.namedItem("system.rippleScale").value=2;
    this.form.elements.namedItem("system.rippleStrength").value=0.35;
    this.form.elements.namedItem("system.bedTextureEnabled").checked=false;
  }
  _processFormData(event,form,formData){
    const data=super._processFormData(event,form,formData),d={...this.document.system.toObject(),...data.system};
    if(d.inlet==="custom"&&!isFlowOriginInside(this.document.parent.polygonTree,{x:Number(d.inletX),y:Number(d.inletY)}))
      throw new Error(game.i18n.localize("VISUAL_REGIONS.River.InvalidOrigin"));
    return data;
  }
  close(options){this._closingOrigin=true;this._originPicker?.abort();return super.close(options);}
}
