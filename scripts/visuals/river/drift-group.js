import { loadSpriteAtlas } from "../../core/sprite-atlas.js";
import { reportError } from "../../common.js";

/** Independently configured sprites carried by the surface's common flow field. */
export class RiverDriftGroup {
  constructor(parent,tree,gridSize,definition) {
    Object.assign(this,{tree,gridSize,definition});
    this.root=parent.addChild(new PIXI.Container());
    this.layer=this.root.addChild(new PIXI.Container());
    const mask=this.root.addChild(new PIXI.Graphics());
    mask.beginFill(0xffffff);tree.drawShape(mask);mask.endFill();this.layer.mask=mask;
    this.particles=[];this.generation=0;
  }
  configure(data,field,frame) {
    Object.assign(this,{data,field,frame});
    const g=this.definition,id=g.id;
    const signature=JSON.stringify([data[g.enabled],data[id+"Density"],data[id+"MinSize"],data[id+"MaxSize"],data[id+"Texture"],data[id+"Rows"]]);
    if(signature===this.signature)return;
    this.signature=signature;const generation=++this.generation;this.clear();
    const count=data[g.enabled]?Math.min(256,Math.round(this.tree.area/(this.gridSize*this.gridSize)*data[id+"Density"])):0;
    if(!count)return;
    loadSpriteAtlas(data[id+"Texture"]||g.texture,data[id+"Rows"]).then(frames=>{
      if(generation!==this.generation)return;
      this.frames=frames;
      for(let i=0;i<count;i++) {
        const sprite=this.layer.addChild(new PIXI.Sprite(frames[0]));sprite.anchor.set(0.5);
        const p={sprite};this.reset(p,true);this.particles.push(p);
      }
    }).catch(error=>{if(generation===this.generation)reportError(error,`Loading river ${id} sprites`);});
  }
  reset(p,initial=false) {
    const g=this.definition,id=g.id,d=this.data;
    Object.assign(p,this.tree.sampleInterior());
    p.size=(d[id+"MinSize"]+Math.random()*(d[id+"MaxSize"]-d[id+"MinSize"]))*this.gridSize/100;
    p.life=g.life+Math.random()*g.lifeRange;p.age=initial?Math.random()*p.life*0.8:0;
    p.phase=Math.random()*this.frames.length;
    p.angle=Math.random()*Math.PI*2;
    p.spin=(Math.random()-0.5)*0.4;
    p.sprite.width=p.sprite.height=p.size;
    p.sprite.tint=0xffffff;
    p.sprite.position.set(p.x,p.y);this.appearance(p);
  }
  appearance(p) {
    const v=this.velocity(p);
    p.sprite.rotation=Math.atan2(v.y,v.x)+p.angle+Math.sin(p.age*1.5+p.phase)*0.08;
    p.sprite.texture=this.frames[Math.floor(p.phase)%this.frames.length];
    p.sprite.alpha=Math.max(0,Math.min(1,p.age/0.5,p.life-p.age));
  }
  velocity(p) {
    const f=this.field,x=(p.x-f.bounds.x)/f.cell-0.5,y=(p.y-f.bounds.y)/f.cell-0.5;
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    let vx=0,vy=0,weight=0,bankDistance=0;
    for(let dy=0;dy<=1;dy++)for(let dx=0;dx<=1;dx++) {
      if(ix+dx<0||ix+dx>=f.width||iy+dy<0||iy+dy>=f.height)continue;
      const i=(iy+dy)*f.width+ix+dx;if(!f.mask[i])continue;
      const w=(dx?fx:1-fx)*(dy?fy:1-fy);vx+=f.vx[i]*w;vy+=f.vy[i]*w;bankDistance+=f.data[i*4+2]/255*f.distanceRange/this.gridSize*w;weight+=w;
    }
    if(weight){vx/=weight;vy/=weight;bankDistance/=weight;}
    const length=Math.hypot(vx,vy);
    if(length>0.001){vx/=length;vy/=length;}
    else {vx=this.frame.axis[0];vy=this.frame.axis[1];}
    const blend=f.rectangle&&!f.interiorSource?0:this.data.channelInfluence;
    vx=this.frame.axis[0]*(1-blend)+vx*blend;vy=this.frame.axis[1]*(1-blend)+vy*blend;
    const norm=Math.hypot(vx,vy);
    const t=this.data.bankWidth>0?Math.max(0,Math.min(1,bankDistance/this.data.bankWidth)):1;
    const speed=1-this.data.bankSlowdown*(1-t*t*(3-2*t));
    return norm>0.001?{x:vx/norm*speed,y:vy/norm*speed}:{x:this.frame.axis[0]*speed,y:this.frame.axis[1]*speed};
  }
  animate(seconds) {
    const travel=seconds*this.data.flowSpeed*this.gridSize*(this.data.reverseFlow?-1:1);
    for(const p of this.particles) {
      p.age+=seconds;
      const v=this.velocity(p),next={x:p.x+v.x*travel,y:p.y+v.y*travel};
      if(p.age>=p.life||!this.tree.testPoint(next)){this.reset(p);continue;}
      p.x=next.x;p.y=next.y;p.angle+=p.spin*seconds;p.sprite.position.set(p.x,p.y);this.appearance(p);
    }
  }
  clear(){for(const p of this.particles)p.sprite.destroy();this.particles=[];}
  destroy(){++this.generation;this.clear();this.root.destroy({children:true});}
}
