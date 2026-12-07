import { BaseVisualBehavior } from "./base-visual-behavior.js";
export class BlackTentaclesBehavior extends BaseVisualBehavior {
  static defineSchema(){
    const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    const {particlesAboveTokens,...base}=super.defineSchema();
    return {...base,color:color("#292235"),smokeColor:color("#211b2c"),opacity:number(1,0,1),
      density:number(0.55,0,3),edgeInset:number(10,0,400),minSize:number(100,30,400),maxSize:number(240,30,400),
      seed:new f.NumberField({required:true,nullable:false,initial:1,min:1,max:2147483647,integer:true}),
      speed:number(0.2,0,1),
      randomMirror:new f.BooleanField({initial:true}),
      smokeEnabled:new f.BooleanField({initial:true}),smokeOpacity:number(0.9,0,1),smokeSize:number(85,30,200)};
  }
  static validateJoint(data){
    super.validateJoint(data);
    if(data.minSize>data.maxSize)throw new Error(game.i18n.localize("VISUAL_REGIONS.BlackTentacles.InvalidSizes"));
  }
}
