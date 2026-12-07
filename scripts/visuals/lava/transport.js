/** Alpha-derived concave hulls ignore transparent sprite margins. */
import { CRUST_SHAPES } from "./crust-shapes.js";
import { pointSegment,segmentDistance,shapeAt,overlaps,sweeps,boundaryFits } from "./collision.js";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
class Occupancy {
  constructor(size){this.size=size;this.bins=new Map();}
  key(p){return `${Math.floor(p.x/this.size)},${Math.floor(p.y/this.size)}`;}
  add(p){p.bin=this.key(p);if(!this.bins.has(p.bin))this.bins.set(p.bin,new Set());this.bins.get(p.bin).add(p);}
  remove(p){this.bins.get(p.bin)?.delete(p);}
  near(p){const x=Math.floor(p.x/this.size),y=Math.floor(p.y/this.size),result=[];for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const q of this.bins.get(`${x+i},${y+j}`)??[])result.push(q);return result;}
}
export class CrustTransport {
  constructor(tree,gridSize,random=Math.random){
    Object.assign(this,{tree,gridSize,random});this.plates=[];this.serial=0;
    this.edges=[];for(const node of tree)for(let i=0;i<node.path.length;i++)this.edges.push([node.path[i],node.path[(i+1)%node.path.length]]);
  }
  configure(data,field,frame){
    Object.assign(this,{data,field,frame});
    const signature=JSON.stringify([data.platesEnabled,data.crustDensity,data.crustMinSize,data.crustMaxSize,data.crustGap]);
    if(this.signature!==signature){this.signature=signature;this.plates=[];}
    this.target=data.platesEnabled?Math.min(180,Math.round(this.tree.area/this.gridSize**2*data.crustDensity)):0;
    this.gap=data.crustGap*this.gridSize;
    this.space=new Occupancy(data.crustMaxSize*this.gridSize+this.gap+data.flowSpeed*this.gridSize/60+1);
    this.plates=this.plates.filter(p=>this.fits(p,p,p.radius));for(const p of this.plates)this.space.add(p);
    if(this.lastField!==field||this.lastReverse!==data.reverseFlow){for(const p of this.plates){delete p.best;p.noProgress=0;p.blocked=0;}this.lastField=field;this.lastReverse=data.reverseFlow;}
    this.inlets=field.nodes.filter((n,i)=>!n.removed&&(data.reverseFlow?!n.edges.some(j=>field.costs[j]>field.costs[i]+1e-6):field.roots.includes(i)));
    // Prewarm only when a layout is created; subsequent births enter upstream.
    if(this.plates.length===0)for(let i=0;i<this.target*40&&this.plates.length<this.target;i++)this.spawn(true);
  }
  fits(a,b,r){
    if(!this.tree.testPoint(b))return false;
    // Entire enclosing circle fits: no contour work is necessary.
    if(this.edges.every(([c,d])=>segmentDistance(a,b,c,d)>=r*r))return true;
    b.polygon??=shapeAt(b);
    if(!boundaryFits(b.polygon,this.edges,this.tree))return false;
    if(a!==b&&a.polygon){
      b.swept??=sweeps(a.polygon,b.polygon);
      const guard=r*(1-Math.cos((b.angle-a.angle)*.5));
      if(b.swept.some(poly=>this.edges.some(edge=>overlaps(poly,edge,guard))))return false;
    }
    return true;
  }
  clear(a,b,r,ignore){
    b.polygon??=shapeAt(b);
    const guard=r*(1-Math.cos((b.angle-a.angle)*.5));
    for(const q of this.space.near(b)){
      if(q===ignore||pointSegment(q,a,b)>(r+q.radius+this.gap)**2)continue;
      if(overlaps(b.polygon,q.polygon,this.gap))return false;
      if(a!==b&&a.polygon){
        b.swept??=sweeps(a.polygon,b.polygon);
        if(b.swept.some(poly=>overlaps(poly,q.polygon,this.gap+guard)))return false;
      }
    }
    return true;
  }
  spawn(initial=false){
    if(this.plates.length>=this.target)return false;
    let p;if(initial)p=this.tree.sampleInterior();
    else{
      const n=this.inlets[Math.floor(this.random()*this.inlets.length)];if(!n)return false;
      const a=this.random()*Math.PI*2,r=Math.sqrt(this.random())*Math.max(this.field.cell*2,n.radius*.8);
      p={x:n.x+Math.cos(a)*r,y:n.y+Math.sin(a)*r};
    }
    const size=(this.data.crustMinSize+this.random()*(this.data.crustMaxSize-this.data.crustMinSize))*this.gridSize;
    Object.assign(p,{radius:size*.5,size,angle:this.random()*Math.PI*2,variant:Math.floor(this.random()*CRUST_SHAPES.length),blocked:0,melt:0});
    p.polygon=shapeAt(p);
    if(!this.fits(p,p,p.radius)||!this.clear(p,p,p.radius))return false;
    p.id=++this.serial;
    this.plates.push(p);this.space.add(p);return true;
  }
  velocity(p){
    const f=this.field,x=(p.x-f.bounds.x)/f.cell-.5,y=(p.y-f.bounds.y)/f.cell-.5,ix=Math.floor(x),iy=Math.floor(y);let vx=0,vy=0,w=0,bank=0;
    for(let j=0;j<=1;j++)for(let i=0;i<=1;i++){
      if(ix+i<0||iy+j<0||ix+i>=f.width||iy+j>=f.height)continue;
      const k=(iy+j)*f.width+ix+i;if(!f.mask[k])continue;
      const weight=(i?x-ix:1-x+ix)*(j?y-iy:1-y+iy);vx+=f.vx[k]*weight;vy+=f.vy[k]*weight;bank+=f.data[k*4+2]/255*f.distanceRange/this.gridSize*weight;w+=weight;
    }
    const length=Math.hypot(vx,vy);if(length>.001){vx/=length;vy/=length;}else{vx=this.frame.axis[0];vy=this.frame.axis[1];}
    const influence=f.rectangle&&!f.interiorSource?0:this.data.channelInfluence;
    vx=vx*influence+this.frame.axis[0]*(1-influence);vy=vy*influence+this.frame.axis[1]*(1-influence);
    const norm=Math.hypot(vx,vy)||1,t=this.data.bankWidth?clamp(bank/(w||1)/this.data.bankWidth,0,1):1;
    // A small positive floor prevents bank slowdown from pinning every crust.
    const speed=Math.max(.15,1-this.data.bankSlowdown*(1-t*t*(3-2*t)))*this.data.flowSpeed*this.gridSize*(this.data.reverseFlow?-1:1);
    return {x:vx/norm*speed,y:vy/norm*speed};
  }
  routeScore(p){
    const f=this.field,x=clamp(Math.floor((p.x-f.bounds.x)/f.cell),0,f.width-1),y=clamp(Math.floor((p.y-f.bounds.y)/f.cell),0,f.height-1),i=f.owner[y*f.width+x];
    if(i<0)return null;const n=f.nodes[i],v=f.vectors[i];
    return (f.costs[i]+(p.x-n.x)*v.x+(p.y-n.y)*v.y)*(this.data.reverseFlow?-1:1);
  }
  animate(seconds){
    if(!this.data.flowSpeed)return;
    const steps=Math.max(1,Math.ceil(seconds*60)),dt=seconds/steps;
    for(let step=0;step<steps;step++){
      for(const p of this.plates){
        if(p.melt){p.radius=Math.max(0,p.radius-p.size*.5*dt/1.5);p.polygon=shapeAt(p);continue;}
        const v=this.velocity(p),distance=Math.hypot(v.x,v.y)*dt;
        let moved=false;
        for(const a of [0,.45,-.45,.9,-.9,1.25,-1.25]){
          const c=Math.cos(a),s=Math.sin(a),q={x:p.x+(v.x*c-v.y*s)*dt,y:p.y+(v.x*s+v.y*c)*dt,radius:p.radius,angle:p.angle+a*dt*.3,variant:p.variant};
          if(this.fits(p,q,p.radius)&&this.clear(p,q,p.radius,p)){
            this.space.remove(p);const progress=Math.hypot(q.x-p.x,q.y-p.y);p.x=q.x;p.y=q.y;p.angle=q.angle;p.polygon=q.polygon??shapeAt(q);this.space.add(p);
            moved=progress>distance*.15;break;
          }
        }
        p.blocked=moved?Math.max(0,p.blocked-dt*2):p.blocked+dt;
        const score=this.routeScore(p);
        if(score!==null){
          if(p.best===undefined||score>p.best+p.radius*.15){p.best=score;p.noProgress=0;}
          else p.noProgress=(p.noProgress??0)+dt;
        }
        const patience=Math.max(4,p.size/Math.max(1,Math.hypot(v.x,v.y))*2);
        if(p.blocked>2.5||(p.noProgress??0)>patience)p.melt=1;
      }
      for(let i=this.plates.length-1;i>=0;i--)if(this.plates[i].radius<=.5){this.space.remove(this.plates[i]);this.plates.splice(i,1);}
    }
    // Backpressure: attempts are discarded when an inlet has no safe room.
    for(let i=0;i<3;i++)this.spawn();
  }
}
