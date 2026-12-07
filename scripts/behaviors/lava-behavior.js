import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { FLOW_QUALITY } from "../core/flow-geometry.js";

export class LavaBehavior extends BaseVisualBehavior {
  static validateJoint(data){
    super.validateJoint(data);
    if(data.crustMinSize>data.crustMaxSize)throw new Error(game.i18n.localize("VISUAL_REGIONS.Lava.InvalidCrustSize"));
  }
  static defineSchema() {
    const f=foundry.data.fields;
    const number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    return {...super.defineSchema(),
      color:color("#ff5a0a"), highlightColor:color("#ffdc66"), crustColor:color("#514846"),
      opacity:number(1,0,1),
      inlet:new f.StringField({required:true,nullable:false,initial:"auto",choices:["auto","left","right","top","bottom","custom"]}),
      inletX:number(0,-1000000,1000000), inletY:number(0,-1000000,1000000),
      reverseFlow:new f.BooleanField({initial:false}),
      channelInfluence:number(1,0,1),
      mappingQuality:new f.StringField({required:true,nullable:false,initial:"high",choices:Object.keys(FLOW_QUALITY)}),
      flowSpeed:number(0.18,0,2),flowDistance:number(0.65,0.1,2),
      crustMinSize:number(0.35,0.15,3),crustMaxSize:number(0.8,0.15,3),crustDensity:number(2.4,0,5),crustGap:number(0.01,0,0.5),
      turbulence:number(0.4,0,2), boilSpeed:number(0.25,0,2),
      liquidScale:number(0.7,0.1,5),liquidContrast:number(1.4,0,3),
      bankWidth:number(0.18,0,2), bankSlowdown:number(0.8,0,1), emission:number(1,0,2),
      platesEnabled:new f.BooleanField({initial:true}),
      bumpStrength:number(0.65,0,2),bevelStrength:number(0.7,0,2),lightAngle:number(225,0,360),
      sparksEnabled:new f.BooleanField({initial:false}), sparksDensity:number(0.6,0,10),
      debugFlow:new f.BooleanField({initial:false})
    };
  }
}
