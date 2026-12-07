import { BaseVisualBehavior } from "./base-visual-behavior.js";
export class ChaosBehavior extends BaseVisualBehavior {
 static defineSchema(){
  const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
  return {opacity:number(.75,0,1),surfaceAboveTokens:new f.BooleanField({initial:false}),speed:number(.5,0,3),
   scale:number(1,.25,4),rotation:number(0,0,360),timeOffset:number(0,0,1000),distortion:number(1,0,2),detail:number(1,.25,3),
   iterations:new f.NumberField({required:true,nullable:false,initial:18,min:8,max:18,integer:true}),
   intensity:number(1,0,3),hue:number(0,0,360),saturation:number(1,0,2),backgroundOpacity:number(0,0,1),feather:number(.5,0,5)};
 }
}
