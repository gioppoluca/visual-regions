import { BaseVisualBehavior } from "./base-visual-behavior.js";
export class FrostBehavior extends BaseVisualBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    return {amount:number(0.75,0,1),opacity:number(1,0,1),crystalSize:number(0.45,0.25,3),fineDetail:number(0.6,0,1),
      filmOpacity:number(0.12,0,1),filmColor:color("#99c7f2"),frostColor:color("#d9f0ff"),edgeColor:color("#8cdaff"),
      relief:number(0.6,0,2),lightAngle:number(225,0,360),emission:number(0.35,0,4),feather:number(0.6,0.1,5),
      sparklesEnabled:new f.BooleanField({initial:true}),sparkleStrength:number(0.3,0,2),sparkleSpeed:number(0.08,0,0.5),
      growthEnabled:new f.BooleanField({initial:false}),growthDuration:number(4,0.25,30),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true})};
  }
}
