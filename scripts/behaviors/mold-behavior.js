import { BaseVisualBehavior } from "./base-visual-behavior.js";
export class MoldBehavior extends BaseVisualBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max}),
      color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    return {
      centerColor:color("#626846"),
      marginColor:color("#a9b382"),
      filamentColor:color("#e0d9bd"),
      opacity:number(0.9,0,1),
      coverage:number(0.72,0,1),
      colonySize:number(1.25,0.25,5),
      detail:number(0.75,0,1),
      relief:number(0.5,0,2),
      feather:number(0.65,0,5),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true})};
  }
}
