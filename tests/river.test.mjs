import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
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
class Graphics extends Container {
  position={set(x,y){this.x=x;this.y=y;}};
  commands=[];
  clear(){this.commands=[];return this;}
  lineStyle(){return this;}
  moveTo(...args){this.commands.push(args);return this;}
  lineTo(...args){this.commands.push(args);return this;}
  beginFill(){return this;}endFill(){return this;}
  drawCircle(...args){this.commands.push(args);return this;}
}
let loads=0;
globalThis.PIXI={Container,Sprite,Graphics,
  Rectangle:class {constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}},
  SCALE_MODES:{LINEAR:1,NEAREST:0},ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},MIPMAP_MODES:{OFF:0,ON:1},WRAP_MODES:{REPEAT:1},
  BaseTexture:class {constructor(bitmap,options){Object.assign(this,{bitmap,...options});}},
  Texture:class {
    static WHITE={};
    constructor(baseTexture,frame){Object.assign(this,{baseTexture,frame});}
    static fromBuffer(data,width,height){return new this({data,width,height},{});}
    destroy(){this.destroyed=true;}
  },
  Assets:{load:async()=>{loads++;return {width:1024,height:1024,baseTexture:{}};}}
};
globalThis.fetch=async()=>({ok:true,blob:async()=>({})});
globalThis.createImageBitmap=async()=>({width:512,height:512});
class Field {constructor(options){this.options=options;}}
globalThis.foundry={
  applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};} _processFormData(event,form,data){return data.object;}}}},
  data:{fields:{StringField:Field,NumberField:Field,BooleanField:Field,FilePathField:Field},regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},
  canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},
    rendering:{shaders:{RegionShader:class{static get defaultUniforms(){return {};}}}},
    placeables:{regions:{RegionMesh:class extends Container {
      constructor(region,Shader) {super();this.region=region;this.shader={uniforms:Shader.defaultUniforms};}
    }}}
  }
};
let developer=false;
globalThis.game={i18n:{localize:key=>key,format:key=>key},user:{isGM:true},settings:{get:()=>developer}};
const tickers=new Set();
globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:fn=>tickers.add(fn),remove:fn=>tickers.delete(fn)}}};
const {RiverBehavior}=await import('../scripts/behaviors/river-behavior.js');
const {RiverVisual}=await import('../scripts/visuals/river-visual.js');
const {RiverConfig}=await import('../scripts/sheets/river-config.js');
const {RIVER_BED_TEXTURE}=await import('../scripts/common.js');
const path=[{x:0,y:0},{x:500,y:0},{x:500,y:120},{x:0,y:120}];
const tree={bounds:{x:0,y:0,width:500,height:120},area:60000,*[Symbol.iterator](){yield{path};},
  testPoint:p=>p.x>=0&&p.x<=500&&p.y>=0&&p.y<=120,sampleInterior:()=>({x:250,y:60}),drawShape(){}};
const region={document:{elevation:{bottom:0},polygonTree:tree}};
const defaults=()=>Object.fromEntries(Object.entries(RiverBehavior.defineSchema()).map(([key,field])=>[key,field.options.initial]));
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('river reuses the common geometry and preserves phase on speed/direction and material updates',async()=>{
  const data=defaults(),visual=new RiverVisual(region,{system:data});visual.mount(canvas.primary);await flush();
  assert.equal(visual.surface.shader.uniforms.uUseBedTexture,false);
  assert.equal(visual.surface.shader.uniforms.uBedTextureScale,3);
  assert.equal(data.bedTexture,RIVER_BED_TEXTURE);assert.equal(visual.surface.shader.uniforms.uSurfaceReady,true);assert.equal(visual.groups.foam,undefined);
  const geometry=visual.geometry,texture=visual.flowTexture;
  visual.animate(100);assert.ok(Math.abs(visual.travel-0.045)<1e-10);
  data.reverseFlow=true;data.flowSpeed=0.2;data.rippleStrength=1;visual.update({system:data});
  assert.ok(Math.abs(visual.travel-0.045)<1e-10);assert.equal(visual.geometry,geometry);assert.equal(visual.flowTexture,texture);
  visual.animate(100);assert.ok(Math.abs(visual.travel-0.025)<1e-10);
  data.flowSpeed=0;visual.update({system:data});visual.animate(100);assert.ok(Math.abs(visual.travel-0.025)<1e-10);
  data.inlet='right';visual.update({system:data});assert.equal(visual.geometry,geometry);assert.ok(texture.destroyed);
  const flow=visual.flowTexture;visual.destroy();visual.destroy();
  assert.ok(flow.destroyed);assert.equal(canvas.primary.children.length,0);assert.equal(tickers.size,0);
});

test('natural debris is optional, randomized and follows/reverses the current',async()=>{
 const data={...defaults(),leavesEnabled:true,leavesDensity:2},v=new RiverVisual(region,{system:data});v.mount(canvas.primary);await flush();const g=v.groups.leaves;assert.equal(g.particles.length,12);assert.ok(g.layer.mask);assert.ok(new Set(g.particles.map(p=>p.size)).size>1);
 const p=g.particles[0];p.x=100;p.y=60;p.age=1;p.life=20;v.animate(100);assert.ok(Math.abs(p.x-104.5)<.01);data.reverseFlow=true;v.update({system:data});v.animate(100);assert.ok(Math.abs(p.x-100)<.01);assert.equal(p.sprite.tint,0xffffff);
 data.leavesEnabled=false;v.update({system:data});assert.equal(g.particles.length,0);v.destroy();
});

test('debris population cap and Region containment remain in place',async()=>{
 const t={...tree,area:1e8,sampleInterior:()=>({x:50,y:60})},v=new RiverVisual({document:{...region.document,polygonTree:t}},{system:{...defaults(),leavesEnabled:true,leavesDensity:10}});v.mount(canvas.primary);await flush();assert.equal(v.groups.leaves.particles.length,256);assert.ok(v.groups.leaves.particles.every(p=>t.testPoint(p)));v.destroy();
});

test('riverbed loads are ignored after replacement, disabling and teardown',async()=>{
  const original=PIXI.Assets.load,pending=new Map();PIXI.Assets.load=path=>new Promise(resolve=>pending.set(path,resolve));
  const data={...defaults(),bedTextureEnabled:true,bedTexture:'A.png'},visual=new RiverVisual(region,{system:data});
  try {
    visual.mount(canvas.primary);data.bedTexture='B.png';visual.update({system:data});
    pending.get('A.png')({id:'A'});await flush();assert.equal(visual.surface.shader.uniforms.uUseBedTexture,false);
    const b={id:'B'};pending.get('B.png')(b);await flush();assert.equal(visual.surface.shader.uniforms.uBedTexture,b);
    data.bedTextureEnabled=false;visual.update({system:data});assert.equal(visual.surface.shader.uniforms.uUseBedTexture,false);
    data.bedTextureEnabled=true;data.bedTexture='C.png';visual.update({system:data});
    const u=visual.surface.shader.uniforms;visual.destroy();pending.get('C.png')({id:'C'});await flush();assert.equal(u.uUseBedTexture,false);
  } finally {visual.destroy();PIXI.Assets.load=original;}
});

test('debris remains above the surface and surface/particle token ordering is respected',()=>{
  for(const surfaceAboveTokens of [false,true])for(const particlesAboveTokens of [false,true]){
    const visual=new RiverVisual(region,{system:{...defaults(),bedTextureEnabled:false,surfaceAboveTokens,particlesAboveTokens}});
    visual.mount(canvas.primary);
    assert.equal(visual.surfaceRoot.sortLayer,surfaceAboveTokens?701:699);
    assert.equal(visual.particlesRoot.sortLayer,(surfaceAboveTokens||particlesAboveTokens)?701:699);
    visual.destroy();
  }
});

test('quality and inlet changes update particles without replacing unrelated material settings',async()=>{
  const data={...defaults(),bedTextureEnabled:false,leavesEnabled:true},visual=new RiverVisual(region,{system:data});visual.mount(canvas.primary);
  await flush();const geometry=visual.geometry,texture=visual.flowTexture,particle=visual.groups.leaves.particles[0];visual.animate(100);const travel=visual.travel;
  data.mappingQuality='standard';visual.update({system:data});
  assert.notEqual(visual.geometry,geometry);assert.ok(texture.destroyed);assert.equal(visual.travel,travel);
  assert.equal(visual.groups.leaves.particles[0],particle);assert.equal(visual.groups.leaves.field,visual.field);
  visual.destroy();
});

test('river form is scrollable, all controls/help resolve in English and Italian, sizes validate',async()=>{
  const sheet=new RiverConfig();sheet.document={type:'visual-regions.river',system:{toObject:defaults,schema:{fields:RiverBehavior.defineSchema()}}};
  const context=await sheet._prepareContext({});assert.equal(context.qualities.length,3);assert.equal(context.showCommonColor,false);
  assert.ok(RiverConfig.PARTS.form.classes.includes('scrollable'));
  const template=await readFile(new URL('../templates/visuals/river.hbs',import.meta.url),'utf8');
  const keys=[...template.matchAll(/"(VISUAL_REGIONS\.River\.[A-Za-z.]+)"/g)].map(m=>m[1]);
  for(const c of [...context.flowControls,...context.waterControls,...context.bedControls,...context.obstacleControls,...context.driftGroups.flatMap(g=>g.controls)])keys.push(c.label,c.hint);
  for(const g of context.driftGroups)keys.push(g.label,g.hint);
  for(const lang of ['en','it']){
    const data=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url),'utf8'));
    for(const key of keys){let v=data;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}
  }
  assert.doesNotThrow(()=>RiverBehavior.validateJoint(defaults()));
  assert.throws(()=>RiverBehavior.validateJoint({...defaults(),leavesMinSize:30,leavesMaxSize:10}),/InvalidSizes/);
});

test('river diagnostic overlay is available only to GMs in developer mode',()=>{
  const data={...defaults(),bedTextureEnabled:false,debugFlow:true},visual=new RiverVisual(region,{system:data});visual.mount(canvas.primary);
  assert.equal(visual.debug.commands.length,0);developer=true;visual.update({system:data});assert.ok(visual.debug.commands.length>0);
  game.user.isGM=false;visual.update({system:data});assert.equal(visual.debug.commands.length,0);
  game.user.isGM=true;developer=false;visual.destroy();
});


test('leaves and twigs keep natural-color still variants and independent populations',async()=>{
 const d={...defaults(),leavesEnabled:true,twigsEnabled:true,leavesDensity:1,twigsDensity:.5},v=new RiverVisual(region,{system:d});v.mount(canvas.primary);await flush();const {leaves,twigs}=v.groups;assert.deepEqual([leaves.particles.length,twigs.particles.length],[6,3]);
 const leaf=leaves.particles[0],twig=twigs.particles[0];leaf.age=1;leaf.life=50;twig.age=1;twig.life=50;const a=leaf.sprite.texture,b=twig.sprite.texture;v.animate(100);assert.equal(leaf.sprite.texture,a);assert.equal(twig.sprite.texture,b);assert.equal(leaf.sprite.tint,0xffffff);assert.equal(twig.sprite.tint,0xffffff);
 const size=leaf.size;leaves.reset(leaf);assert.notEqual(leaf.size,size);d.twigsEnabled=false;v.update({system:d});assert.equal(twigs.particles.length,0);assert.equal(leaves.particles[0],leaf);v.destroy();
});

test('pending sprite atlases cannot recreate disabled or destroyed groups',async()=>{
  const original=PIXI.Assets.load,pending=new Map();PIXI.Assets.load=path=>new Promise(resolve=>pending.set(path,resolve));
  const data={...defaults(),bedTextureEnabled:false,leavesEnabled:true,leavesTexture:'pending-leaf.png'};
  const visual=new RiverVisual(region,{system:data});
  const texture=()=>({width:1024,height:1024,baseTexture:{}});
  try {
    visual.mount(canvas.primary);const leaves=visual.groups.leaves;
    data.leavesTexture='new-leaf.png';visual.update({system:data});
    pending.get('pending-leaf.png')(texture());await flush();assert.equal(leaves.particles.length,0);
    data.leavesEnabled=false;visual.update({system:data});
    pending.get('new-leaf.png')(texture());await flush();assert.equal(leaves.particles.length,0);
    data.leavesEnabled=true;data.leavesTexture='destroy-leaf.png';visual.update({system:data});
    visual.destroy();pending.get('destroy-leaf.png')(texture());await flush();assert.equal(leaves.particles.length,0);
    assert.ok(leaves.root.destroyed);
  } finally {visual.destroy();PIXI.Assets.load=original;}
});


test('flow phases preserve speed/direction and wrap after a hundred bounded transport cycles',async()=>{
  const d={...defaults(),bedTextureEnabled:false},v=new RiverVisual(region,{system:d});v.mount(canvas.primary);await flush();
  v.animate(100);assert.ok(Math.abs(v.surface.shader.uniforms.uFlowPhase-.045/d.flowDistance)<1e-10);
  const phase=v.flowPhase();v.travel+=d.flowDistance*100;assert.ok(Math.abs(v.flowPhase()-phase)<1e-9);
  v.travel=-d.flowDistance*.25;assert.ok(Math.abs(v.flowPhase()-99.75)<1e-9);
  const geometry=v.geometry,flow=v.flowTexture;d.flowDistance=.4;d.bankSlowdown=.75;v.update({system:d});
  assert.equal(v.geometry,geometry);assert.equal(v.flowTexture,flow);assert.equal(v.surface.shader.uniforms.uFlowDistance,.4);assert.equal(v.surface.shader.uniforms.uBankSlowdown,.75);v.destroy();
});

test('optional drift groups share the surface bank slowdown and keep the same sprites',async()=>{
  const d={...defaults(),bedTextureEnabled:false,leavesEnabled:true,leavesDensity:1,bankSlowdown:.8},v=new RiverVisual(region,{system:d});v.mount(canvas.primary);await flush();
  const group=v.groups.leaves,p=group.particles[0];
  const center=group.velocity({x:250,y:60}),edge=group.velocity({x:250,y:.1});
  assert.ok(Math.hypot(edge.x,edge.y)<Math.hypot(center.x,center.y)*.3);
  d.bankSlowdown=0;v.update({system:d});assert.equal(group.particles[0],p);assert.ok(Math.abs(Math.hypot(...Object.values(group.velocity({x:250,y:.1})))-1)<1e-8);
  d.bankSlowdown=.8;d.bankWidth=0;v.update({system:d});assert.ok(Math.abs(Math.hypot(...Object.values(group.velocity({x:250,y:.1})))-1)<1e-8);v.destroy();
});

test('a normal-map load resolved after teardown cannot revive its old surface uniforms',async()=>{
  const v=new RiverVisual(region,{system:{...defaults(),bedTextureEnabled:false}});v.mount(canvas.primary);
  const uniforms=v.surface.shader.uniforms;v.destroy();await flush();assert.equal(uniforms.uSurfaceReady,false);
});


test('recommended defaults can be applied to an existing form without modifying its document',()=>{
 const d={...defaults(),rippleScale:.65,rippleStrength:.55,bedTextureEnabled:true},sheet=new RiverConfig(),fields={'system.rippleScale':{value:.65},'system.rippleStrength':{value:.55},'system.bedTextureEnabled':{checked:true}};sheet.document={system:{toObject:()=>d}};sheet.isEditable=true;sheet.form={elements:{namedItem:name=>fields[name]}};sheet.applyRecommendedDefaults();assert.equal(fields['system.rippleScale'].value,2);assert.equal(fields['system.rippleStrength'].value,.35);assert.equal(fields['system.bedTextureEnabled'].checked,false);assert.equal(d.bedTextureEnabled,true);
 assert.equal(defaults().rippleScale,2);assert.equal(defaults().rippleStrength,.35);assert.equal(defaults().bedTextureEnabled,false);assert.ok(!('foamParticlesEnabled'in defaults()));
});

test('manual origin coordinates validate against current Region geometry before submission',()=>{
 const sheet=new RiverConfig();sheet.document={parent:{polygonTree:tree},system:{toObject:defaults}};
 const good={system:{inlet:'custom',inletX:250,inletY:60}};assert.equal(sheet._processFormData(null,null,{object:good}),good);
 for(const [x,y]of [[0,60],[250,-1],[600,60]])assert.throws(()=>sheet._processFormData(null,null,{object:{system:{inlet:'custom',inletX:x,inletY:y}}}),/InvalidOrigin/);
});
