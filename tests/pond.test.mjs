import test from 'node:test';
import assert from 'node:assert/strict';
class Container {
  children=[];alpha=1;
  addChild(child) { this.children.push(child);child.parent=this;return child; }
  sortChildren() { this.children.sort((a,b)=>(a.elevation??0)-(b.elevation??0)||(a.sortLayer??0)-(b.sortLayer??0)||(a.sort??0)-(b.sort??0)); }
  destroy() {
    for(const c of [...this.children]) c.destroy();
    if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);
    this.destroyed=true;
  }
}
class Sprite extends Container {
  constructor(texture) { super();this.texture=texture; }
  anchor={set(x,y=x) {this.x=x;this.y=y;}};
  position={set(x,y) { this.x=x;this.y=y; }};
}
class Graphics extends Container {beginFill(){return this;}endFill(){return this;}}
let loads=0;
globalThis.PIXI={Container,Sprite,Graphics,
  Rectangle:class {constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}},
  SCALE_MODES:{LINEAR:1},
  Texture:class {
    static WHITE={};
    constructor(baseTexture,frame){Object.assign(this,{baseTexture,frame});}
    static fromBuffer(data,width,height){return new this({data,width,height},{});}
    destroy(){this.destroyed=true;}
  },
  Assets:{load:async()=>{loads++;return {width:1024,height:1024,baseTexture:{}};}}
};
class Field {constructor(options){this.options=options;}}
globalThis.foundry={
  data:{fields:{StringField:Field,NumberField:Field,BooleanField:Field,FilePathField:Field},regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},
  canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},
    rendering:{shaders:{RegionShader:class{static get defaultUniforms(){return {};}}}},
    placeables:{regions:{RegionMesh:class extends Container {
      constructor(region,Shader) {super();this.region=region;this.shader={uniforms:Shader.defaultUniforms};}
    }}}
  }
};
globalThis.game={i18n:{localize:key=>key,format:key=>key}};
const tickers=new Set();
globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:fn=>tickers.add(fn),remove:fn=>tickers.delete(fn)}}};
const {PondBehavior}=await import('../scripts/behaviors/pond-behavior.js');
const {PondVisual}=await import('../scripts/visuals/pond-visual.js');
const {POND_GROUPS}=await import('../scripts/visuals/pond/groups.js');
const {measurePerimeter,scatterPerimeter}=await import('../scripts/core/perimeter-scatter.js');
const outer=[{x:0,y:0},{x:200,y:0},{x:200,y:200},{x:0,y:200}];
const hole=[{x:75,y:75},{x:125,y:75},{x:125,y:125},{x:75,y:125}];
const vertices=[];
for(const [x,y,w,h] of [[0,0,200,75],[0,125,200,75],[0,75,75,50],[125,75,75,50]])
  vertices.push(x,y,x+w,y,x,y+h,x+w,y,x+w,y+h,x,y+h);
const tree={bounds:{x:0,y:0,width:200,height:200},
  triangulation:{vertices,indices:Array.from({length:vertices.length/2},(_,i)=>i)},area:37500,*[Symbol.iterator](){yield{path:null};yield{path:outer};yield{path:hole};},
  sampleInterior:()=>({x:25,y:25}),
  testPoint:({x,y})=>x>=0&&x<=200&&y>=0&&y<=200&&!(x>75&&x<125&&y>75&&y<125),
  drawShape(){}
};
const region={document:{elevation:{bottom:0},polygonTree:tree}};
const defaults=()=>Object.fromEntries(Object.entries(PondBehavior.defineSchema()).map(([key,field])=>[key,field.options.initial]));
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('perimeter scatter includes holes and distributes by arclength without clustering',()=>{
  const boundary=measurePerimeter(tree);
  assert.equal(boundary.length,1000);
  const points=scatterPerimeter(boundary,10,()=>0.5);
  assert.equal(points.length,10);
  assert.deepEqual(points[0],{x:50,y:0,angle:0});
  assert.deepEqual(points[8],{x:125,y:75,angle:Math.PI/2});
  assert.equal(scatterPerimeter({length:0},10).length,0);
});

test('pond loads no optional assets until enabled; all groups configure independently',async()=>{
  const config=defaults(),visual=new PondVisual(region,{system:config});
  visual.mount(canvas.primary);
  assert.equal(loads,1);
  assert.equal(visual.surface.alpha,config.opacity);
  assert.equal(visual.particlesContainer.alpha,1);
  for(const group of Object.values(visual.groups))assert.equal(group.particles.length,0);
  assert.ok(visual.container.children.indexOf(visual.groups.fish.root)<visual.container.children.indexOf(visual.surface));
  assert.ok(visual.groups.fish.layer.mask);
  assert.ok(visual.groups.insects.layer.mask);
  assert.ok(visual.groups.wavelets.layer.mask);
  assert.ok(visual.groups.waterRings.layer.mask);
  assert.equal(visual.groups.shore.layer.mask,undefined);
  assert.equal(visual.groups.plants.layer.mask,undefined);
  for(const {id} of POND_GROUPS)config[id+'Enabled']=true;
  visual.update({system:config});await flush();
  assert.equal(loads,8);
  assert.equal(visual.groups.fish.particles.length,2);
  assert.equal(visual.groups.insects.particles.length,3);
  assert.equal(visual.groups.plants.particles.length,7);
  assert.equal(visual.groups.typha.particles.length,4);
  assert.equal(visual.groups.typha.particles[0].sprite.tint,0xffffff);
  assert.equal(visual.groups.shore.particles.length,25);
  assert.equal(visual.groups.waterRings.particles.length,4);
  assert.ok(visual.groups.wavelets.particles.length>0);
  assert.ok(visual.groups.wavelets.particles.every(p=>tree.testPoint(p)));
  const stones=visual.groups.shore.particles.map(p=>({sprite:p.sprite,x:p.x,y:p.y,rotation:p.sprite.rotation,texture:p.sprite.texture}));
  const fish=visual.groups.fish.particles[0];
  const fishStart={x:fish.x,y:fish.y};
  const plant=visual.groups.plants.particles[0];
  const plantStart={x:plant.x,y:plant.y,rotation:plant.sprite.rotation};
  assert.equal(plant.sprite.anchor.y,0.65);
  for(let i=0;i<100;i++)visual.animate(16);
  assert.ok(fish.x!==fishStart.x||fish.y!==fishStart.y);
  assert.ok(tree.testPoint(fish));
  assert.equal(plant.x,plantStart.x);assert.equal(plant.y,plantStart.y);
  assert.notEqual(plant.sprite.rotation,plantStart.rotation);
  stones.forEach((s,i)=>{
    const current=visual.groups.shore.particles[i];
    assert.equal(current.sprite,s.sprite);assert.equal(current.x,s.x);assert.equal(current.y,s.y);
    assert.equal(current.sprite.rotation,s.rotation);assert.equal(current.sprite.texture,s.texture);
    assert.equal(current.sprite.alpha,1);
  });
  const shoreFirst=visual.groups.shore.particles[0].sprite;
  config.shoreColor='#00ff00';config.waterSpeed=0.7;config.particlesAboveTokens=true;
  visual.update({system:config});
  assert.equal(visual.groups.shore.particles[0].sprite,shoreFirst);
  assert.equal(shoreFirst.tint,0x00ff00);
  config.fishEnabled=false;visual.update({system:config});
  assert.equal(visual.groups.fish.particles.length,0);
  assert.equal(visual.groups.shore.particles[0].sprite,shoreFirst);
  visual.destroy();visual.destroy();
  assert.equal(tickers.size,0);assert.equal(canvas.primary.children.length,0);
});

test('pond preserves water depth precedence for every token-order choice',()=>{
  for(const surfaceAboveTokens of [false,true])for(const particlesAboveTokens of [false,true]){
    const visual=new PondVisual(region,{system:{...defaults(),surfaceAboveTokens,particlesAboveTokens}});
    visual.mount(canvas.primary);
    assert.equal(visual.surfaceRoot.sortLayer,surfaceAboveTokens?701:699);
    assert.equal(visual.particlesRoot.sortLayer,(surfaceAboveTokens||particlesAboveTokens)?701:699);
    assert.ok(canvas.primary.children.indexOf(visual.particlesRoot)>canvas.primary.children.indexOf(visual.surfaceRoot));
    visual.destroy();
  }
});

test('each optional group validates min/max sizes independently',()=>{
  for(const {id} of POND_GROUPS){
    const data=defaults();data[id+'MinSize']=100;data[id+'MaxSize']=20;
    assert.throws(()=>PondBehavior.validateJoint(data),/InvalidSizes/);
  }
  assert.doesNotThrow(()=>PondBehavior.validateJoint(defaults()));
});

test('disabling a group or tearing down the pond ignores pending atlas loads',async()=>{
  const load=PIXI.Assets.load;let resolve;
  PIXI.Assets.load=()=>new Promise(done=>{resolve=done;});
  const config=defaults();config.shoreEnabled=true;config.shoreTexture='pending-stones.png';
  const visual=new PondVisual(region,{system:config});visual.mount(canvas.primary);
  config.shoreEnabled=false;visual.update({system:config});
  resolve({width:1024,height:1024,baseTexture:{}});await flush();
  assert.equal(visual.groups.shore.particles.length,0);
  visual.destroy();PIXI.Assets.load=load;
});

test('large densities are capped and an in-flight atlas cannot revive a destroyed group',async()=>{
  const config=defaults();config.fishEnabled=true;config.fishDensity=20;
  const largeRegion={document:{...region.document,polygonTree:{...tree,area:100000000}}};
  const visual=new PondVisual(largeRegion,{system:config});visual.mount(canvas.primary);await flush();
  assert.equal(visual.groups.fish.particles.length,256);
  visual.destroy();
  const load=PIXI.Assets.load;let resolve;
  PIXI.Assets.load=()=>new Promise(done=>{resolve=done;});
  config.fishTexture='destroyed-fish.png';
  const pending=new PondVisual(region,{system:config});pending.mount(canvas.primary);
  const group=pending.groups.fish;
  pending.destroy();
  resolve({width:1024,height:1024,baseTexture:{}});await flush();
  assert.equal(group.particles.length,0);
  assert.equal(canvas.primary.children.length,0);
  assert.equal(tickers.size,0);
  PIXI.Assets.load=load;
});


test('shore wavelets choose the interior normal for both outer and hole edges',async()=>{
  const {insetPerimeterPoint}=await import('../scripts/core/perimeter-scatter.js');
  assert.deepEqual(insetPerimeterPoint(tree,{x:50,y:0,angle:0},10),{x:50,y:10,angle:0});
  assert.deepEqual(insetPerimeterPoint(tree,{x:100,y:75,angle:0},10),{x:100,y:65,angle:Math.PI});
  const visual=new PondVisual(region,{system:{...defaults(),waveletsEnabled:true}});
  visual.mount(canvas.primary);await flush();
  for(const p of visual.groups.wavelets.particles){
    assert.ok(tree.testPoint(p));
    const angle=p.sprite.rotation/(Math.PI/2);
    assert.ok(Math.abs(angle-Math.round(angle))<1e-8);
  }
  visual.destroy();
});

test('scattered rings expand as independent events and respawn at another interior point',async()=>{
  const sample=tree.sampleInterior;let n=0;
  tree.sampleInterior=()=>({x:20+(++n),y:25});
  const visual=new PondVisual(region,{system:{...defaults(),waterRingsEnabled:true}});
  visual.mount(canvas.primary);await flush();
  const group=visual.groups.waterRings,p=group.particles[0],x=p.x;
  p.age=0;group.animate(0.4);
  assert.ok(p.sprite.alpha>0);
  assert.notEqual(p.sprite.texture,group.frames[0]);
  group.animate(p.duration);
  assert.equal(p.sprite.alpha,0);
  assert.notEqual(p.x,x);assert.ok(tree.testPoint(p));
  visual.destroy();tree.sampleInterior=sample;
});

test('background loads are guarded against switching, disabling and teardown',async()=>{
  const load=PIXI.Assets.load,pending=new Map();
  PIXI.Assets.load=path=>new Promise(resolve=>pending.set(path,resolve));
  const config={...defaults(),waterTexture:'bed-A.png'},visual=new PondVisual(region,{system:config});
  visual.mount(canvas.primary);
  assert.equal(visual.surface.shader.uniforms.uUseWaterTexture,false);
  visual.update({system:{...config,waterTexture:'bed-B.png'}});
  pending.get('bed-A.png')({id:'A'});await flush();
  assert.equal(visual.surface.shader.uniforms.uUseWaterTexture,false);
  const b={id:'B'};pending.get('bed-B.png')(b);await flush();
  assert.equal(visual.surface.shader.uniforms.uWaterTexture,b);
  assert.equal(visual.surface.shader.uniforms.uUseWaterTexture,true);
  visual.update({system:{...config,waterTextureEnabled:false}});
  assert.equal(visual.surface.shader.uniforms.uUseWaterTexture,false);
  visual.update({system:{...config,waterTexture:'bed-C.png'}});
  const uniforms=visual.surface.shader.uniforms;
  visual.destroy();pending.get('bed-C.png')({id:'C'});await flush();
  assert.equal(uniforms.uUseWaterTexture,false);
  assert.equal(canvas.primary.children.length,0);
  PIXI.Assets.load=load;
});

test('material controls are independent from particle settings',()=>{
  const config={...defaults(),waterTextureEnabled:false,causticsEnabled:false,waterDistortion:0.8,waterTextureScale:3};
  const visual=new PondVisual(region,{system:config});visual.mount(canvas.primary);
  assert.equal(visual.surface.shader.uniforms.uCaustics,0);
  assert.equal(visual.surface.shader.uniforms.uDistortion,0.8);
  assert.equal(visual.surface.shader.uniforms.uTextureScale,3);
  visual.update({system:{...config,causticsEnabled:true,causticsStrength:0.6}});
  assert.equal(visual.surface.shader.uniforms.uCaustics,0.6);
  assert.ok(Object.values(visual.groups).every(g=>!g.particles.length));
  visual.destroy();
});
