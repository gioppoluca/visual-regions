import { MODULE_ID,reportError } from "../../common.js";
import { loadSpriteAtlas } from "../../core/sprite-atlas.js";
import { scatterFire,MAX_FLAMES } from "./layout.js";
import { FLAME_VERTEX,FLAME_FRAGMENT } from "./fire-shaders.js";
export const FIRE_ATLAS=`modules/${MODULE_ID}/assets/fire/fire-atlas.png`;
export const FIRE_ROWS=12,FIRE_FRAMES=16;
class FlameBatch {
 constructor(parent,frames){
  this.frames=frames;const texture=frames[0],base=texture.baseTexture;
  this.positions=new Float32Array(MAX_FLAMES*8);this.uvs=new Float32Array(MAX_FLAMES*8);this.nextUvs=new Float32Array(MAX_FLAMES*8);this.mixes=new Float32Array(MAX_FLAMES*4);
  const indices=new Uint16Array(MAX_FLAMES*6);for(let i=0;i<MAX_FLAMES;i++)indices.set([0,1,2,0,2,3].map(n=>n+i*4),i*6);
  this.geometry=new PIXI.Geometry().addAttribute("aVertexPosition",this.positions,2).addAttribute("aTextureCoord",this.uvs,2).addAttribute("aNextUv",this.nextUvs,2).addAttribute("aMix",this.mixes,1).addIndex(indices);
  this.atlas=new PIXI.Texture(base);
  this.material=new PIXI.MeshMaterial(texture,{program:PIXI.Program.from(FLAME_VERTEX,FLAME_FRAGMENT),uniforms:{uAtlas:this.atlas}});
  this.mesh=parent.addChild(new PIXI.Mesh(this.geometry,this.material));this.mesh.eventMode="none";
 }
 update(patches,d,uniforms){
  Object.assign(this.material.uniforms,uniforms);this.mesh.alpha=d.flameOpacity;this.mesh.visible=patches.length>0&&d.flameOpacity>0&&d.intensity>0;
  this.positions.fill(0);
  for(const [i,p]of patches.entries()){
   const frame=Math.floor(p.phase),mix=p.phase-frame,c=Math.cos(p.angle),s=Math.sin(p.angle);
   const a=this.frames[p.variant*FIRE_FRAMES+frame],b=this.frames[p.variant*FIRE_FRAMES+(frame+1)%FIRE_FRAMES],base=a.baseTexture;
   for(const [j,[x,y]]of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].entries()){
    const offset=i*8+j*2;
    this.positions.set([p.x+(x*c-y*s)*p.size,p.y+(x*s+y*c)*p.size],offset);
    this.uvs.set([(a.frame.x+(x+.5)*a.frame.width)/base.width,(a.frame.y+(y+.5)*a.frame.height)/base.height],offset);
    this.nextUvs.set([(b.frame.x+(x+.5)*b.frame.width)/base.width,(b.frame.y+(y+.5)*b.frame.height)/base.height],offset);this.mixes[i*4+j]=mix;
   }
  }
  for(const name of ["aVertexPosition","aTextureCoord","aNextUv","aMix"])this.geometry.getBuffer(name).update();
  this.mesh.size=patches.length*6;
 }
 destroy(){this.mesh.destroy();this.material.destroy();this.atlas.destroy(false);}
}
export class FireFlames {
 constructor(lower,upper,tree,gridSize,field){Object.assign(this,{lowerRoot:lower,upperRoot:upper,tree,gridSize,field});this.generation=0;this.patches=[];}
 configure(d,uniforms){
  this.data=d;this.uniforms=uniforms;
  const key=JSON.stringify([d.flamesEnabled,d.flameDensity,d.minSize,d.maxSize,d.seed,d.feather]);
  if(key!==this.layoutKey){this.layoutKey=key;this.patches=scatterFire(this.tree,this.gridSize,d,this.field);}
  const enabled=this.patches.length>0;
  if(enabled!==this.enabled){
   this.enabled=enabled;const generation=++this.generation;this.clear();
   if(enabled)loadSpriteAtlas(FIRE_ATLAS,FIRE_ROWS).then(frames=>{
    if(generation!==this.generation)return;
    this.lower=new FlameBatch(this.lowerRoot,frames);this.upper=new FlameBatch(this.upperRoot,frames);this.update();
   }).catch(error=>{if(generation===this.generation)reportError(error,"Loading fire atlas");});
  }
  const exact=enabled&&d.overflow===0;
  if(exact&&!this.masks){
   this.masks=[this.lowerRoot,this.upperRoot].map(root=>{const mask=root.parent.addChild(new PIXI.Graphics());mask.beginFill(0xffffff);this.tree.drawShape(mask);mask.endFill();return mask;});
  }
  if(this.masks)for(const [i,root]of [this.lowerRoot,this.upperRoot].entries()){root.mask=exact?this.masks[i]:null;this.masks[i].visible=exact;}
  this.update();
 }
 update(){
  if(!this.lower)return;const d=this.data;
  this.lower.update(this.patches.filter(p=>p.rank>=d.upperFraction),d,this.uniforms);
  this.upper.update(this.patches.filter(p=>p.rank<d.upperFraction),d,this.uniforms);
 }
 animate(seconds){for(const p of this.patches)p.phase=(p.phase+seconds*this.data.speed*10*p.rate)%FIRE_FRAMES;this.update();}
 clear(){this.lower?.destroy();this.upper?.destroy();this.lower=this.upper=null;}
 destroy(){++this.generation;this.clear();this.lowerRoot.mask=this.upperRoot.mask=null;for(const mask of this.masks??[])mask.destroy();this.masks=null;this.patches=[];}
}
