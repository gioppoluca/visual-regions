import { BaseVisualBehavior } from "./base-visual-behavior.js";
export class GreaseBehavior extends BaseVisualBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max}),
      color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    return {
      baseColor:color("#4a4125"),
      highlightColor:color("#d7c78e"),
      opacity:number(0.75,0,1),
      coverage:number(0.8,0,1),
      scale:number(1.6,0.25,8),
      relief:number(0.65,0,2),
      gloss:number(0.6,0,1),
      speed:number(0.025,0,0.2),
      feather:number(0.65,0,5),
      iridescence:new f.BooleanField({initial:false}),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true})};
  }
}
