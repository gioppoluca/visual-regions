import { BaseVisualBehavior } from "./base-visual-behavior.js";
export class LightningBehavior extends BaseVisualBehavior {
 static defineSchema(){
  const f=foundry.data.fields,number=(initial,min,max,integer=false)=>new f.NumberField({required:true,nullable:false,initial,min,max,integer});
  return {color:new f.StringField({required:true,nullable:false,initial:"#334dcc",validate:v=>/^#[0-9a-f]{6}$/i.test(v)}),opacity:number(.85,0,1),intensity:number(2,0,10),width:number(.012,.005,.2),glow:number(.12,.02,1),
   placement:new f.StringField({required:true,nullable:false,initial:"border",choices:["border","anchors"]}),anchors:new f.ArrayField(new f.SchemaField({x:number(0,-1e9,1e9),y:number(0,-1e9,1e9)}),{required:true,nullable:false,initial:[]}),deformation:number(.35,0,2),noiseScale:number(.3,.1,5),speed:number(1,0,5),flicker:number(.7,0,1),rate:number(2,0,10),count:number(4,0,8,true),duration:number(.5,.1,5),
   randomOrientation:new f.BooleanField({required:true,nullable:false,initial:true}),angle:number(0,-180,180),angleSpread:number(30,0,180),octaves:number(10,4,10,true)};
 }
}
