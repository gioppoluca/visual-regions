import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {placeSpikes,buildSpikeGeometry,MAX_SPIKES} from '../scripts/visuals/spikes/lattice.js';
const tree={bounds:{x:0,y:0,width:400,height:400},testPoint:p=>p.x>=0&&p.x<=400&&p.y>=0&&p.y<=400};
const options={spacing:.5,size:60,seed:1,atlasRows:4};

test('triangular lattice has exact neighbor distances, alternate offsets and deterministic variants',()=>{
 const a=placeSpikes(tree,100,options),b=placeSpikes(tree,100,options);assert.deepEqual(a,b);assert.equal(a.spacing,50);
 const rows=[...new Set(a.points.map(p=>p.y))].sort((a,b)=>a-b),first=a.points.filter(p=>p.y===rows[0]),second=a.points.filter(p=>p.y===rows[1]);
 assert.ok(Math.abs(rows[1]-rows[0]-50*Math.sqrt(3)/2)<1e-8);assert.equal(first[1].x-first[0].x,50);
 assert.equal(Math.abs(first[0].x-second[0].x),25);assert.ok(new Set(a.points.map(p=>p.variant)).size>2);
 const c=placeSpikes(tree,100,{...options,seed:2});assert.deepEqual(a.points.map(p=>[p.x,p.y]),c.points.map(p=>[p.x,p.y]));assert.notDeepEqual(a.points,c.points);
});
test('image size is independent from spacing and exclusion tests apply only to centers',()=>{
 const a=placeSpikes(tree,100,options),b=placeSpikes(tree,100,{...options,size:100});
 assert.equal(a.points.length,b.points.length);assert.equal(b.points[0].size,100);
 assert.ok(placeSpikes(tree,100,{...options,spacing:1}).points.length<a.points.length);
 const t={...tree,testPoint:p=>tree.testPoint(p)&&!(p.x>100&&p.x<300&&p.y>100&&p.y<300)};
 const c=placeSpikes(t,100,options);assert.ok(c.points.every(t.testPoint));
 assert.ok(c.points.some(p=>p.x-p.size/2<0||p.y-p.size/2<0));
 const g=buildSpikeGeometry(c.points);assert.equal(g.positions.length,c.points.length*8);assert.equal(g.indices.length,c.points.length*6);assert.ok(g.indices.every(i=>i<c.points.length*4));
});
test('lattice is scene anchored, works with negative coordinates, and large regions are bounded uniformly',()=>{
 const a=placeSpikes(tree,100,options),expanded=placeSpikes({...tree,bounds:{x:-200,y:-200,width:800,height:800}},100,options);
 assert.deepEqual(expanded.points,a.points);
 const large={bounds:{x:-1e6,y:-1e6,width:2e6,height:2e6},testPoint:()=>true};let calls=0;
 large.testPoint=()=>{calls++;return true;};const b=placeSpikes(large,100,options);
 assert.ok(b.points.length<=MAX_SPIKES&&b.points.length>100);assert.ok(calls<=MAX_SPIKES);assert.ok(b.spacing>50);
 assert.equal(placeSpikes({...tree,bounds:{x:0,y:0,width:0,height:0}},100,options).points.length,0);
});
class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Geometry{attributes={};addAttribute(k,data,size){this.attributes[k]={data,size};return this;}addIndex(data){this.indices=data;return this;}dispose(){this.disposed=true;}}
class Material{constructor(texture,{uniforms}){this.uniforms=uniforms;}destroy(){this.destroyed=true;}}
class Mesh extends Container{constructor(geometry,shader){super();Object.assign(this,{geometry,shader});}destroy(){this.geometry.dispose();super.destroy();}}
class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}}
let loads=0;class Texture{constructor(baseTexture,frame){this.baseTexture=baseTexture;this.width=frame?.width??baseTexture.width;this.height=frame?.height??baseTexture.height;}}
globalThis.PIXI={Container,Geometry,Mesh,MeshMaterial:Material,Program:{from:()=>({})},Texture,Rectangle,Assets:{load:async()=>{loads++;return new Texture({width:1024,height:1024});}}};
class Field{constructor(options){this.options=options;}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}}},
 data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field,FilePathField:Field},regionBehaviors:{RegionBehaviorType:class{}}},
 applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};
const {SpikesBehavior}=await import('../scripts/behaviors/spikes-behavior.js');
const {SpikesVisual}=await import('../scripts/visuals/spikes-visual.js');
const {SpikesConfig}=await import('../scripts/sheets/spikes-config.js');
const defaults=()=>Object.fromEntries(Object.entries(SpikesBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const flush=()=>new Promise(r=>setImmediate(r)),region={document:{elevation:{bottom:7},polygonTree:tree}};

test('native model/form/registration expose translated help and declare the new v14 subtype',async()=>{
 const d=defaults();assert.ok(d.animated&&d.staggered);assert.ok(!('color'in d)&&!('particlesAboveTokens'in d));
 const sheet=new SpikesConfig();sheet.document={type:'visual-regions.spikes',system:{toObject:defaults,schema:{fields:SpikesBehavior.defineSchema()}}};
 const c=await sheet._prepareContext({});assert.equal(c.showCommonColor,false);assert.ok(SpikesConfig.PARTS.form.classes.includes('scrollable'));
 const template=await readFile(new URL('../templates/visuals/spikes.hbs',import.meta.url),'utf8');const keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);
 for(const row of [...c.layoutControls,...c.motionControls])keys.push(row.label,row.hint);
 for(const lang of ['en','it']){const data=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let v=data;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}assert.ok(data.TYPES.RegionBehavior['visual-regions.spikes'].startsWith('Visual: '));}
 const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');assert.match(hooks,/model: SpikesBehavior, visual: SpikesVisual, sheet: SpikesConfig, developerOnly: false/);
 const manifest=JSON.parse(await readFile(new URL('../module.json',import.meta.url)));assert.ok('spikes'in manifest.documentTypes.RegionBehavior);assert.equal(manifest.compatibility.minimum,'14');
});
test('animated whole-image mesh reuses geometry for timings/order, supports static mode and cleans up',async()=>{
 const d=defaults(),v=new SpikesVisual(region,{system:d});v.mount(canvas.primary);await flush();assert.ok(v.mesh);assert.equal(ticks.size,1);assert.equal(v.particlesContainer,null);assert.ok(!v.container.mask);
 const mesh=v.mesh,geometry=mesh.geometry,material=v.material;v.animate(100);assert.ok(material.uniforms.uPhase>0);const phase=v.phase;
 d.holdTime=4;d.staggered=false;d.opacity=.4;d.surfaceAboveTokens=true;v.update({system:d});assert.equal(v.mesh,mesh);assert.equal(v.phase,phase);assert.equal(material.uniforms.uStagger,0);assert.equal(v.container.alpha,.4);assert.equal(v.surfaceRoot.sortLayer,701);assert.equal(v.surfaceRoot.elevation,7);
 d.animated=false;v.update({system:d});assert.equal(ticks.size,0);assert.equal(material.uniforms.uAnimate,0);d.animated=true;v.update({system:d});assert.equal(ticks.size,1);
 d.size=90;v.update({system:d});await flush();assert.notEqual(v.mesh,mesh);assert.ok(geometry.disposed&&material.destroyed);
 const base=v.material.uniforms.uAtlas.baseTexture;v.destroy();v.destroy();assert.equal(ticks.size,0);assert.equal(canvas.primary.children.length,0);assert.ok(!base.destroyed);
});
test('superseded and destroyed atlas requests cannot revive a removed mesh',async()=>{
 const original=PIXI.Assets.load,pending=new Map();PIXI.Assets.load=path=>new Promise(resolve=>pending.set(path,resolve));
 const d={...defaults(),texture:'first.png'},v=new SpikesVisual(region,{system:d}),texture=()=>new Texture({width:1024,height:1024});
 try{v.mount(canvas.primary);d.texture='second.png';v.update({system:d});pending.get('first.png')(texture());await flush();assert.equal(v.mesh,null);v.destroy();pending.get('second.png')(texture());await flush();assert.equal(v.mesh,null);assert.equal(ticks.size,0);}
 finally{v.destroy();PIXI.Assets.load=original;}
});
