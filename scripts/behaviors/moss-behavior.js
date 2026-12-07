import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { MOSS_ATLAS,MOSS_MASK } from "../common.js";
export class MossBehavior extends BaseVisualBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    const {color:unused,particlesAboveTokens,...base}=super.defineSchema();
    return {...base,opacity:number(1,0,1),density:number(1.7,0,8),continuity:number(0.45,0,1),minSize:number(100,20,600),maxSize:number(180,20,600),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true}),
      colorMode:new f.StringField({required:true,nullable:false,initial:"original",choices:["original","palette"]}),
      color1:color("#526f32"),color2:color("#718b48"),color3:color("#9b8b51"),colorizeStrength:number(1,0,1),
      relief:number(0.6,0,2),lightAngle:number(225,0,360),
      texture:new f.FilePathField({required:true,nullable:false,blank:true,initial:MOSS_ATLAS,categories:["IMAGE"]}),
      maskTexture:new f.FilePathField({required:true,nullable:false,blank:true,initial:MOSS_MASK,categories:["IMAGE"]}),
      atlasRows:new f.NumberField({required:true,nullable:false,initial:4,min:1,max:64,integer:true})};
  }
  static validateJoint(data){super.validateJoint(data);if(data.minSize>data.maxSize)throw new Error(game.i18n.localize("VISUAL_REGIONS.Moss.InvalidSizes"));}
}
