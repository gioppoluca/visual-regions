/** Shared optional engraving controls for perimeter and interior rune styles. */
export function runeEtchFields(){
  const f=foundry.data.fields,number=(initial,min,max)=>new f.NumberField({required:true,nullable:false,initial,min,max});
  return {etched:new f.BooleanField({initial:false}),etchDepth:number(1,0,3),bevelWidth:number(1.2,0.2,8),lightAngle:number(225,0,360)};
}
