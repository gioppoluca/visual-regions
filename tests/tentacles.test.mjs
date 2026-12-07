import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const textures=[],passes=[];
class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Texture{static WHITE={};static fromBuffer(data,width,height){return new this(data,width,height);}constructor(data,width,height){this.width=width;this.height=height;this.baseTexture={data,width,height};textures.push(this);}destroy(){this.destroyed=true;}}
class Geometry{attributes={};addAttribute(name,data,size){this.attributes[name]={data,size};return this;}addIndex(data){this.indices=data;return this;}destroy(){this.destroyed=true;}}
class MeshMaterial{constructor(texture,{uniforms,program}){this.uniforms=uniforms;this.program=program;}destroy(){this.destroyed=true;}}
class Mesh extends Container{constructor(geometry,shader){super();this.geometry=geometry;this.shader=shader;}}
let loads=0,renders=0,supported=true;globalThis.PIXI={Container,Texture,Geometry,Mesh,MeshMaterial,Program:{from:(vertex,fragment)=>({vertex,fragment})},RenderTexture:{create:({width,height,type})=>{const t=Texture.fromBuffer(null,width,height);t.type=type;return t;}},TYPES:{FLOAT:5126,HALF_FLOAT:5131},FORMATS:{RGBA:6408},BLEND_MODES:{NONE:0,ADD:1},Assets:{load:()=>loads++},ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1,NEAREST:0},MIPMAP_MODES:{OFF:0}};
class Field{constructor(options){this.options=options;}}
class RegionShader{static get defaultUniforms(){return {};}}
class RegionMesh extends Container{constructor(region,Shader){super();this.shader={uniforms:Shader.defaultUniforms};}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},placeables:{regions:{RegionMesh}},rendering:{shaders:{RegionShader}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field},regionBehaviors:{RegionBehaviorType:class{}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{renderer:{gl:{getExtension:()=>supported},render:(pass,{renderTexture,clear})=>{renders++;passes.push({pass,renderTexture,clear});}},ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};
const {TentaclesBehavior}=await import('../scripts/behaviors/tentacles-behavior.js');const {TentaclesVisual}=await import('../scripts/visuals/tentacles-visual.js');const {TentaclesConfig}=await import('../scripts/sheets/tentacles-config.js');
const {buildTentacleDomain,seedTentacleAgents,TENTACLE_QUALITY}=await import('../scripts/visuals/tentacles/domain.js');
const defaults=()=>Object.fromEntries(Object.entries(TentaclesBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const path=[{x:0,y:0},{x:600,y:0},{x:600,y:500},{x:400,y:500},{x:400,y:200},{x:0,y:200}],hole=[{x:450,y:50},{x:550,y:50},{x:550,y:150},{x:450,y:150}],other=[{x:-200,y:300},{x:-100,y:300},{x:-100,y:400},{x:-200,y:400}];
const tree={bounds:{x:-200,y:0,width:800,height:500},area:180000,*[Symbol.iterator](){yield{path,isHole:false};yield{path:hole,isHole:true};yield{path:other,isHole:false};},testPoint:p=>((p.x>=0&&p.x<=600&&p.y>=0&&p.y<=200)||(p.x>=400&&p.x<=600&&p.y>=0&&p.y<=500)||(p.x>=-200&&p.x<=-100&&p.y>=300&&p.y<=400))&&!(p.x>450&&p.x<550&&p.y>50&&p.y<150)};
const region={document:{elevation:{bottom:7},polygonTree:tree}};
const warm=v=>{let frames=0;while(v.warmupRemaining){v.animate(1000/60);assert.ok(frames++<200);}return frames;};
test('conservative domains include concave/disconnected interiors but block contour cells and sub-cell holes',()=>{
 const domain=buildTentacleDomain(tree,100,'low');assert.ok(domain.width<=256&&domain.height<=256);assert.ok(domain.cells.length);let island=false;
 for(const i of domain.cells){const x=i%domain.width,y=Math.floor(i/domain.width),p={x:domain.bounds.x+(x+.5)*domain.cell,y:domain.bounds.y+(y+.5)*domain.cell};assert.ok(tree.testPoint(p));if(p.x<0)island=true;assert.equal(domain.data[i*4],255);}assert.ok(island);
 const outer=[{x:0,y:0},{x:1000,y:0},{x:1000,y:1000},{x:0,y:1000}],tiny=[{x:499.9,y:499.9},{x:500.1,y:499.9},{x:500.1,y:500.1},{x:499.9,y:500.1}];
 const small=buildTentacleDomain({bounds:{x:0,y:0,width:1000,height:1000},*[Symbol.iterator](){yield{path:outer};yield{path:tiny,isHole:true};},testPoint:p=>p.x>=0&&p.x<=1000&&p.y>=0&&p.y<=1000&&!(p.x>499.9&&p.x<500.1&&p.y>499.9&&p.y<500.1)},100,'low');
 const at=p=>Math.floor((p.y-small.bounds.y)/small.cell)*small.width+Math.floor((p.x-small.bounds.x)/small.cell);for(const p of tiny)assert.equal(small.mask[at(p)],0);
});
test('seeded agents are repeatable in full valid cells, density is in world squares and quality caps are bounded',()=>{
 const d=defaults(),domain=buildTentacleDomain(tree,100,d.quality),a=seedTentacleAgents(domain,tree,d),b=seedTentacleAgents(domain,tree,d);assert.deepEqual(a.data,b.data);assert.equal(a.count,Math.round(tree.area/10000*d.density));
 let island=false;for(let i=0;i<a.count;i++){const x=Math.floor(a.data[i*4]*domain.width),y=Math.floor(a.data[i*4+1]*domain.height);assert.ok(domain.mask[y*domain.width+x]);const p={x:domain.bounds.x+a.data[i*4]*domain.bounds.width,y:domain.bounds.y+a.data[i*4+1]*domain.bounds.height};assert.ok(tree.testPoint(p));if(p.x<0)island=true;assert.ok(Math.abs(Math.hypot(a.data[i*4+2],a.data[i*4+3])-1)<1e-6);}assert.ok(island);
 assert.notDeepEqual(a.data,seedTentacleAgents(domain,tree,{...d,seed:2}).data);assert.equal(seedTentacleAgents(domain,tree,{...d,density:0}).count,0);
 assert.equal(seedTentacleAgents(domain,{...tree,area:1e10},{...d,density:256,quality:'low'}).count,TENTACLE_QUALITY.low.particles);
});
test('static warmup is progressive, freezes feedback and toggling dynamic preserves the exact simulation resources',()=>{
 const d={...defaults(),animation:'static',warmup:30},start=textures.length,v=new TentaclesVisual(region,{system:d});v.mount(canvas.primary);assert.equal(v.surfaceRoot.sortLayer,699);assert.equal(v.surfaceRoot.elevation,7);assert.equal(v.particlesContainer,null);assert.equal(loads,0);assert.equal(ticks.size,1);
 const engine=v.simulation,mesh=v.container;v.animate(100);assert.equal(engine.stepCount,4);assert.equal(v.warmupRemaining,26);warm(v);assert.equal(engine.stepCount,30);assert.equal(engine.agentPass.shader.uniforms.uTime,29/30);assert.equal(ticks.size,0);const count=renders;v.animate(100);assert.equal(renders,count);
 d.animation='dynamic';v.update({system:d});assert.equal(v.simulation,engine);assert.equal(ticks.size,1);const steps=engine.stepCount;for(let i=0;i<60;i++)v.animate(1000/60);assert.ok(engine.stepCount-steps>=29&&engine.stepCount-steps<=30);
 d.animation='static';v.update({system:d});assert.equal(v.simulation,engine);assert.equal(v.container,mesh);assert.equal(v.warmupRemaining,0);assert.equal(ticks.size,0);const phase=engine.agentPass.shader.uniforms.uTime;v.animate(100);assert.equal(engine.agentPass.shader.uniforms.uTime,phase);
 d.color='#ff8000';d.relief=3;d.surfaceAboveTokens=true;v.update({system:d});assert.equal(v.simulation,engine);assert.equal(v.surfaceRoot.sortLayer,701);
 v.destroy();v.destroy();assert.equal(ticks.size,0);assert.equal(canvas.primary.children.length,0);for(const t of textures.slice(start))assert.ok(t.destroyed);
});
test('simulation edits re-bake static fields, dynamic edits configure in place, structural edits reset, invisible effects pause and clean up',()=>{
 const d={...defaults(),animation:'static',warmup:30},v=new TentaclesVisual(region,{system:d});v.mount(canvas.primary);warm(v);const old=v.simulation,texture=old.domainTexture;d.thickness=.2;v.update({system:d});assert.notEqual(v.simulation,old);assert.ok(texture.destroyed);warm(v);
 d.animation='dynamic';v.update({system:d});const dynamic=v.simulation;d.speed=1;d.persistence=.98;v.update({system:d});assert.equal(v.simulation,dynamic);assert.equal(dynamic.agentPass.shader.uniforms.uStep,100/30);d.variation=.8;v.update({system:d});assert.equal(v.simulation,dynamic);assert.equal(dynamic.agentPass.shader.uniforms.uVariation,.8);
 d.opacity=0;v.update({system:d});assert.equal(v.container.visible,false);assert.equal(ticks.size,0);const steps=dynamic.stepCount;v.animate(100);assert.equal(dynamic.stepCount,steps);
 d.opacity=.85;v.update({system:d});assert.equal(ticks.size,1);d.quality='low';v.update({system:d});assert.notEqual(v.simulation,dynamic);assert.ok(dynamic.domainTexture.destroyed);const current=v.simulation;
 d.density=0;v.update({system:d});assert.equal(v.simulation,null);assert.equal(v.container.visible,false);assert.equal(ticks.size,0);assert.ok(current.domainTexture.destroyed);v.destroy();
});
test('unsupported float targets fail closed without rendering an opaque fallback or leaking a ticker',()=>{
 const error=console.error;let reported=0;console.error=()=>reported++;supported=false;const v=new TentaclesVisual(region,{system:defaults()});v.mount(canvas.primary);assert.equal(v.simulation,null);assert.equal(v.container.visible,false);assert.equal(ticks.size,0);assert.equal(reported,1);v.update(v.behavior);assert.equal(reported,1);v.destroy();supported=true;console.error=error;
});
test('native scrollable settings translate, defaults are valid HTML number steps and public subtype/license are declared',async()=>{
 const sheet=new TentaclesConfig();sheet.document={type:'visual-regions.tentacles',system:{toObject:defaults,schema:{fields:TentaclesBehavior.defineSchema()}}};const c=await sheet._prepareContext({});assert.equal(c.showSurfaceControls,false);assert.ok(TentaclesConfig.PARTS.form.classes.includes('scrollable'));
 for(const row of [...c.appearance,...c.simulation]){const steps=(row.value-row.min)/row.step;assert.ok(Math.abs(steps-Math.round(steps))<1e-7,row.name+' HTML step mismatch');}
 const template=await readFile(new URL('../templates/visuals/tentacles.hbs',import.meta.url),'utf8'),keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of [...c.colors,...c.appearance,...c.simulation])keys.push(row.label,row.hint);for(const q of [...c.animations,...c.qualities])keys.push(q.label);
 for(const lang of ['en','it']){const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let value=d;for(const p of key.split('.'))value=value?.[p];assert.equal(typeof value,'string',lang+': '+key);}assert.ok(d.TYPES.RegionBehavior['visual-regions.tentacles'].startsWith('Visual: '));}
 const manifest=JSON.parse(await readFile(new URL('../module.json',import.meta.url)));assert.ok('tentacles'in manifest.documentTypes.RegionBehavior);
 const notice=await readFile(new URL('../LICENSES/tentacles.txt',import.meta.url),'utf8');for(const word of ['fenix','2022','NonCommercial-ShareAlike 3.0','Dd23z3'])assert.ok(notice.includes(word));
});
