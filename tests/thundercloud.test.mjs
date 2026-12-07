import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
class Container{scale={x:1,y:1,set(x,y=x){this.x=x;this.y=y;}};position={set(x,y){this.x=x;this.y=y;}};children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Texture{static WHITE={};static fromBuffer(data,width,height){return new this(data,width,height);}constructor(data,width,height){this.baseTexture={data,width,height};}destroy(){this.destroyed=true;}}
let loads=0;globalThis.PIXI={Container,Texture,Assets:{load:()=>loads++},ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0}};
class Field{constructor(options){this.options=options;}}
class RegionShader{static get defaultUniforms(){return {};}}
class RegionMesh extends Container{constructor(region,Shader){super();this.shader={uniforms:Shader.defaultUniforms};}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},placeables:{regions:{RegionMesh}},rendering:{shaders:{RegionShader}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field},regionBehaviors:{RegionBehaviorType:class{}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
PIXI.RenderTexture={create:({width,height})=>Texture.fromBuffer(new Uint8Array(width*height*4),width,height)};
let renders=0;
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{renderer:{render:()=>renders++},ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};

const {ThundercloudBehavior}=await import('../scripts/behaviors/thundercloud-behavior.js');const {ThundercloudVisual}=await import('../scripts/visuals/thundercloud-visual.js');const {ThundercloudConfig}=await import('../scripts/sheets/thundercloud-config.js');
const {CloudFlashes}=await import('../scripts/visuals/thundercloud/flashes.js');
const defaults=()=>Object.fromEntries(Object.entries(ThundercloudBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const path=[{x:0,y:0},{x:600,y:0},{x:600,y:500},{x:400,y:500},{x:400,y:200},{x:0,y:200}],hole=[{x:450,y:50},{x:550,y:50},{x:550,y:150},{x:450,y:150}],other=[{x:-200,y:300},{x:-100,y:300},{x:-100,y:400},{x:-200,y:400}];
let seed=123456;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
const tree={bounds:{x:-200,y:0,width:800,height:500},area:180000,*[Symbol.iterator](){yield{path,isHole:false};yield{path:hole,isHole:true};yield{path:other,isHole:false};},testPoint:p=>((p.x>=0&&p.x<=600&&p.y>=0&&p.y<=200)||(p.x>=400&&p.x<=600&&p.y>=0&&p.y<=500)||(p.x>=-200&&p.x<=-100&&p.y>=300&&p.y<=400))&&!(p.x>450&&p.x<550&&p.y>50&&p.y<150),sampleInterior(){for(let i=0;i<10000;i++){const p={x:-200+random()*800,y:random()*500};if(this.testPoint(p))return p;}}};
const region={document:{elevation:{bottom:7},polygonTree:tree}};
test('flash events sample actual concave/disconnected geometry, exclude holes, obey concurrency and disable immediately',()=>{
 const d={...defaults(),flashRate:10,flashCount:8,flashDuration:1},f=new CloudFlashes(tree,random);f.configure(d);let total=0,isolated=false;
 for(let i=0;i<600;i++){f.animate(.05);assert.ok(f.events.length<=8);for(const e of f.events){assert.ok(tree.testPoint(e));if(e.x<0)isolated=true;total++;}assert.ok([...f.uniforms({x:200,y:250},100,2,3)].every(Number.isFinite));}
 assert.ok(total>100&&isolated);d.flashCount=0;f.configure(d);assert.equal(f.events.length,0);d.flashCount=8;d.flashRate=0;f.configure(d);f.animate(1);assert.equal(f.events.length,0);
});
test('native volume is always above tokens and caches offscreen rendering; material changes reuse geometry',()=>{
 const d=defaults(),v=new ThundercloudVisual(region,{system:d});v.mount(canvas.primary);assert.equal(v.surfaceRoot.sortLayer,701);assert.equal(v.surfaceRoot.elevation,7);assert.equal(v.particlesContainer,null);assert.equal(loads,0);
 const mesh=v.container,compute=v.compute,texture=v.cloudTexture,boundary=v.boundaryTexture,flashes=v.flashes.events.map(e=>[e.x,e.y]);
 const count=renders;for(let i=0;i<60;i++)v.animate(1000/60);assert.ok(renders-count<=11&&renders-count>=7,'volume refresh rate not bounded');
 d.flashColor='#abcdef';d.cloudColor='#888888';v.update({system:d});assert.equal(v.container,mesh);assert.equal(v.compute,compute);assert.equal(v.cloudTexture,texture);assert.equal(v.boundaryTexture,boundary);
 const old=v.cloudTexture;d.quality='low';v.update({system:d});assert.ok(old.destroyed);assert.equal(v.compute.shader.uniforms.uSteps,12);assert.equal(v.compute.shader.uniforms.uShadowSteps,2);
 const final=v.cloudTexture;v.destroy();v.destroy();assert.ok(final.destroyed&&boundary.destroyed);assert.equal(ticks.size,0);assert.equal(canvas.primary.children.length,0);
});
test('cloud evolution and flash controls pause independently, opacity zero detaches the ticker',()=>{
 const d={...defaults(),cloudSpeed:0,flashCount:0},v=new ThundercloudVisual(region,{system:d});v.mount(canvas.primary);assert.equal(ticks.size,0);const time=v.time;v.animate(100);assert.equal(v.time,time);
 d.cloudSpeed=.3;v.update({system:d});assert.equal(ticks.size,1);v.animate(100);assert.ok(v.time>time);d.opacity=0;v.update({system:d});assert.equal(v.container.visible,false);assert.equal(ticks.size,0);v.destroy();
});
test('scrollable native controls translate, public subtype is declared and licensing retains author and IQ notices',async()=>{
 const sheet=new ThundercloudConfig();sheet.document={type:'visual-regions.thundercloud',system:{toObject:defaults,schema:{fields:ThundercloudBehavior.defineSchema()}}};const c=await sheet._prepareContext({});assert.equal(c.showSurfaceControls,false);assert.ok(ThundercloudConfig.PARTS.form.classes.includes('scrollable'));assert.ok(!('surfaceAboveTokens'in defaults()));
 const template=await readFile(new URL('../templates/visuals/thundercloud.hbs',import.meta.url),'utf8'),keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of [...c.colors,...c.cloudControls,...c.flashControls])keys.push(row.label,row.hint);for(const q of c.qualities)keys.push(q.label);
 for(const lang of ['en','it']){const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let value=d;for(const p of key.split('.'))value=value?.[p];assert.equal(typeof value,'string',lang+': '+key);}}
 const manifest=JSON.parse(await readFile(new URL('../module.json',import.meta.url)));assert.ok('thundercloud'in manifest.documentTypes.RegionBehavior);
 const license=await readFile(new URL('../LICENSES/thundercloud.txt',import.meta.url),'utf8');for(const word of ['mahalis','CC BY-NC 4.0','Inigo Quilez','2013','Permission is hereby granted'])assert.ok(license.includes(word));
});
