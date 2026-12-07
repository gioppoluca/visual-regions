import { BaseVisualBehavior } from "./base-visual-behavior.js";
export class HazeBehavior extends BaseVisualBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    return {color:new f.StringField({required:true,nullable:false,initial:"#b8c2c2",validate:v=>/^#[0-9a-f]{6}$/i.test(v)}),
      opacity:number(1,0,1),density:number(0.7,0,6),scale:number(4,0.5,12),variation:number(0.45,0,1),
      lowerOpacity:number(0.65,0,1),upperOpacity:number(0.25,0,1),edgeFade:number(0.75,0,5),
      direction:number(0,0,360),speed:number(0.06,0,2),evolution:number(0.025,0,0.5),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true})};
  }
}
