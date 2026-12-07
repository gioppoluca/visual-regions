import { BaseVisualBehavior } from "./base-visual-behavior.js";
import { TENTACLE_QUALITY } from "../visuals/tentacles/domain.js";
export class TentaclesBehavior extends BaseVisualBehavior {
 static defineSchema(){
  const f=foundry.data.fields,number=(initial,min,max,integer=false)=>new f.NumberField({required:true,nullable:false,initial,min,max,integer}),color=initial=>new f.StringField({required:true,nullable:false,initial,validate:v=>/^#[0-9a-f]{6}$/i.test(v)});
  return {color:color('#80dc30'),color2:color('#3b9ab2'),color3:color('#b657aa'),color4:color('#e2a947'),opacity:number(.85,0,1),surfaceAboveTokens:new f.BooleanField({required:true,nullable:false,initial:false}),
   animation:new f.StringField({required:true,nullable:false,initial:'dynamic',choices:['static','dynamic']}),quality:new f.StringField({required:true,nullable:false,initial:'balanced',choices:Object.keys(TENTACLE_QUALITY)}),
   density:number(16,0,256),groups:number(1,1,4,true),thickness:number(.1,.02,1.5),speed:number(.55,.05,2),sensorDistance:number(.35,.05,2),turn:number(25,1,120),attraction:number(1,0,3),variation:number(.35,0,1),spin:number(0,-180,180),persistence:number(.99,.9,.999),diffusion:number(.08,0,1),
   relief:number(1.5,0,4),gloss:number(.35,0,1),shadow:number(.2,0,.6),feather:number(.2,0,2),threshold:number(.04,.005,.2),seed:number(1,0,65535,true),warmup:number(180,30,600,true)};
 }
}
