import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { FLOW_QUALITY } from "../core/flow-geometry.js";
import { RIVER_DRIFT_GROUPS } from "../visuals/river/drift-groups.js";
import { RIVER_BED_TEXTURE } from "../common.js";

export class RiverBehavior extends BaseVisualBehavior {
  static defineSchema() {
    const f=foundry.data.fields;
    const number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
    const color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
    const drift={};
    for(const g of RIVER_DRIFT_GROUPS)Object.assign(drift,{
      [g.enabled]:new f.BooleanField({initial:false}),[g.id+"Density"]:number(g.density,0,10),
      [g.id+"MinSize"]:number(g.min,2,128),[g.id+"MaxSize"]:number(g.max,2,128),
      [g.id+"Texture"]:new f.FilePathField({required:true,nullable:false,blank:true,initial:g.texture,categories:["IMAGE"]}),
      [g.id+"Rows"]:new f.NumberField({required:true,nullable:false,initial:4,min:1,max:64,integer:true})
    });
    return {...super.defineSchema(),color:color("#28768a"),opacity:number(1,0,1),
      inlet:new f.StringField({required:true,nullable:false,initial:"auto",choices:["auto","left","right","top","bottom","custom"]}),
      inletX:number(0,-1000000,1000000),inletY:number(0,-1000000,1000000),
      reverseFlow:new f.BooleanField({initial:false}),flowSpeed:number(0.45,0,3),channelInfluence:number(1,0,1),
      flowDistance:number(0.65,0.1,2),bankSlowdown:number(0.45,0,0.95),
      mappingQuality:new f.StringField({required:true,nullable:false,initial:"high",choices:Object.keys(FLOW_QUALITY)}),
      rippleScale:number(2,0.1,5),rippleStrength:number(0.35,0,2),currentStrength:number(0.7,0,1),
      clarity:number(0.6,0,1),distortion:number(0.4,0,2),bankWidth:number(0.25,0,2),
      bedTextureEnabled:new f.BooleanField({initial:false}),
      bedTexture:new f.FilePathField({required:true,nullable:false,blank:true,initial:RIVER_BED_TEXTURE,categories:["IMAGE"]}),
      bedTextureScale:number(3,0.25,30),
      foamEnabled:new f.BooleanField({initial:true}),foamAmount:number(0.6,0,1),foamColor:color("#d9f3eb"),
      obstacleRipplesEnabled:new f.BooleanField({initial:true}),obstacleWidth:number(0.6,0.05,1),obstacleStrength:number(0.5,0,1),
      ...drift,debugFlow:new f.BooleanField({initial:false})
    };
  }
  static validateJoint(data) {
    super.validateJoint(data);
    for(const g of RIVER_DRIFT_GROUPS)if(data[g.id+"MinSize"]>data[g.id+"MaxSize"])
      throw new Error(game.i18n.format("VISUAL_REGIONS.River.InvalidSizes",{group:game.i18n.localize(`VISUAL_REGIONS.River.Groups.${g.id}`)}));
  }
}
