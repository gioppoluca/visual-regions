import { LavaCracksBehavior } from "./lava-cracks-behavior.js";
export class BasaltLavaBehavior extends LavaCracksBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    return {...super.defineSchema(),cellSize:number(1.15,0.3,6),crackWidth:number(0.25,0.015,0.6),
      irregularity:number(0.9,0,1.5),depth:number(0.8,0,1),speed:number(0.1,0,0.5),glow:number(1.1,0,2),
      coldColor:color("#d62b02"),hotColor:color("#ffdb68"),crustColor:color("#353339"),relief:number(1,0,2)};
  }
}
