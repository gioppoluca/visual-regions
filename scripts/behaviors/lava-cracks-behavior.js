import { BaseVisualBehavior } from "./base-visual-behavior.js";
export class LavaCracksBehavior extends BaseVisualBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    return {opacity:number(1,0,1),cellSize:number(1.3,0.3,6),crackWidth:number(0.09,0.015,0.6),irregularity:number(0.7,0,1.5),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true}),
      depth:number(0.65,0,1),lightAngle:number(225,0,360),coldColor:color("#8c1d08"),hotColor:color("#ffd24a"),
      speed:number(0.08,0,0.5),turbulence:number(0.7,0,2),glow:number(0.8,0,2)};
  }
  static validateJoint(data){
    super.validateJoint(data);
    if(data.crackWidth>data.cellSize*0.5)throw new Error(game.i18n.localize("VISUAL_REGIONS.LavaCracks.InvalidWidth"));
  }
}
