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
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};

const {ChaosBehavior}=await import('../scripts/behaviors/chaos-behavior.js');const {ChaosVisual}=await import('../scripts/visuals/chaos-visual.js');const {ChaosConfig}=await import('../scripts/sheets/chaos-config.js');
const defaults=()=>Object.fromEntries(Object.entries(ChaosBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const tree={bounds:{x:50,y:70,width:500,height:300},testPoint:p=>p.x>=50&&p.x<=550&&p.y>=70&&p.y<=370&&!(p.x>350&&p.x<410&&p.y>150&&p.y<210)};
const region={document:{elevation:{bottom:7},polygonTree:tree}};
test('Chaos uses one native mesh, native token ordering and reuses its owned boundary for all material changes',()=>{
 const d=defaults(),v=new ChaosVisual(region,{system:d});v.mount(canvas.primary);const mesh=v.container,texture=v.boundaryTexture;assert.equal(v.particlesContainer,null);assert.equal(v.surfaceRoot.sortLayer,699);assert.equal(v.surfaceRoot.elevation,7);assert.equal(loads,0);
 assert.deepEqual(mesh.shader.uniforms.uRegionBounds,[50,70,500,300]);v.animate(100);const clock=v.clock();d.hue=90;d.saturation=.4;d.scale=2;d.detail=2;d.distortion=.5;d.iterations=8;d.surfaceAboveTokens=true;v.update({system:d});assert.equal(v.container,mesh);assert.equal(v.boundaryTexture,texture);assert.deepEqual(v.clock(),clock);assert.equal(v.surfaceRoot.sortLayer,701);assert.equal(mesh.shader.uniforms.uIterations,8);
 v.destroy();v.destroy();assert.ok(texture.destroyed);assert.equal(ticks.size,0);assert.equal(canvas.primary.children.length,0);
});
test('pause, time offset, bounded factored clocks and invisible cleanup are independent of appearance',()=>{
 const d=defaults(),v=new ChaosVisual(region,{system:d});v.mount(canvas.primary);assert.equal(ticks.size,1);v.animate(100);d.speed=0;v.update({system:d});const clock=v.clock();v.animate(100);assert.deepEqual(v.clock(),clock);assert.equal(ticks.size,0);
 d.timeOffset=10;v.update({system:d});assert.notDeepEqual(v.clock(),clock);d.speed=1;d.timeOffset=0;v.update({system:d});v.elapsed=Math.PI*100-.001;v.animate(100);assert.ok(v.elapsed<1);assert.ok(v.clock().uFastTime<Math.PI*2);assert.ok(v.clock().uSlowTime<Math.PI*2);
 for(const field of ['intensity','opacity']){const value=d[field];d[field]=0;v.update({system:d});assert.equal(v.container.visible,false);assert.equal(ticks.size,0);d[field]=value;v.update({system:d});assert.equal(ticks.size,1);}
 d.feather=0;v.update({system:d});assert.ok(v.container.shader.uniforms.uFeather>0);v.destroy();
});
test('geometry refresh destroys only owned data and rebuilds bounds; the new type is declared and attributed',async()=>{
 const d=defaults(),v=new ChaosVisual(region,{system:d});v.mount(canvas.primary);const old=v.boundaryTexture;v.refreshGeometry();assert.ok(old.destroyed);assert.notEqual(v.boundaryTexture,old);v.destroy();
 const manifest=JSON.parse(await readFile(new URL('../module.json',import.meta.url)));assert.ok('chaos'in manifest.documentTypes.RegionBehavior);assert.equal(manifest.compatibility.minimum,'14');
 const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');assert.ok(hooks.includes('model:ChaosBehavior,visual:ChaosVisual,sheet:ChaosConfig,developerOnly:false'));
 const notice=await readFile(new URL('../LICENSES/chaos-zippy-zaps.txt',import.meta.url),'utf8');assert.match(notice,/SnoopethDuckDuck/);assert.match(notice,/CC-BY-NC-SA-3.0/);assert.match(notice,/XXyGzh/);
});
test('native scrollable form exposes translated controls and validated iteration range without irrelevant particles/color controls',async()=>{
 const sheet=new ChaosConfig();sheet.document={type:'visual-regions.chaos',system:{toObject:defaults,schema:{fields:ChaosBehavior.defineSchema()}}};const c=await sheet._prepareContext({});assert.equal(c.showCommonColor,false);assert.ok(ChaosConfig.PARTS.form.classes.includes('scrollable'));
 const template=await readFile(new URL('../templates/visuals/chaos.hbs',import.meta.url),'utf8'),keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of [...c.appearanceControls,...c.patternControls])keys.push(row.label,row.hint);
 for(const lang of ['en','it']){const data=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let value=data;for(const p of key.split('.'))value=value?.[p];assert.equal(typeof value,'string',lang+': '+key);}}
 assert.equal(ChaosBehavior.defineSchema().iterations.options.max,18);assert.ok(!('particlesAboveTokens'in defaults()));
});
