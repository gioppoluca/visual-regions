import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildMossData} from '../scripts/visuals/moss/data.js';
import {scatterMoss,buildMossGeometry,colonyWeight} from '../scripts/visuals/moss/geometry.js';
const tree={bounds:{x:0,y:0,width:500,height:500},area:250000,testPoint:p=>p.x>=0&&p.x<=500&&p.y>=0&&p.y<=500};
const options={density:1.7,minSize:100,maxSize:180,continuity:.45,seed:1,atlasRows:4};
test('selective mask assigns three row groups, excludes brown and transparent pixels, and height has volume',()=>{
 const p=new Uint8ClampedArray(32*32*4);for(let y=1;y<31;y++)for(let x=1;x<31;x++)p.set([60,140,30,255],(y*32+x)*4);
 p.set([150,95,40,255],(4*32+4)*4);const original=p.slice(),d=buildMossData(p,32,32,4),at=(x,y)=>(y*32+x)*4;
 assert.ok(d.mask[at(2,2)]>200);assert.ok(d.mask[at(2,18)+1]>200);assert.ok(d.mask[at(2,26)+2]>200);
 assert.deepEqual([...d.mask.slice(at(4,4),at(4,4)+3)],[0,0,0]);assert.deepEqual([...d.mask.slice(0,3)],[0,0,0]);
 assert.ok(d.height[at(16,16)]>d.height[at(1,1)]);assert.equal(d.height[0],0);assert.deepEqual(p,original);
});
test('colonies are reproducible, image sizes compensate coverage and continuity changes spatial acceptance',()=>{
 const a=scatterMoss(tree,100,options);assert.ok(a.length>0);assert.deepEqual(a,scatterMoss(tree,100,options));assert.notDeepEqual(a,scatterMoss(tree,100,{...options,seed:2}));
 assert.ok(a.every(p=>tree.testPoint(p)&&p.size>=100&&p.size<=180&&p.variant>=0&&p.variant<16));
 const full=scatterMoss(tree,100,{...options,continuity:1}),small=scatterMoss(tree,100,{...options,continuity:1,minSize:50,maxSize:90});assert.ok(small.length>=full.length*3.8);
 assert.equal(colonyWeight(10,20,280,1,1),1);assert.ok(Array.from({length:20},(_,i)=>colonyWeight(i*100,20,280,1,0)).some(w=>w<.1));
 assert.equal(scatterMoss(tree,100,{...options,density:0}).length,0);
});
test('holes/concavity reject centers while whole quads overhang and candidate work stays bounded',()=>{
 const t={...tree,testPoint:p=>tree.testPoint(p)&&!(p.x>100&&p.x<400&&p.y>100&&p.y<400)};
 const points=scatterMoss(t,100,{...options,continuity:1});assert.ok(points.every(t.testPoint));
 const g=buildMossGeometry(points,4);assert.equal(g.positions.length,points.length*8);assert.ok(g.positions.some(v=>v<0||v>500));assert.equal(g.indices.length,points.length*6);assert.ok(g.uvs.every(v=>v>=0&&v<=1));
 let calls=0;assert.equal(scatterMoss({...tree,testPoint:()=>{calls++;return false;}},100,options).length,0);assert.ok(calls<=1024*32);
 assert.equal(scatterMoss({...tree,area:1e12},100,{...options,continuity:1}).length,1024);
});
class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Geometry{attributes={};addAttribute(k,data,size){this.attributes[k]={data,size};return this;}addIndex(data){this.indices=data;return this;}dispose(){this.disposed=true;}}
class Material{constructor(texture,{uniforms}){this.uniforms=uniforms;}destroy(){this.destroyed=true;}}
class Mesh extends Container{constructor(geometry,shader){super();Object.assign(this,{geometry,shader});}destroy(){this.geometry.dispose();super.destroy();}}
class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}}
let loads=0;const textures=[];class Texture{constructor(baseTexture,frame){this.baseTexture=baseTexture;this.width=frame?.width??baseTexture.realWidth;this.height=frame?.height??baseTexture.realHeight;textures.push(this);}static fromBuffer(data,width,height){return new this({data,realWidth:width,realHeight:height});}}
globalThis.PIXI={Container,Geometry,Mesh,MeshMaterial:Material,Program:{from:()=>({})},Texture,Rectangle,ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0},Assets:{load:async()=>{loads++;return new Texture({realWidth:16,realHeight:16,resource:{source:{}}});}}};
globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(16*16*4)})})})};
class Field{constructor(options){this.options=options;}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field,FilePathField:Field},regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
let adds=0;globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{add:()=>adds++,remove(){}}}};
const {MossBehavior}=await import('../scripts/behaviors/moss-behavior.js');const {MossVisual}=await import('../scripts/visuals/moss-visual.js');const {MossConfig}=await import('../scripts/sheets/moss-config.js');const {loadMossAtlas}=await import('../scripts/visuals/moss/atlas.js');
const defaults=()=>Object.fromEntries(Object.entries(MossBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));const flush=()=>new Promise(r=>setImmediate(r)),region={document:{elevation:{bottom:7},polygonTree:tree}};
test('bundled atlas/mask are shared, mismatched custom masks reject, and custom blank masks derive data',async()=>{
 const count=loads,[a,b]=await Promise.all([loadMossAtlas('', '',4),loadMossAtlas('', '',4)]);assert.equal(a,b);assert.equal(loads,count+2);assert.equal(a.heightTexture.baseTexture.alphaMode,0);
 const original=PIXI.Assets.load;try{PIXI.Assets.load=async path=>new Texture({realWidth:path==='wrong-mask.png'?8:16,realHeight:16,resource:{source:{}}});await assert.rejects(loadMossAtlas('custom.png','wrong-mask.png',4),/InvalidMask/);
 const custom=await loadMossAtlas('automatic.png','',4);assert.ok(custom.mask.baseTexture.data);assert.equal(custom.mask.baseTexture.alphaMode,0);
 }finally{PIXI.Assets.load=original;}
});
test('static palette/relief/order updates reuse geometry and preserve shared textures at teardown',async()=>{
 const d=defaults(),v=new MossVisual(region,{system:d});v.mount(canvas.primary);await flush();assert.ok(v.mesh);assert.equal(adds,0);assert.equal(v.particlesContainer,null);assert.ok(!v.container.mask);
 const mesh=v.mesh,geometry=mesh.geometry,material=v.material;assert.equal(material.uniforms.uColorize,0);
 d.colorMode='palette';d.color1='#ff0000';d.colorizeStrength=.6;d.relief=0;d.surfaceAboveTokens=true;d.opacity=.4;v.update({system:d});assert.equal(v.mesh,mesh);assert.equal(material.uniforms.uColorize,.6);assert.equal(material.uniforms.uRelief,0);assert.equal(v.surfaceRoot.sortLayer,701);assert.equal(v.surfaceRoot.elevation,7);assert.equal(v.container.alpha,.4);
 d.colorMode='original';v.update({system:d});assert.equal(material.uniforms.uColorize,0);
 d.seed=4;v.update({system:d});await flush();assert.notEqual(v.mesh,mesh);assert.ok(geometry.disposed&&material.destroyed);
 v.destroy();v.destroy();assert.equal(canvas.primary.children.length,0);assert.ok(textures.every(t=>!t.destroyed));
});
test('zero density skips loading and a late atlas cannot recreate destroyed or superseded geometry',async()=>{
 const count=loads,v=new MossVisual(region,{system:{...defaults(),density:0}});v.mount(canvas.primary);await flush();assert.equal(loads,count);v.destroy();
 const original=PIXI.Assets.load,pending=new Map();PIXI.Assets.load=path=>new Promise(resolve=>pending.set(path,resolve));const d={...defaults(),texture:'late-moss-a.png',maskTexture:''},w=new MossVisual(region,{system:d}),tex=()=>new Texture({realWidth:16,realHeight:16,resource:{source:{}}});
 try{w.mount(canvas.primary);d.texture='late-moss-b.png';w.update({system:d});pending.get('late-moss-a.png')(tex());await flush();assert.equal(w.mesh,null);w.destroy();pending.get('late-moss-b.png')(tex());await flush();assert.equal(w.mesh,null);}finally{w.destroy();PIXI.Assets.load=original;}
});
test('native scrollable form exposes localized palette modes, validation and normal registry availability',async()=>{
 const sheet=new MossConfig();sheet.document={type:'visual-regions.moss',system:{toObject:defaults,schema:{fields:MossBehavior.defineSchema()}}};const c=await sheet._prepareContext({});assert.ok(MossConfig.PARTS.form.classes.includes('scrollable'));assert.equal(c.showCommonColor,false);
 const template=await readFile(new URL('../templates/visuals/moss.hbs',import.meta.url),'utf8');const keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of [...c.layoutControls,...c.appearanceControls])keys.push(row.label,row.hint);for(const row of [...c.palette,...c.colorModes])keys.push(row.label);
 for(const lang of ['en','it']){const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let v=d;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}}
 assert.throws(()=>MossBehavior.validateJoint({...defaults(),minSize:300,maxSize:200}),/InvalidSizes/);
 const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');assert.ok(hooks.includes('model: MossBehavior, visual: MossVisual, sheet: MossConfig, developerOnly: false'));
});

test('bundled albedo and mask are matching RGBA square atlases with four rows',async()=>{
 const images=await Promise.all(['moss-atlas.png','moss-mask.png'].map(name=>readFile(new URL('../assets/moss/'+name,import.meta.url))));
 const sizes=images.map(png=>{assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png[25],6);return [png.readUInt32BE(16),png.readUInt32BE(20)];});assert.deepEqual(sizes[0],sizes[1]);assert.equal(sizes[0][0],sizes[0][1]);
});
