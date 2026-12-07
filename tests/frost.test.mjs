import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Texture{static WHITE={};static fromBuffer(data,width,height){return new this(data,width,height);}constructor(data,width,height){this.baseTexture={data,width,height};}destroy(){this.destroyed=true;}}
globalThis.PIXI={Container,Texture,ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0}};
class Field{constructor(options){this.options=options;}}
class RegionShader{static get defaultUniforms(){return {};}}
class RegionMesh extends Container{constructor(region,Shader){super();this.shader={uniforms:Shader.defaultUniforms};}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},placeables:{regions:{RegionMesh}},rendering:{shaders:{RegionShader}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field},regionBehaviors:{RegionBehaviorType:class{}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};
const {FrostBehavior}=await import('../scripts/behaviors/frost-behavior.js');const {FrostVisual}=await import('../scripts/visuals/frost-visual.js');const {FrostConfig}=await import('../scripts/sheets/frost-config.js');
const defaults=()=>Object.fromEntries(Object.entries(FrostBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));const tree={bounds:{x:0,y:0,width:400,height:400},testPoint:p=>p.x>=0&&p.x<=400&&p.y>=0&&p.y<=400};const region={document:{elevation:{bottom:7},polygonTree:tree}};
test('native surface is always below tokens and positive feather adapts to field resolution',()=>{
 const schema=FrostBehavior.defineSchema(),d={...defaults(),surfaceAboveTokens:true,feather:0};assert.ok(schema.feather.options.min>0);assert.ok(!('surfaceAboveTokens'in schema)&&!('particlesAboveTokens'in schema));
 const v=new FrostVisual(region,{system:d});v.mount(canvas.primary);assert.equal(v.surfaceRoot.sortLayer,699);assert.equal(v.surfaceRoot.elevation,7);assert.equal(v.particlesContainer,null);assert.ok(v.container.shader.uniforms.uFeather>=2*v.field.cell/100);assert.ok(v.container.shader.uniforms.uMinFeather>0);v.destroy();
});
test('material, amount and seed edits reuse geometry/field; teardown releases only owned boundary data',()=>{
 const d=defaults(),v=new FrostVisual(region,{system:d});v.mount(canvas.primary);const mesh=v.container,field=v.boundaryTexture;Object.assign(d,{amount:1,filmOpacity:1,emission:4,relief:2,seed:2147483647,frostColor:'#ffffff',opacity:.4});v.update({system:d});assert.equal(v.container,mesh);assert.equal(v.boundaryTexture,field);assert.equal(mesh.shader.uniforms.uAmount,1);assert.equal(mesh.shader.uniforms.uSeed,2147483647);assert.equal(mesh.alpha,.4);
 d.amount=0;v.update({system:d});assert.equal(v.container.visible,false);assert.equal(ticks.size,0);v.destroy();v.destroy();assert.ok(field.destroyed);assert.equal(canvas.primary.children.length,0);
});
test('one-shot growth starts clear, preserves progress on edits, completes without looping and can replay',()=>{
 const d={...defaults(),sparklesEnabled:false,growthEnabled:true,growthDuration:1},v=new FrostVisual(region,{system:d});v.mount(canvas.primary);assert.equal(v.container.shader.uniforms.uAmount,0);assert.equal(ticks.size,1);
 for(let i=0;i<3;i++)v.animate(100);assert.ok(v.amount()>0&&v.amount()<d.amount);const p=v.progress;d.growthDuration=.5;v.update({system:d});assert.equal(v.progress,p);
 for(let i=0;i<6;i++)v.animate(100);assert.equal(v.progress,1);assert.equal(v.amount(),d.amount);assert.equal(ticks.size,0);v.animate(100);assert.equal(v.progress,1);
 d.growthEnabled=false;v.update({system:d});d.growthEnabled=true;v.update({system:d});assert.equal(v.progress,0);assert.equal(ticks.size,1);v.destroy();assert.equal(ticks.size,0);
});
test('optional glints pause their phase, resume, wrap, and leave static frost without a ticker',()=>{
 const d={...defaults(),sparklesEnabled:false},v=new FrostVisual(region,{system:d});v.mount(canvas.primary);assert.equal(ticks.size,0);d.sparklesEnabled=true;v.update({system:d});assert.equal(ticks.size,1);v.animate(100);assert.ok(v.time>0);const phase=v.time;
 d.sparkleSpeed=0;v.update({system:d});v.animate(100);assert.equal(ticks.size,0);assert.equal(v.time,phase);d.sparkleSpeed=.5;v.update({system:d});v.time=Math.PI*2-.01;v.animate(100);assert.ok(v.time<1);d.sparkleStrength=0;v.update({system:d});assert.equal(ticks.size,0);v.destroy();
});
test('native scrollable form exposes translated controls, no ordering/atlas, and public type registration',async()=>{
 const d=defaults();assert.ok(!('texture'in d));const sheet=new FrostConfig();sheet.document={type:'visual-regions.frost',system:{toObject:defaults,schema:{fields:FrostBehavior.defineSchema()}}};const c=await sheet._prepareContext({});assert.equal(c.showSurfaceControls,false);assert.ok(FrostConfig.PARTS.form.classes.includes('scrollable'));
 const template=await readFile(new URL('../templates/visuals/frost.hbs',import.meta.url),'utf8'),keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of [...c.coverageControls,...c.materialControls,...c.animationControls,...c.toggles])keys.push(row.label,row.hint);for(const row of c.colors)keys.push(row.label);
 for(const lang of ['en','it']){const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let v=d;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}}
 const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');assert.ok(hooks.includes('model: FrostBehavior, visual: FrostVisual, sheet: FrostConfig, developerOnly: false'));
 const license=await readFile(new URL('../LICENSES/frost-overlay-MIT.txt',import.meta.url),'utf8');assert.ok(license.includes('2026 gennai')&&license.includes('Permission is hereby granted'));
});
