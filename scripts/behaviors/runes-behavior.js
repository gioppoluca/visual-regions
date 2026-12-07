import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { runeFonts } from "../visuals/runes/fonts.js";
import { runeEtchFields } from "./rune-etch-fields.js";
export class RunesBehavior extends BaseVisualBehavior {
  static defineSchema() {
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const {particlesAboveTokens,...base}=super.defineSchema();
    return {...base,...runeEtchFields(),
      color:new f.StringField({required:true,nullable:false,initial:"#60cfff",validate:v=>/^#[0-9a-f]{6}$/i.test(v)}),
      opacity:number(1,0,1),
      font:new f.StringField({required:true,nullable:false,initial:"alcarin",choices:()=>runeFonts.choices()}),
      text:new f.StringField({required:true,nullable:false,blank:true,initial:"",validate:v=>v.length<=2000}),
      repeatText:new f.BooleanField({initial:false}),
      inset:number(30,0,1000),runeSize:number(24,4,200),spacing:number(8,0,200),
      includeHoles:new f.BooleanField({initial:false}),
      corners:new f.StringField({required:true,nullable:false,initial:"round",choices:["round","sharp"]}),
      glow:number(1,0,2),glowWidth:number(0.6,0,1),
      animation:new f.StringField({required:true,nullable:false,initial:"pulse",choices:["steady","pulse","chase"]}),
      animationSpeed:number(0.2,0,3),
      linesEnabled:new f.BooleanField({initial:false}),innerLineEnabled:new f.BooleanField({initial:true}),outerLineEnabled:new f.BooleanField({initial:true}),
      lineDistance:number(24,1,500),lineWidth:number(1,0.2,10),
      scrollEnabled:new f.BooleanField({initial:false}),scrollSpeed:number(15,-300,300)
    };
  }
}
