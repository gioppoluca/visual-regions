import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { SMOKE_ATLAS } from "../common.js";
export class SmokeBehavior extends BaseVisualBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    return {opacity:number(1,0,1),density:number(2,0,8),lowerOpacity:number(0.75,0,1),upperOpacity:number(0.4,0,1),
      veilEnabled:new f.BooleanField({initial:true}),banksEnabled:new f.BooleanField({initial:true}),
      minSize:number(200,40,800),maxSize:number(350,40,800),shadowColor:color("#434343"),lightColor:color("#bfbfba"),
      direction:number(0,0,360),speed:number(0.12,0,2),turbulence:number(0.7,0,2),evolution:number(0.07,0,0.5),edgeFade:number(0.5,0,5),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true}),
      texture:new f.FilePathField({required:true,nullable:false,blank:true,initial:SMOKE_ATLAS,categories:["IMAGE"]}),
      atlasRows:new f.NumberField({required:true,nullable:false,initial:4,min:1,max:64,integer:true})};
  }
  static validateJoint(data){super.validateJoint(data);if(data.minSize>data.maxSize)throw new Error(game.i18n.localize("VISUAL_REGIONS.Smoke.InvalidSizes"));}
}
