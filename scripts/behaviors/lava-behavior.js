import { BaseVisualBehavior } from "./base-visual-behavior.js";

export class LavaBehavior extends BaseVisualBehavior {
  static defineSchema() {
    const f=foundry.data.fields;
    const number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    return {...super.defineSchema(),
      color:color("#ff5a0a"), highlightColor:color("#ffdc66"), crustColor:color("#211b19"),
      opacity:number(1,0,1),
      inlet:new f.StringField({required:true,nullable:false,initial:"auto",choices:["auto","left","right","top","bottom","custom"]}),
      inletX:number(0,-1000000,1000000), inletY:number(0,-1000000,1000000),
      reverseFlow:new f.BooleanField({initial:false}),
      flowSpeed:number(0.18,0,2), crustScale:number(0.65,0.1,5), crustCoverage:number(0.58,0,1),
      turbulence:number(0.4,0,2), boilSpeed:number(0.25,0,2),
      gapVariation:number(0.85,0,1),liquidScale:number(0.7,0.1,5),liquidContrast:number(1.4,0,3),
      bankWidth:number(0.18,0,2), bankSlowdown:number(0.8,0,1), emission:number(1,0,2),
      rockTextureEnabled:new f.BooleanField({initial:false}),
      rockTexture:new f.FilePathField({required:true,nullable:false,blank:true,initial:"",categories:["IMAGE"]}),
      textureScale:number(2,0.25,20),
      sparksEnabled:new f.BooleanField({initial:false}), sparksDensity:number(0.6,0,10),
      debugFlow:new f.BooleanField({initial:false})
    };
  }
}
