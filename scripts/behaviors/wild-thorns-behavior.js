import { ThornsBehavior } from "./thorns-behavior.js";
import { MODULE_ID } from "../common.js";
export class WildThornsBehavior extends ThornsBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    return {...super.defineSchema(),color:color("#805443"),color2:color("#624b3c"),color3:color("#987459"),
      density:number(2.4,0,6),minSize:number(130,20,600),maxSize:number(210,20,600),relief:number(0.45,0,2),
      texture:new f.FilePathField({required:true,nullable:false,blank:true,
        initial:`modules/${MODULE_ID}/assets/wild-thorns/brambles.png`,categories:["IMAGE"]})};
  }
}
