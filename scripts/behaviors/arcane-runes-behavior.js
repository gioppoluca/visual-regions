import { RunesBehavior } from "./runes-behavior.js";
import { runeFonts } from "../visuals/runes/fonts.js";
export class ArcaneRunesBehavior extends RunesBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    return {...super.defineSchema(),
      color:new f.StringField({required:true,nullable:false,initial:"#bd70ff",validate:v=>/^#[0-9a-f]{6}$/i.test(v)}),
      font:new f.StringField({required:true,nullable:false,initial:"arcane-sigils",choices:()=>runeFonts.choices()}),
      inset:number(28,0,1000),runeSize:number(30,4,200),spacing:number(9,0,200),
      includeHoles:new f.BooleanField({initial:true}),glow:number(1.45,0,2),glowWidth:number(0.85,0,1),
      animation:new f.StringField({required:true,nullable:false,initial:"steady",choices:["steady","pulse","chase"]})};
  }
}
