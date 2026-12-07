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
  constructor(texture) { super();this.texture=texture;this.tint=0xffffff; }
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
const {InsectsBehavior}=await import('../scripts/behaviors/insects-behavior.js');
const {InsectsVisual}=await import('../scripts/visuals/insects-visual.js');
const {INSECT_SPECIES,allocatePopulation}=await import('../scripts/visuals/insects/species.js');
const defaults=()=>Object.fromEntries(Object.entries(InsectsBehavior.defineSchema()).map(([key,field])=>[key,field.options.initial]));
const flush=()=>new Promise(resolve=>setImmediate(resolve));
let samples=0;
const tree={area:37500,sampleInterior:()=>({x:20+(samples++%30),y:25}),
  testPoint:({x,y})=>x>=0&&x<=200&&y>=0&&y<=200&&!(x>75&&x<125&&y>75&&y<125)};
const region={document:{elevation:{bottom:0},polygonTree:tree}};

test('ten species load independently with natural colors and no surface',async()=>{
  const config=defaults();
  const visual=new InsectsVisual(region,{system:config});visual.mount(canvas.primary);await flush();
  assert.equal(INSECT_SPECIES.length,10);assert.equal(loads,4);
  assert.equal(visual.container.children.length,0);
  assert.ok(visual.groups.every(g=>!g.root.mask));
  assert.equal(visual.groups.filter(g=>g.particles.length).length,4);
  const first=visual.groups[0].particles[0].sprite;
  for(const {id} of INSECT_SPECIES)config[id+'Enabled']=true;
  visual.update({system:config});await flush();
  assert.equal(loads,10);assert.equal(visual.groups[0].particles[0].sprite,first);
  assert.ok(visual.groups.every(g=>g.particles.length>0));
  assert.ok(visual.groups.flatMap(g=>g.particles).every(p=>tree.testPoint(p)&&p.sprite.tint===0xffffff));
  config.color='#ff0000';config.particlesAboveTokens=true;
  visual.update({system:config});
  assert.equal(first.tint,0xffffff);assert.equal(visual.particlesRoot.sortLayer,701);
  config.spidersEnabled=false;visual.update({system:config});
  assert.equal(visual.groups[0].particles.length,0);
  visual.destroy();visual.destroy();
  assert.equal(tickers.size,0);assert.equal(canvas.primary.children.length,0);
});

test('density cap is proportional and excludes disabled or zero-density species',()=>{
  const config=defaults();config.maxParticles=101;
  for(const {id} of INSECT_SPECIES){config[id+'Enabled']=true;config[id+'Density']=10;}
  config.spidersEnabled=false;config.antsDensity=0;
  const counts=allocatePopulation(config,100000000,100);
  assert.equal(counts.reduce((a,b)=>a+b,0),101);
  assert.equal(counts[0],0);assert.equal(counts[5],0);
  assert.ok(counts.filter(n=>n).every(n=>n===12||n===13));
  assert.deepEqual(allocatePopulation(config,0,100),Array(10).fill(0));
});

test('boundary and hole exits fade, terminate and respawn inside; lifetime also expires',async()=>{
  const config=defaults(),visual=new InsectsVisual(region,{system:config});visual.mount(canvas.primary);await flush();
  const group=visual.groups[0],p=group.particles[0],sprite=p.sprite;
  for(const [x,y] of [[199.9,50],[74.9,100]]){
    p.x=x;p.y=y;p.heading=p.target=0;p.turn=10;p.speed=20;p.age=1;p.life=20;p.escape=null;
    group.animate(0.05);
    assert.equal(p.escape,0.05);assert.ok(!tree.testPoint(p));assert.ok(p.sprite.alpha>0&&p.sprite.alpha<1);
    group.animate(0.6);
    assert.equal(p.escape,null);assert.ok(tree.testPoint(p));assert.equal(p.sprite.alpha,0);assert.equal(p.sprite,sprite);
  }
  p.age=p.life-0.01;group.animate(0.02);assert.equal(p.age,0);assert.ok(tree.testPoint(p));
  config.escapeDuration=0;visual.update({system:config});
  p.x=199.9;p.y=50;p.heading=p.target=0;p.turn=10;p.speed=20;p.age=1;p.life=20;
  group.animate(0.05);assert.equal(p.escape,null);assert.equal(p.age,0);assert.ok(tree.testPoint(p));
  visual.destroy();
});

test('animation changes frames and motion, sizes are bounded and populations remain capped',async()=>{
  const config={...defaults(),maxParticles:50};
  const visual=new InsectsVisual(region,{system:config});visual.mount(canvas.primary);await flush();
  assert.equal(visual.groups.reduce((n,g)=>n+g.particles.length,0),50);
  const group=visual.groups[0],p=group.particles[0];
  p.x=25;p.y=25;p.age=1;p.life=20;p.phase=0;p.fps=10;p.heading=p.target=0;p.turn=10;
  const texture=p.sprite.texture;
  group.animate(0.1);assert.ok(p.x>25);assert.notEqual(p.sprite.texture,texture);
  for(const g of visual.groups)for(const p of g.particles){
    assert.ok(p.sprite.width>=config[g.species.id+'MinSize']);
    assert.ok(p.sprite.width<=config[g.species.id+'MaxSize']);
  }
  const sprite=p.sprite;config.spidersDensity=100;visual.update({system:config});
  assert.equal(visual.groups.reduce((n,g)=>n+g.particles.length,0),50);
  assert.equal(group.particles[0].sprite,sprite);
  config.spidersMinSize=config.spidersMaxSize=40;visual.update({system:config});
  assert.ok(group.particles.every(p=>p.sprite.width===40));
  assert.equal(group.particles[0].sprite,sprite);
  visual.destroy();
});

test('pending atlas loads cannot revive disabled or destroyed swarms',async()=>{
  const original=PIXI.Assets.load;const pending=new Map();
  PIXI.Assets.load=path=>new Promise(resolve=>pending.set(path,resolve));
  const config=defaults();config.spidersTexture='pending-spiders.png';
  const visual=new InsectsVisual(region,{system:config});visual.mount(canvas.primary);
  config.spidersEnabled=false;visual.update({system:config});
  pending.get('pending-spiders.png')({width:1024,height:1024,baseTexture:{}});await flush();
  assert.equal(visual.groups[0].particles.length,0);
  config.spidersEnabled=true;config.spidersTexture='destroyed-spiders.png';visual.update({system:config});
  const group=visual.groups[0];visual.destroy();
  pending.get('destroyed-spiders.png')({width:1024,height:1024,baseTexture:{}});await flush();
  assert.equal(group.particles.length,0);assert.equal(tickers.size,0);assert.equal(canvas.primary.children.length,0);
  PIXI.Assets.load=original;
});

test('individuals of one species vary in size and resample size on respawn',async()=>{
  const config={...defaults(),spidersMinSize:10,spidersMaxSize:30};
  const visual=new InsectsVisual(region,{system:config});visual.mount(canvas.primary);await flush();
  const group=visual.groups[0],p=group.particles[0];
  assert.ok(new Set(group.particles.map(p=>p.sprite.width)).size>1);
  assert.ok(group.particles.every(p=>p.sprite.width>=10&&p.sprite.width<=30));
  const original=Math.random;
  try {
    Math.random=()=>0.1;
    p.age=p.life;group.animate(0.01);
    assert.equal(p.sprite.width,12);assert.equal(p.sprite.height,12);
    const size=p.sprite.width;
    group.animate(0.1);assert.equal(p.sprite.width,size);
    Math.random=()=>0.9;
    p.age=p.life;group.animate(0.01);
    assert.equal(p.sprite.width,28);assert.equal(p.sprite.height,28);
  } finally {Math.random=original;visual.destroy();}
});

test('joint validation rejects inverted lifetime and species size ranges',()=>{
  assert.doesNotThrow(()=>InsectsBehavior.validateJoint(defaults()));
  assert.throws(()=>InsectsBehavior.validateJoint({...defaults(),minLife:30,maxLife:10}),/InvalidLife/);
  for(const {id} of INSECT_SPECIES)assert.throws(()=>InsectsBehavior.validateJoint({...defaults(),[id+'MinSize']:100,[id+'MaxSize']:10}),/InvalidSizes/);
});
