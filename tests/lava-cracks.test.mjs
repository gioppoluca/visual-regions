import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Field{constructor(options){this.options=options;}}
class RegionShader{static get defaultUniforms(){return {tintAlpha:[1,1,1,1]};}}
class RegionMesh extends Container{constructor(region,Shader){super();this.shader={uniforms:Shader.defaultUniforms};this.region=region;}}
globalThis.PIXI={Container};globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},placeables:{regions:{RegionMesh}},rendering:{shaders:{RegionShader}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field},regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};
const {LavaCracksBehavior}=await import('../scripts/behaviors/lava-cracks-behavior.js');const {LavaCracksVisual}=await import('../scripts/visuals/lava-cracks-visual.js');const {LavaCracksConfig}=await import('../scripts/sheets/lava-cracks-config.js');
const defaults=()=>Object.fromEntries(Object.entries(LavaCracksBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));const region={document:{elevation:{bottom:7},polygonTree:{}}};
test('schema and native form provide no token-order option and always mount below tokens',()=>{
 const d=defaults();assert.ok(!('surfaceAboveTokens'in d)&&!('particlesAboveTokens'in d));
 const v=new LavaCracksVisual(region,{system:{...d,surfaceAboveTokens:true,particlesAboveTokens:true}});v.mount(canvas.primary);assert.equal(v.surfaceRoot.sortLayer,699);assert.equal(v.surfaceRoot.elevation,7);assert.equal(v.particlesContainer,null);v.update(v.behavior);assert.equal(v.surfaceRoot.sortLayer,699);v.destroy();assert.equal(ticks.size,0);
});
test('all edits update native surface uniforms without recreating geometry, including full 31-bit seed',()=>{
 const d=defaults(),v=new LavaCracksVisual(region,{system:d});v.mount(canvas.primary);const mesh=v.container,u=mesh.shader.uniforms;
 Object.assign(d,{cellSize:2,crackWidth:.15,irregularity:1.1,seed:2147483647,depth:.9,lightAngle:90,coldColor:'#110000',hotColor:'#ffffff',turbulence:1.5,glow:1.8,opacity:.6});v.update({system:d});
 assert.equal(v.container,mesh);assert.equal(u.uCellSize,2);assert.equal(u.uCrackWidth,.15);assert.equal(u.uSeed,2147483647);assert.equal(u.uDepth,.9);assert.deepEqual(u.uHotColor,[1,1,1]);assert.equal(v.container.alpha,.6);assert.ok(u.uLight[1]>.99);v.destroy();v.destroy();assert.equal(canvas.primary.children.length,0);
});
test('clock pauses without a ticker, resumes its phase and wraps at the shared orbital period',()=>{
 const d=defaults(),v=new LavaCracksVisual(region,{system:d});v.mount(canvas.primary);assert.equal(ticks.size,1);v.animate(100);assert.ok(v.time>0);const phase=v.time;
 d.speed=0;v.update({system:d});assert.equal(ticks.size,0);assert.equal(v.time,phase);d.speed=.1;v.update({system:d});assert.equal(ticks.size,1);assert.equal(v.time,phase);
 v.time=Math.PI*200-.01;v.animate(100);assert.ok(v.time>=0&&v.time<1);assert.equal(v.container.shader.uniforms.uTime,v.time);v.destroy();assert.equal(ticks.size,0);
 const still=new LavaCracksVisual(region,{system:{...d,speed:0}});still.mount(canvas.primary);assert.equal(ticks.size,0);still.destroy();
});
test('native scrollable form resolves every label/help and validates overly wide fractures',async()=>{
 const sheet=new LavaCracksConfig();sheet.document={type:'visual-regions.lavaCracks',system:{toObject:defaults,schema:{fields:LavaCracksBehavior.defineSchema()}}};const c=await sheet._prepareContext({});assert.equal(c.showSurfaceControls,false);assert.equal(c.showCommonColor,false);assert.ok(LavaCracksConfig.PARTS.form.classes.includes('scrollable'));
 const template=await readFile(new URL('../templates/visuals/lava-cracks.hbs',import.meta.url),'utf8');assert.ok(!template.includes('surfaceAboveTokens')&&!template.includes('particlesAboveTokens'));
 const keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of [...c.fractureControls,...c.depthControls,...c.lavaControls])keys.push(row.label,row.hint);for(const row of c.colors)keys.push(row.label);
 for(const lang of ['en','it']){const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let v=d;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}}
 assert.doesNotThrow(()=>LavaCracksBehavior.validateJoint(defaults()));assert.throws(()=>LavaCracksBehavior.validateJoint({...defaults(),cellSize:.3,crackWidth:.6}),/InvalidWidth/);
 const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');assert.ok(hooks.includes('model: LavaCracksBehavior, visual: LavaCracksVisual, sheet: LavaCracksConfig, developerOnly: false'));
});
