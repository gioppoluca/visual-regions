import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildRegionDistanceField} from '../scripts/core/region-distance-field.js';
const tree={bounds:{x:0,y:0,width:600,height:600},area:360000,testPoint:p=>p.x>=0&&p.x<=600&&p.y>=0&&p.y<=600&&!(p.x>200&&p.x<300&&p.y>200&&p.y<300),drawShape(){}};
const distance=(f,x,y)=>{const ix=Math.floor((x-f.bounds.x)/f.cell),iy=Math.floor((y-f.bounds.y)/f.cell),i=(iy*f.width+ix)*4;return {inside:f.data[i+2]>0,distance:(f.data[i]*256+f.data[i+1])/65535*f.range};};
test('bounded boundary data respects holes and grows inward from every edge',()=>{
 const f=buildRegionDistanceField(tree,100);assert.equal(distance(f,250,250).inside,false);assert.equal(distance(f,-5,300).inside,false);
 assert.ok(distance(f,100,100).distance>distance(f,10,100).distance);assert.ok(distance(f,190,250).distance<distance(f,100,250).distance);
 const huge=buildRegionDistanceField({...tree,bounds:{x:-1e6,y:-1e6,width:2e6,height:1e6},testPoint:()=>true},100);assert.ok(huge.width<=256&&huge.height<=256);assert.ok(huge.cell>100);
});
class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Graphics extends Container{beginFill(){return this;}endFill(){return this;}}
class Geometry{attributes={};addAttribute(k,data,size){this.attributes[k]={data,size,update(){this.updated=true;}};return this;}getBuffer(k){return this.attributes[k];}addIndex(data){this.indices=data;return this;}dispose(){this.disposed=true;}}
class Material{constructor(texture,{uniforms}){this.uniforms=uniforms;}destroy(){this.destroyed=true;}}
class Mesh extends Container{constructor(geometry,shader){super();Object.assign(this,{geometry,shader});}destroy(){this.geometry.dispose();super.destroy();}}
class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}}
let loads=0;class Texture{static WHITE={};constructor(baseTexture,frame){this.baseTexture=baseTexture;this.width=frame?.width??baseTexture.width;this.height=frame?.height??baseTexture.height;}static fromBuffer(data,width,height){return new this({data,width,height});}destroy(){this.destroyed=true;}}
globalThis.PIXI={Container,Graphics,Geometry,Mesh,MeshMaterial:Material,Program:{from:()=>({})},Texture,Rectangle,ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0},Assets:{load:async()=>{loads++;return new Texture({width:1024,height:1024});}}};
class Field{constructor(options){this.options=options;}}
class RegionShader{static get defaultUniforms(){return {};}}
class RegionMesh extends Container{constructor(region,Shader){super();this.shader={uniforms:Shader.defaultUniforms};}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},placeables:{regions:{RegionMesh}},rendering:{shaders:{RegionShader}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field,FilePathField:Field},regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};
const {SmokeBehavior}=await import('../scripts/behaviors/smoke-behavior.js');const {SmokeVisual}=await import('../scripts/visuals/smoke-visual.js');const {SmokeConfig}=await import('../scripts/sheets/smoke-config.js');
const defaults=()=>Object.fromEntries(Object.entries(SmokeBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));const flush=()=>new Promise(r=>setImmediate(r)),region={document:{elevation:{bottom:7},polygonTree:tree}};
test('independent native layers share one atlas/distance field, compensate bank size and keep exact masks',async()=>{
 const count=loads,d=defaults(),v=new SmokeVisual(region,{system:d});v.mount(canvas.primary);await flush();assert.equal(loads,count+1);assert.equal(v.surfaceRoot.sortLayer,699);assert.equal(v.particlesRoot.sortLayer,701);assert.equal(v.surfaceRoot.elevation,7);assert.equal(ticks.size,1);
 assert.ok(v.lower.banks.root.mask&&v.upper.banks.root.mask);assert.equal(v.lower.veil.shader.uniforms.uBoundary,v.upper.veil.shader.uniforms.uBoundary);
 const a=v.lower.banks.particles,b=v.upper.banks.particles;assert.ok(a.length&&b.length);assert.notDeepEqual(a,b);assert.ok(a.every(p=>tree.testPoint(p)&&p.size>=180&&p.size<=315));
 const n=a.length;d.minSize=100;d.maxSize=175;v.update({system:d});await flush();assert.ok(v.lower.banks.particles.length>=n*3.5);v.destroy();assert.equal(ticks.size,0);
});
test('drift and evolution are separate; pause removes ticker, resumes phase and appearance reuses meshes',async()=>{
 const d=defaults(),v=new SmokeVisual(region,{system:d});v.mount(canvas.primary);await flush();const mesh=v.lower.banks.mesh,texture=v.boundaryTexture,p=v.lower.banks.particles[0];
 p.x=100;p.y=100;p.age=.4;p.life=1.5;p.fade=1;d.evolution=0;d.turbulence=0;v.update({system:d});const age=p.age,x=p.x;v.animate(100);assert.ok(p.x>x);assert.equal(p.age,age);assert.equal(v.time,0);
 d.speed=0;d.evolution=.1;v.update({system:d});const px=p.x;v.animate(100);assert.equal(p.x,px);assert.ok(p.age>age&&v.time>0);
 d.speed=0;d.evolution=0;d.shadowColor='#220011';d.upperOpacity=.2;v.update({system:d});assert.equal(ticks.size,0);assert.equal(v.lower.banks.mesh,mesh);const frozen=JSON.stringify(v.lower.banks.particles);v.animate(100);assert.equal(JSON.stringify(v.lower.banks.particles),frozen);
 d.speed=.1;v.update({system:d});assert.equal(ticks.size,1);assert.equal(v.boundaryTexture,texture);d.upperOpacity=0;v.update({system:d});assert.equal(v.upper.banks.mesh,null);assert.equal(v.upper.content.visible,false);
 v.destroy();v.destroy();assert.ok(texture.destroyed);assert.equal(ticks.size,0);assert.equal(canvas.primary.children.length,0);
});
test('components are optional and veil-only/zero density never load sprite artwork',async()=>{
 const count=loads,d={...defaults(),banksEnabled:false},v=new SmokeVisual(region,{system:d});v.mount(canvas.primary);await flush();assert.equal(loads,count);assert.equal(v.lower.banks.mesh,null);assert.equal(v.lower.veil.visible,true);
 d.veilEnabled=false;v.update({system:d});assert.equal(ticks.size,0);d.banksEnabled=true;d.density=0;v.update({system:d});await flush();assert.equal(loads,count);assert.equal(v.lower.content.visible,false);v.destroy();
});
test('off-region banks respawn invisibly and late atlas loads cannot revive removed layers',async()=>{
 const d=defaults(),v=new SmokeVisual(region,{system:d});v.mount(canvas.primary);await flush();const banks=v.lower.banks,p=banks.particles[0];p.x=-100;p.age=.5;v.animate(100);assert.ok(tree.testPoint(p));assert.equal(p.fade,0);assert.equal(banks.mesh.geometry.getBuffer('aOpacity').data[0],0);v.destroy();
 const original=PIXI.Assets.load;let resolve;PIXI.Assets.load=()=>new Promise(r=>resolve=r);const w=new SmokeVisual(region,{system:{...d,texture:'late-smoke.png'}});
 try{w.mount(canvas.primary);const lower=w.lower.banks;w.destroy();resolve(new Texture({width:1024,height:1024}));await flush();assert.equal(lower.mesh,null);assert.equal(ticks.size,0);}finally{w.destroy();PIXI.Assets.load=original;}
});
test('scrollable native form localizes all controls and validates sizes; subtype is public',async()=>{
 const sheet=new SmokeConfig();sheet.document={type:'visual-regions.smoke',system:{toObject:defaults,schema:{fields:SmokeBehavior.defineSchema()}}};const c=await sheet._prepareContext({});assert.equal(c.showSurfaceControls,false);assert.ok(SmokeConfig.PARTS.form.classes.includes('scrollable'));
 const template=await readFile(new URL('../templates/visuals/smoke.hbs',import.meta.url),'utf8'),keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of [...c.coverageControls,...c.layerControls,...c.motionControls,...c.components])keys.push(row.label,row.hint);for(const row of c.colors)keys.push(row.label);
 for(const lang of ['en','it']){const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let v=d;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}}
 assert.throws(()=>SmokeBehavior.validateJoint({...defaults(),minSize:400,maxSize:200}),/InvalidSizes/);const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');assert.ok(hooks.includes('model: SmokeBehavior, visual: SmokeVisual, sheet: SmokeConfig, developerOnly: false'));
 const png=await readFile(new URL('../assets/smoke/smoke-atlas.png',import.meta.url));assert.equal(png.readUInt32BE(16),png.readUInt32BE(20));assert.equal(png[25],6);
});
