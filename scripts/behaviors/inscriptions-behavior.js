import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { runeEtchFields } from "./rune-etch-fields.js";
import { runeFonts } from "../visuals/runes/fonts.js";
export class InscriptionsBehavior extends BaseVisualBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const {particlesAboveTokens,...base}=super.defineSchema();
    return {...base,...runeEtchFields(),
      color:new f.StringField({required:true,nullable:false,initial:"#60cfff",validate:v=>/^#[0-9a-f]{6}$/i.test(v)}),
      opacity:number(1,0,1),font:new f.StringField({required:true,nullable:false,initial:"chymic",choices:()=>runeFonts.choices()}),
      mode:new f.StringField({required:true,nullable:false,initial:"random",choices:["random","text"]}),
      text:new f.StringField({required:true,nullable:false,blank:true,initial:"",validate:v=>v.length<=2000}),
      runeSize:number(40,8,200),spacing:number(8,0,100),lineSpacing:number(12,0,200),padding:number(20,0,500),
      rotation:number(0,0,360),density:number(1.5,0,10),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true}),
      randomRotation:new f.BooleanField({initial:true}),glow:number(1,0,2),glowWidth:number(0.6,0,1)};
  }
}
