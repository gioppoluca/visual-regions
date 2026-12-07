import { FrostBehavior } from "./frost-behavior.js";
export class CrystalFrostBehavior extends FrostBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    return {...super.defineSchema(),amount:number(0.85,0,1),crystalSize:number(1.2,0.25,3),fineDetail:number(0.9,0,1),
      filmOpacity:number(0.2,0,1),relief:number(0.9,0,2),emission:number(0.55,0,4)};
  }
}
