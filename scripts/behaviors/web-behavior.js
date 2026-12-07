import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { WEB_ATLAS } from "../common.js";
export class WebBehavior extends BaseVisualBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const {surfaceAboveTokens,particlesAboveTokens,...base}=super.defineSchema();
    return {...base,color:new f.StringField({required:true,nullable:false,initial:"#e8e4d8",validate:v=>/^#[0-9a-f]{6}$/i.test(v)}),
      opacity:number(1,0,1),density:number(1.5,0,6),minSize:number(160,40,600),maxSize:number(260,40,600),
      lowerOpacity:number(0.85,0,1),upperOpacity:number(0.55,0,1),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true}),
      swayEnabled:new f.BooleanField({initial:true}),swayStrength:number(0.5,0,1),swaySpeed:number(0.06,0,0.3),
      texture:new f.FilePathField({required:true,nullable:false,blank:true,initial:WEB_ATLAS,categories:["IMAGE"]}),
      atlasRows:new f.NumberField({required:true,nullable:false,initial:4,min:1,max:64,integer:true})};
  }
  static validateJoint(data){super.validateJoint(data);if(data.minSize>data.maxSize)throw new Error(game.i18n.localize("VISUAL_REGIONS.Web.InvalidSizes"));}
}
