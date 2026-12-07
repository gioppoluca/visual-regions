import { loadSpriteAtlas } from "../../core/sprite-atlas.js";
import { SMOKE_ATLAS,reportError } from "../../common.js";
import { SMOKE_BANK_VERTEX,SMOKE_BANK_FRAGMENT } from "./smoke-shaders.js";
function randomStream(seed){let state=seed>>>0;return ()=>{state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export class SmokeBanks {
  constructor(root,tree,layer){Object.assign(this,{root,tree,layer});this.generation=0;this.particles=[];}
  configure(d,uniforms){
    this.data=d;this.uniforms=uniforms;this.updateUniforms();
    const enabled=d.banksEnabled&&d.density>0&&(this.layer?d.upperOpacity:d.lowerOpacity)>0;
    const key=JSON.stringify([enabled,d.density,d.minSize,d.maxSize,d.seed,d.texture,d.atlasRows]);
    if(key===this.key)return;this.key=key;const generation=++this.generation;this.clear();
    const mean=(d.minSize*d.minSize+d.minSize*d.maxSize+d.maxSize*d.maxSize)/3/10000;
    const count=enabled?Math.min(256,Math.max(1,Math.round(this.tree.area/(canvas.grid.size**2)*d.density*0.5/mean))):0;
    if(!count)return;
    this.random=randomStream(d.seed^(this.layer?0x9e3779b9:0));
    loadSpriteAtlas(d.texture||SMOKE_ATLAS,d.atlasRows).then(frames=>{
      if(generation!==this.generation)return;
      this.frames=frames;this.particles=Array.from({length:count},()=>{const p={};this.spawn(p,true);return p;});
      const positions=new Float32Array(count*8),locals=new Float32Array(count*8),variants=new Float32Array(count*4),opacity=new Float32Array(count*4),indices=new Uint16Array(count*6);
      for(let i=0;i<count;i++){locals.set([-1,-1,1,-1,1,1,-1,1],i*8);indices.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6);}
      const geometry=new PIXI.Geometry().addAttribute("aVertexPosition",positions,2).addAttribute("aLocal",locals,2)
        .addAttribute("aVariant",variants,1).addAttribute("aOpacity",opacity,1).addIndex(indices);
      const base=frames[0].baseTexture;
      this.material=new PIXI.MeshMaterial(frames[0],{program:PIXI.Program.from(SMOKE_BANK_VERTEX,SMOKE_BANK_FRAGMENT),
        uniforms:{...this.uniforms,uAtlas:frames[0],uTexel:[1/base.width,1/base.height],uCellSize:[0.25,1/d.atlasRows]}});
      this.mesh=this.root.addChild(new PIXI.Mesh(geometry,this.material));this.mesh.eventMode="none";this.writeGeometry();
    }).catch(error=>{if(generation===this.generation)reportError(error,"Loading smoke banks");});
  }
  spawn(p,initial=false){
    const random=this.random,b=this.tree.bounds,d=this.data;let point=null;
    for(let i=0;i<32;i++){const candidate={x:b.x+random()*b.width,y:b.y+random()*b.height};if(this.tree.testPoint(candidate)){point=candidate;break;}}
    p.active=Boolean(point);Object.assign(p,point??{x:b.x,y:b.y});
    p.size=(d.minSize+random()*(d.maxSize-d.minSize))*canvas.grid.size/100*(this.layer?1.15:0.9);
    p.angle=random()*Math.PI*2;p.variant=Math.floor(random()*4*d.atlasRows);
    p.life=0.8+random()*0.8;p.age=initial||d.evolution===0?random()*p.life*0.8:0;p.phase=random()*Math.PI*2;p.fade=initial?1:0;
  }
  animate(seconds){
    const d=this.data,a=d.direction*Math.PI/180,travel=seconds*d.speed*canvas.grid.size;
    for(const p of this.particles){
      p.age+=seconds*d.evolution;
      if(d.speed>0||d.evolution>0)p.fade=Math.min(1,p.fade+seconds/1.5);
      const curl=seconds*d.evolution*d.turbulence*canvas.grid.size*0.18;
      p.x+=Math.cos(a)*travel+Math.cos(p.phase+p.age*4)*curl;p.y+=Math.sin(a)*travel+Math.sin(p.phase+p.age*3)*curl;
      if(!p.active||p.age>=p.life||!this.tree.testPoint(p))this.spawn(p);
    }
    if(this.mesh)this.writeGeometry();
  }
  writeGeometry(){
    const geometry=this.mesh.geometry,positions=geometry.getBuffer("aVertexPosition"),variants=geometry.getBuffer("aVariant"),opacity=geometry.getBuffer("aOpacity");
    for(const [i,p]of this.particles.entries()){
      const t=p.age/p.life,h=p.size*(0.75+0.5*t)*0.5,c=Math.cos(p.angle),s=Math.sin(p.angle);
      let j=i*8;for(const [x,y]of [[-1,-1],[1,-1],[1,1],[-1,1]]){positions.data[j++]=p.x+(x*c-y*s)*h;positions.data[j++]=p.y+(x*s+y*c)*h;}
      variants.data.fill(p.variant,i*4,i*4+4);opacity.data.fill(p.active?smooth(t/0.16)*smooth((1-t)/0.2)*smooth(p.fade):0,i*4,i*4+4);
    }
    positions.update();variants.update();opacity.update();
  }
  updateUniforms(){if(this.material)Object.assign(this.material.uniforms,this.uniforms);}
  clear(){this.mesh?.destroy({children:true});this.material?.destroy();this.mesh=this.material=null;this.particles=[];}
  destroy(){this.generation++;this.clear();this.key=null;}
}
