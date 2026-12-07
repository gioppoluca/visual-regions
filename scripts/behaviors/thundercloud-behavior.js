import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { CLOUD_QUALITY } from "../visuals/thundercloud/quality.js";
export class ThundercloudBehavior extends BaseVisualBehavior {
 static defineSchema(){
  const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max}),color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
  return {opacity:number(.65,0,1),cloudColor:color("#99ccff"),shadowColor:color("#202633"),density:number(1,0,3),scale:number(2,0.5,8),depth:number(3,.5,8),roughness:number(1.5,0,3),cloudSpeed:number(.3,0,2),feather:number(.6,0,5),
   flashColor:color("#b366ff"),flashRate:number(1.2,0,10),flashCount:new f.NumberField({required:true,nullable:false,initial:3,min:0,max:8,integer:true}),flashDuration:number(.4,.2,2),flashIntensity:number(4,0,10),flashRadius:number(1.2,.25,5),
   quality:new f.StringField({required:true,nullable:false,initial:"balanced",choices:Object.keys(CLOUD_QUALITY)})};
 }
}
