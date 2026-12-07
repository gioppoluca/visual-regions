import { fireRandom } from "./layout.js";
import { fireDistance } from "./boundary.js";
/** Small, colored top-down embers. They are optional and share the boundary fade. */
export class FireEmbers {
 constructor(parent,tree,gridSize,field){Object.assign(this,{tree,gridSize,field});this.graphics=parent.addChild(new PIXI.Graphics());this.particles=[];}
 configure(d){
  this.data=d;const key=JSON.stringify([d.embersEnabled,d.embersDensity,d.seed]);
  if(key!==this.key){this.key=key;this.random=fireRandom(d.seed^0x5192);this.particles=[];
   const count=d.embersEnabled?Math.min(128,Math.round(this.tree.area/this.gridSize**2*d.embersDensity)):0;
   for(let i=0;i<count;i++){const p={};this.reset(p);p.age=this.random()*p.life;this.particles.push(p);}
  }
  this.draw();
 }
 reset(p){
  Object.assign(p,this.tree.sampleInterior());const a=this.random()*Math.PI*2,v=(.08+this.random()*.17)*this.gridSize;
  Object.assign(p,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.8+this.random()*1.3,age:0,size:this.gridSize*(.006+this.random()*.009)});
 }
 animate(seconds){for(const p of this.particles){p.age+=seconds*this.data.speed;if(p.age>=p.life){this.reset(p);continue;}p.x+=p.vx*seconds*this.data.speed;p.y+=p.vy*seconds*this.data.speed;}this.draw();}
 draw(){
  const g=this.graphics,d=this.data;g.clear();if(!d.embersEnabled||d.intensity<=0)return;
  const color=parseInt(d.coreColor.slice(1),16),glow=parseInt(d.bodyColor.slice(1),16),feather=Math.max(d.feather,this.field.cell*2/this.gridSize);
  for(const p of this.particles){
   const distance=fireDistance(this.field,p)/this.gridSize;
   // Embers fade inward; unlike flame tips they never paint the centers of holes.
   const t=Math.max(0,Math.min(1,distance/feather)),alpha=Math.sin(Math.PI*p.age/p.life)*t*t*(3-2*t)*Math.min(d.intensity,1);
   g.beginFill(glow,alpha*.15).drawCircle(p.x,p.y,p.size*2.5).endFill();g.beginFill(color,alpha).drawCircle(p.x,p.y,p.size).endFill();
  }
 }
 destroy(){this.particles=[];this.graphics.destroy();}
}
