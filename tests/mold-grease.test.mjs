import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Texture{static WHITE={};static fromBuffer(data,width,height){return new this(data,width,height);}constructor(data,width,height){this.baseTexture={data,width,height};}destroy(){this.destroyed=true;}}
let loads=0;globalThis.PIXI={Container,Texture,Assets:{load:()=>loads++},ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0}};
class Field{constructor(options){this.options=options;}}
class RegionShader{static get defaultUniforms(){return {};}}
class RegionMesh extends Container{constructor(region,Shader){super();this.shader={uniforms:Shader.defaultUniforms};}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},placeables:{regions:{RegionMesh}},rendering:{shaders:{RegionShader}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field},regionBehaviors:{RegionBehaviorType:class{}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
let decodeOptions,baseOptions;let release;globalThis.fetch=()=>new Promise(resolve=>{release=()=>resolve({ok:true,blob:async()=>({})});});
globalThis.createImageBitmap=async(blob,options)=>{decodeOptions=options;return {width:2048,height:1024};};
PIXI.BaseTexture=class{constructor(bitmap,options){this.bitmap=bitmap;this.options=options;baseOptions=options;}};
PIXI.MIPMAP_MODES.ON=1;PIXI.WRAP_MODES={CLAMP:33071};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};

const {MoldBehavior}=await import('../scripts/behaviors/mold-behavior.js');
const {GreaseBehavior}=await import('../scripts/behaviors/grease-behavior.js');
const {MoldVisual}=await import('../scripts/visuals/mold-visual.js');
const {GreaseVisual}=await import('../scripts/visuals/grease-visual.js');
const defaults=Model=>Object.fromEntries(Object.entries(Model.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const tree={bounds:{x:0,y:0,width:400,height:400},testPoint:p=>p.x>0&&p.x<400&&p.y>0&&p.y<400&&!(p.x>150&&p.x<250&&p.y>150&&p.y<250)};
const region={document:{elevation:{bottom:7},polygonTree:tree}};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('shared raw mold atlas never resurrects a destroyed visual; active copies retain independent owned boundaries',async()=>{
 const dead=new MoldVisual(region,{system:defaults(MoldBehavior)}),live=new MoldVisual(region,{system:defaults(MoldBehavior)});
 dead.mount(canvas.primary);live.mount(canvas.primary);const discarded=dead.container,field=dead.boundaryTexture;dead.destroy();assert.ok(field.destroyed);assert.equal(live.container.visible,false);
 release();await flush();assert.equal(dead.container,null);assert.equal(discarded.destroyed,true);assert.equal(live.container.visible,true);
 assert.deepEqual(decodeOptions,{premultiplyAlpha:'none',colorSpaceConversion:'none'});assert.equal(baseOptions.alphaMode,0);
 const mesh=live.container,owned=live.boundaryTexture,shared=mesh.shader.uniforms.uAtlas;
 assert.equal(live.surfaceRoot.sortLayer,699);assert.equal(live.surfaceRoot.elevation,7);assert.equal(ticks.size,0);
 const d=live.config;d.centerColor='#abcdef';d.seed=2147483647;d.detail=0;d.feather=0;live.update({system:d});
 assert.equal(live.container,mesh);assert.equal(live.boundaryTexture,owned);assert.equal(mesh.shader.uniforms.uSeed,2147483647);assert.equal(mesh.shader.uniforms.uDetail,0);assert.ok(mesh.shader.uniforms.uFeather>0);
 d.coverage=0;live.update({system:d});assert.equal(mesh.visible,false);live.destroy();live.destroy();assert.ok(owned.destroyed);assert.ok(!shared.destroyed);assert.equal(canvas.primary.children.length,0);
});
test('grease owns one soft boundary, pauses/resumes without rebuilding or phase jumps, and has no invisible ticker',()=>{
 const d=defaults(GreaseBehavior),v=new GreaseVisual(region,{system:d});v.mount(canvas.primary);assert.equal(v.surfaceRoot.sortLayer,699);assert.equal(ticks.size,1);
 const mesh=v.container,field=v.boundaryTexture;v.animate(100);assert.ok(v.time>0);const phase=v.time;d.speed=0;v.update({system:d});v.animate(100);assert.equal(v.time,phase);assert.equal(ticks.size,0);
 d.baseColor='#123456';d.iridescence=true;d.feather=0;v.update({system:d});assert.equal(mesh.shader.uniforms.uIridescence,1);assert.ok(mesh.shader.uniforms.uFeather>0);assert.equal(v.container,mesh);assert.equal(v.boundaryTexture,field);
 d.speed=.1;v.update({system:d});assert.equal(v.time,phase);assert.equal(ticks.size,1);v.time=Math.PI*2-.001;v.animate(100);assert.ok(v.time<1);
 for(const field of ['opacity','coverage','relief']){const saved=d[field];d[field]=0;v.update({system:d});assert.equal(ticks.size,0);d[field]=saved;v.update({system:d});assert.equal(ticks.size,1);}
 v.destroy();v.destroy();assert.ok(field.destroyed);assert.equal(ticks.size,0);assert.equal(canvas.primary.children.length,0);
});
test('native scrollable configurations resolve all controls/help in both languages and both styles are public',async()=>{
 const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');
 for(const [name,Model]of [['Mold',MoldBehavior],['Grease',GreaseBehavior]]){
  const slug=name.toLowerCase(),Config=(await import(`../scripts/sheets/${slug}-config.js`))[name+'Config'];
  const sheet=new Config();sheet.document={type:'visual-regions.'+slug,system:{toObject:()=>defaults(Model),schema:{fields:Model.defineSchema()}}};
  const c=await sheet._prepareContext({});assert.equal(c.showSurfaceControls,false);assert.ok(Config.PARTS.form.classes.includes('scrollable'));
  assert.ok(!('surfaceAboveTokens'in defaults(Model)));assert.ok(!('particlesAboveTokens'in defaults(Model)));
  const template=await readFile(new URL(`../templates/visuals/${slug}.hbs`,import.meta.url),'utf8');
  const keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of [...c.controls,...c.colors])keys.push(row.label,row.hint);
  for(const lang of ['en','it']){const data=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let value=data;for(const part of key.split('.'))value=value?.[part];assert.equal(typeof value,'string',lang+': '+key);}}
  assert.ok(hooks.includes(`model: ${name}Behavior, visual: ${name}Visual, sheet: ${name}Config, developerOnly: false`));
 }
 const atlas=await readFile(new URL('../assets/mold/mold-material.png',import.meta.url));assert.equal(atlas.readUInt32BE(16),2048);assert.equal(atlas.readUInt32BE(20),1024);assert.equal(atlas[25],6);
});
