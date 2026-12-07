import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { SPIKES_ATLAS } from "../common.js";
export class SpikesBehavior extends BaseVisualBehavior {
  static defineSchema() {
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const {color,particlesAboveTokens,...base}=super.defineSchema();
    return {...base,opacity:number(1,0,1),spacing:number(0.5,0.2,5),size:number(60,10,300),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true}),
      animated:new f.BooleanField({initial:true}),staggered:new f.BooleanField({initial:true}),
      riseTime:number(0.8,0.1,10),holdTime:number(2,0,30),fallTime:number(0.8,0.1,10),restTime:number(1.2,0,30),
      texture:new f.FilePathField({required:true,nullable:false,blank:true,initial:SPIKES_ATLAS,categories:["IMAGE"]}),
      atlasRows:new f.NumberField({required:true,nullable:false,initial:4,min:1,max:64,integer:true})};
  }
}
