/** Small procedural lapilli; no image or atlas is required. */
export class LavaSparks {
  constructor(parent,tree,gridSize) {
    Object.assign(this,{tree,gridSize});
    this.root=parent.addChild(new PIXI.Container());
    this.graphics=this.root.addChild(new PIXI.Graphics());
    const mask=this.root.addChild(new PIXI.Graphics());
    mask.beginFill(0xffffff);tree.drawShape(mask);mask.endFill();
    this.graphics.mask=mask;
    this.particles=[];
  }
  configure(data) {
    this.data=data;
    const count=data.sparksEnabled ? Math.min(256,Math.round(this.tree.area/(this.gridSize*this.gridSize)*data.sparksDensity)) : 0;
    this.particles.length=Math.min(this.particles.length,count);
    while(this.particles.length<count) {const p={};this.reset(p,true);this.particles.push(p);}
    if(!count)this.graphics.clear();
  }
  reset(p,initial=false) {
    Object.assign(p,this.tree.sampleInterior());
    p.life=0.7+Math.random()*0.8;p.age=initial?Math.random()*p.life:0;
    p.angle=Math.random()*Math.PI*2;p.size=this.gridSize*(0.008+Math.random()*0.018);
  }
  animate(seconds) {
    const g=this.graphics;g.clear();
    const color=Number.parseInt(this.data.highlightColor.slice(1),16);
    for(const p of this.particles) {
      p.age+=seconds;if(p.age>=p.life)this.reset(p);
      const t=p.age/p.life,spread=Math.sin(t*Math.PI)*this.gridSize*0.15;
      const x=p.x+Math.cos(p.angle)*spread,y=p.y+Math.sin(p.angle)*spread;
      const size=p.size*(1-t*0.6),alpha=Math.sin(t*Math.PI);
      g.beginFill(color,alpha*0.16);g.drawCircle(x,y,size*2.8);g.endFill();
      g.beginFill(color,alpha);g.drawCircle(x,y,size);g.endFill();
    }
  }
  destroy(){this.particles=[];this.root.destroy({children:true});}
}
