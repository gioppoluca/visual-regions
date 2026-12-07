import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { THORNS_ATLAS } from "../visuals/thorns/atlas.js";
export class ThornsBehavior extends BaseVisualBehavior {
  static defineSchema() {
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    const {particlesAboveTokens,...base}=super.defineSchema();
    return {...base,color:color("#665548"),color2:color("#52614a"),color3:color("#8b8272"),
      opacity:number(1,0,1),density:number(1.5,0,6),minSize:number(100,20,600),maxSize:number(170,20,600),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true}),
      relief:number(0.8,0,2),lightAngle:number(225,0,360),
      shadowEnabled:new f.BooleanField({initial:false}),shadowOpacity:number(0.4,0,1),shadowDistance:number(6,0,100),
      windEnabled:new f.BooleanField({initial:false}),windStrength:number(0.5,0,1),windSpeed:number(0.08,0,0.3),
      texture:new f.FilePathField({required:true,nullable:false,blank:true,initial:THORNS_ATLAS,categories:["IMAGE"]}),
      atlasRows:new f.NumberField({required:true,nullable:false,initial:4,min:1,max:64,integer:true})};
  }
  static validateJoint(data) {
    super.validateJoint(data);
    if(data.minSize>data.maxSize)throw new Error(game.i18n.localize("VISUAL_REGIONS.Thorns.InvalidSizes"));
  }
}
