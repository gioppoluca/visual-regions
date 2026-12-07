import { BaseVisualBehavior } from "./base-visual-behavior.js";
export class FireBehavior extends BaseVisualBehavior {
 static defineSchema(){
  const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max}),
   color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
  return {opacity:number(1,0,1),lowColor:color("#d92b00"),bodyColor:color("#ff7d0a"),coreColor:color("#fff2a1"),
   intensity:number(.85,0,2),speed:number(1,0,3),seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true}),
   groundEnabled:new f.BooleanField({initial:true}),groundOpacity:number(.55,0,1),coverage:number(.7,0,1),scale:number(1,.25,6),
   flamesEnabled:new f.BooleanField({initial:true}),flameDensity:number(2.4,0,6),minSize:number(.55,.2,3),maxSize:number(1.1,.2,3),flameOpacity:number(.9,0,1),upperFraction:number(.6,0,1),
   feather:number(.6,0,5),overflow:number(.15,0,.75),embersEnabled:new f.BooleanField({initial:false}),embersDensity:number(.4,0,4),
   smokeEnabled:new f.BooleanField({initial:false}),smokeColor:color("#77736d"),smokeDensity:number(1.2,0,6),
   smokeLowerOpacity:number(.2,0,1),smokeUpperOpacity:number(.3,0,1),smokeScale:number(2.5,.5,8),smokeSpeed:number(.6,0,3)};
 }
 static validateJoint(data){super.validateJoint(data);if(data.minSize>data.maxSize)throw new Error(game.i18n.localize("VISUAL_REGIONS.Fire.InvalidSizes"));}
}
