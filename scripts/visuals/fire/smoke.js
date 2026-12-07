import { SmokeLayer } from "../smoke/layer.js";
/** Fire's signed field is converted once to the existing Smoke renderer's unsigned format. */
export class FireSmoke {
 constructor(region,lowerRoot,upperRoot,field){Object.assign(this,{region,lowerRoot,upperRoot,field});this.time=0;this.travel={x:0,y:0};}
 configure(d){
  this.data=d;
  const visible=d.smokeEnabled&&d.smokeDensity>0&&(d.smokeLowerOpacity>0||d.smokeUpperOpacity>0);
  if(!visible){this.clear();return;}
  if(!this.lower){
   const f=this.field,data=new Uint8Array(f.data.length);
   for(let i=0;i<f.distances.length;i++){
    const value=Math.round(Math.min(1,Math.max(0,f.distances[i])/f.range)*65535);
    data[i*4]=value>>8;data[i*4+1]=value&255;data[i*4+2]=f.distances[i]>0?255:0;data[i*4+3]=255;
   }
   this.texture=PIXI.Texture.fromBuffer(data,f.width,f.height);
   Object.assign(this.texture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.OFF});
   for(const [name,index,parent]of [["lower",0,this.lowerRoot],["upper",1,this.upperRoot]]){
    this[name]=new SmokeLayer(this.region,index,f,this.texture);parent.addChild(this[name].root);
   }
  }
  const rgb=[1,3,5].map(i=>parseInt(d.smokeColor.slice(i,i+2),16)),hex=factor=>"#"+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*factor))).toString(16).padStart(2,"0")).join("");
  const smoke={density:d.smokeDensity,lowerOpacity:d.smokeLowerOpacity,upperOpacity:d.smokeUpperOpacity,
   veilEnabled:true,banksEnabled:true,minSize:d.smokeScale*80,maxSize:d.smokeScale*120,shadowColor:hex(.6),lightColor:hex(1.45),
   direction:0,speed:0,evolution:.07*d.smokeSpeed,turbulence:.8,edgeFade:Math.max(d.feather,this.field.cell*2/canvas.grid.size),
   seed:d.seed,texture:"",atlasRows:4};
  this.lower.configure(smoke,this.time,this.travel);this.upper.configure(smoke,this.time,this.travel);
 }
 get moving(){return Boolean(this.lower&&this.data.smokeSpeed>0);}
 animate(seconds){
  if(!this.lower||this.data.smokeSpeed<=0||this.data.speed<=0)return;const dt=seconds*this.data.speed;
  this.time=(this.time+dt*.07*this.data.smokeSpeed*Math.PI*2)%(Math.PI*200);
  this.lower.animate(dt,this.time,this.travel);this.upper.animate(dt,this.time,this.travel);
 }
 clear(){
  for(const name of ["lower","upper"]){this[name]?.destroy();this[name]?.root.destroy({children:true});this[name]=null;}
  this.texture?.destroy(true);this.texture=null;
 }
 destroy(){this.clear();}
}
