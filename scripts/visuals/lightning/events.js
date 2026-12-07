import { LightningRouter, distance } from "./routing.js";
import { samplePath, deformPath } from "./path-noise.js";
export class LightningEvents {
 constructor(tree,gridSize,random=Math.random){this.router=new LightningRouter(tree,gridSize);this.random=random;this.events=[];this.wait=0;this.pathData=new Float32Array(63*8*4);this.pathRevision=0;}
 configure(d){
  const layout=JSON.stringify([d.placement,d.anchors,d.randomOrientation,d.angle,d.angleSpread]);
  if(this.layout!==layout){this.layout=layout;this.events=[];this.initialized=false;}
  this.data=d;
  if(!d.rate||!d.count||!d.intensity){this.events=[];this.wait=0;return;}
  this.events.length=Math.min(this.events.length,d.count);
  if(this.lastRate!==d.rate){this.lastRate=d.rate;this.wait=this.nextDelay();}
  if(!this.initialized){this.initialized=true;this.spawn();this.wait=this.nextDelay();}
 }
 nextDelay(){return -Math.log(Math.max(.000001,1-this.random()))/this.data.rate;}
 spawn(){
  const d=this.data;if(this.events.length>=d.count)return;
  const anchors=(d.anchors??[]).filter(p=>this.router.valid(p));if(d.placement==='anchors'&&anchors.length<2)return;
  for(let attempt=0;attempt<12;attempt++){
   let pair;
   if(d.placement==='anchors'){const a=Math.floor(this.random()*anchors.length),b=(a+1+Math.floor(this.random()*(anchors.length-1)))%anchors.length;pair=[anchors[a],anchors[b]];}
   else pair=this.router.borderPair(this.random,d);
   if(!pair||distance(...pair)<this.router.gridSize*.05)continue;
   const route=this.router.path(...pair);if(!route)continue;const base=samplePath(route,this.router);if(!base)continue;
   this.events.push({a:{...pair[0]},b:{...pair[1]},route,base,seed:this.random()*100,age:0,time:0,duration:d.duration*(.8+this.random()*.4)});return;
  }
 }
 animate(seconds){
  const d=this.data;if(!d.rate||!d.count||!d.intensity)return;
  this.events=this.events.filter(e=>{e.age+=seconds;e.time+=seconds*d.speed;return e.age<e.duration;});this.wait-=seconds;
  for(let i=0;i<8&&this.wait<=0;i++){this.spawn();this.wait+=this.nextDelay();}
 }
 uniforms(){
  const d=this.data,states=new Float32Array(32),bounds=new Float32Array(32);let changed=false;
  const signature=[d.deformation,d.noiseScale,d.octaves].join(':');
  for(const [i,e]of this.events.entries()){
   const phase=signature+':'+Math.floor(e.time*24);
   if(e.phase!==phase){e.points=deformPath(e,this.router,d);e.phase=phase;changed=true;}
   const life=Math.max(0,Math.min(1,e.age/e.duration)),envelope=Math.min(1,life/.08)*Math.min(1,(1-life)/.3);
   states.set([e.points.length-1,envelope,e.age,e.seed],i*4);
   const radius=Math.max(d.glow,d.width*2)*this.router.gridSize;
   bounds.set([Math.min(...e.points.map(p=>p.x))-radius,Math.min(...e.points.map(p=>p.y))-radius,Math.max(...e.points.map(p=>p.x))+radius,Math.max(...e.points.map(p=>p.y))+radius],i*4);
   for(let j=1;j<e.points.length;j++){const a=e.points[j-1],b=e.points[j];this.pathData.set([a.x,a.y,b.x,b.y],(i*63+j-1)*4);}
  }
  const slots=this.events.map(e=>e.seed).join(':');if(slots!==this.slots){this.slots=slots;changed=true;}
  if(changed)this.pathRevision++;
  return {uStates:states,uPathBounds:bounds};
 }
}
