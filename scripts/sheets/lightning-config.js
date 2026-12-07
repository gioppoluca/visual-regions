import { BaseVisualConfig } from "./base-visual-config.js";
import { templatePath } from "../common.js";
import { LightningRouter } from "../visuals/lightning/routing.js";
import { pickLightningAnchors } from "./lightning-anchor-picker.js";
export class LightningConfig extends BaseVisualConfig {
 static DEFAULT_OPTIONS={position:{height:720},window:{resizable:true,contentClasses:["flexcol"]},actions:{
  addLightningAnchors:function(){return this.pickAnchors();},moveLightningAnchor:function(event,target){return this.pickAnchors(Number(target.dataset.index));},
  removeLightningAnchor:function(event,target){if(this.isEditable){const points=this.readAnchors();points.splice(Number(target.dataset.index),1);this.writeAnchors(points);}},
  clearLightningAnchors:function(){if(this.isEditable)this.writeAnchors([]);}
 }};
 static PARTS={...super.PARTS,form:{...super.PARTS.form,template:templatePath("visuals/lightning"),classes:["scrollable","flex1"]}};
 static get visualTemplate(){return templatePath("visuals/lightning");}
 async _prepareContext(options){
  const c=await super._prepareContext(options);c.showCommonColor=false;c.showSurfaceControls=false;
  const rows=items=>items.map(([id,min,max,step])=>({name:`system.${id}`,value:c.visual[id],min,max,step,label:`VISUAL_REGIONS.Lightning.${id}`,hint:`VISUAL_REGIONS.Lightning.Help.${id}`}));
  c.materialControls=rows([["opacity",0,1,.05],["intensity",0,10,.1],["width",.005,.2,.001],["glow",.02,1,.01],["noiseScale",.1,5,.1],["speed",0,5,.1],["flicker",0,1,.05],["octaves",4,10,1]]);
  c.eventControls=rows([["rate",0,10,.1],["count",0,8,1],["duration",.1,5,.05],["deformation",0,2,.05],["angle",-180,180,1],["angleSpread",0,180,1]]);
  c.placements=['border','anchors'].map(value=>({value,label:`VISUAL_REGIONS.Lightning.Placements.${value}`,selected:c.visual.placement===value}));
  c.anchorsJSON=JSON.stringify(c.visual.anchors);c.anchors=c.visual.anchors.map((p,index)=>({...p,index,number:index+1}));return c;
 }
 readAnchors(){return JSON.parse(this.form.elements.namedItem('system.anchors').value);}
 writeAnchors(points){
  this.form.elements.namedItem('system.anchors').value=JSON.stringify(points);const body=this.form.querySelector('[data-lightning-anchors]');body.replaceChildren();
  points.forEach((p,index)=>{
   const row=document.createElement('tr');for(const text of [String(index+1),p.x.toFixed(1),p.y.toFixed(1)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}
   const actions=document.createElement('td');for(const [action,key]of [['moveLightningAnchor','MoveAnchor'],['removeLightningAnchor','RemoveAnchor']]){const button=document.createElement('button');button.type='button';button.dataset.action=action;button.dataset.index=String(index);button.textContent=game.i18n.localize('VISUAL_REGIONS.Lightning.'+key);actions.append(button);}row.append(actions);body.append(row);
  });
 }
 async pickAnchors(index){
  if(!this.isEditable)return;
  if(!canvas.ready||this.document.parent.parent?.id!==canvas.scene.id){ui.notifications.warn(game.i18n.localize('VISUAL_REGIONS.Lightning.PickScene'));return;}
  this._anchorPicker?.abort();this._anchorPicker=new AbortController();this._closingAnchors=false;const signal=this._anchorPicker.signal;
  await this.minimize();
  try{
   if(signal.aborted||!this.rendered)return;
   ui.notifications.info(game.i18n.localize(index===undefined?'VISUAL_REGIONS.Lightning.PickMany':'VISUAL_REGIONS.Lightning.PickOne'));
   const points=await pickLightningAnchors(new LightningRouter(this.document.parent.polygonTree,canvas.grid.size),this.readAnchors(),{signal,index});
   if(points&&!signal.aborted){this.writeAnchors(points);this.form.elements.namedItem('system.placement').value='anchors';}
  }finally{if(this._anchorPicker?.signal===signal){this._anchorPicker=null;if(!this._closingAnchors&&this.rendered&&this.minimized)await this.maximize();}}
 }
 _processFormData(event,form,formData){
  const data=super._processFormData(event,form,formData);if(typeof data.system.anchors==='string')data.system.anchors=JSON.parse(data.system.anchors);
  const d={...this.document.system.toObject(),...data.system},router=new LightningRouter(this.document.parent.polygonTree,canvas.grid.size);
  if(d.anchors.some(p=>!router.valid(p)))throw new Error(game.i18n.localize('VISUAL_REGIONS.Lightning.InvalidAnchor'));
  if(d.placement==='anchors'&&d.anchors.length<2)throw new Error(game.i18n.localize('VISUAL_REGIONS.Lightning.NeedTwo'));
  return data;
 }
 close(options){this._closingAnchors=true;this._anchorPicker?.abort();return super.close(options);}
}
