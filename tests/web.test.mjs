import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {scatterWebs,buildWebGeometry} from '../scripts/visuals/web/geometry.js';
const tree={bounds:{x:0,y:0,width:500,height:500},area:250000,testPoint:p=>p.x>=0&&p.x<=500&&p.y>=0&&p.y<=500};
const options={density:1.5,minSize:160,maxSize:260,seed:1,atlasRows:4,lowerOpacity:.85,upperOpacity:.55};
test('independent web layers reproduce size, variant, orientation and positions',()=>{
 const a=scatterWebs(tree,100,options,0),b=scatterWebs(tree,100,options,1);assert.deepEqual(a,scatterWebs(tree,100,options,0));assert.notDeepEqual(a,b);assert.ok(a.length>0&&b.length>0);
 assert.ok(a.every(p=>tree.testPoint(p)&&p.size>=160&&p.size<=260&&p.variant>=0&&p.variant<16));assert.ok(new Set(a.map(p=>p.size)).size>1);
 assert.ok(scatterWebs(tree,100,{...options,minSize:80,maxSize:130},0).length>=a.length*3);
 assert.equal(scatterWebs(tree,100,{...options,density:0},0).length,0);assert.equal(scatterWebs(tree,100,{...options,upperOpacity:0},1).length,0);
});
test('centers exclude holes, whole quads can overhang, scatter work is bounded',()=>{
 const holed={...tree,testPoint:p=>tree.testPoint(p)&&!(p.x>100&&p.x<400&&p.y>100&&p.y<400)};
 const points=scatterWebs(holed,100,{...options,density:3},0);assert.ok(points.every(holed.testPoint));
 const g=buildWebGeometry(points);assert.equal(g.positions.length,points.length*8);assert.ok(g.positions.some(v=>v<0||v>500));assert.equal(g.indices.length,points.length*6);
 const disconnected={...tree,testPoint:p=>p.x<50||p.x>450};assert.ok(scatterWebs(disconnected,100,options,0).every(disconnected.testPoint));
 let calls=0;assert.equal(scatterWebs({...tree,testPoint:()=>{calls++;return false;}},100,options,0).length,0);assert.ok(calls<=512*32);
 assert.equal(scatterWebs({...tree,area:1e12},100,options,0).length,512);
});
class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Geometry{attributes={};addAttribute(k,data,size){this.attributes[k]={data,size};return this;}addIndex(data){this.indices=data;return this;}dispose(){this.disposed=true;}}
class Material{constructor(texture,{uniforms}){this.uniforms=uniforms;}destroy(){this.destroyed=true;}}
class Mesh extends Container{constructor(geometry,shader){super();Object.assign(this,{geometry,shader});}destroy(){this.geometry.dispose();super.destroy();}}
class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}}
let loads=0;class Texture{constructor(baseTexture,frame){this.baseTexture=baseTexture;this.width=frame?.width??baseTexture.width;this.height=frame?.height??baseTexture.height;}}
globalThis.PIXI={Container,Geometry,Mesh,MeshMaterial:Material,Program:{from:()=>({})},Texture,Rectangle,Assets:{load:async()=>{loads++;return new Texture({width:1024,height:1024});}}};
class Field{constructor(options){this.options=options;}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},rendering:{shaders:{RegionShader:class{static get defaultUniforms(){return {};}}}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field,FilePathField:Field},regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};
const {WebBehavior}=await import('../scripts/behaviors/web-behavior.js');const {WebVisual}=await import('../scripts/visuals/web-visual.js');const {WebConfig}=await import('../scripts/sheets/web-config.js');
const defaults=()=>Object.fromEntries(Object.entries(WebBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));const flush=()=>new Promise(r=>setImmediate(r)),region={document:{elevation:{bottom:7},polygonTree:tree}};
test('two native roots straddle tokens, share atlas and preserve material-only edits',async()=>{
 const d=defaults(),count=loads,v=new WebVisual(region,{system:d});v.mount(canvas.primary);await flush();assert.equal(loads,count+1);assert.ok(v.lower.mesh&&v.upper.mesh);assert.equal(ticks.size,1);
 assert.equal(v.surfaceRoot.sortLayer,699);assert.equal(v.particlesRoot.sortLayer,701);assert.equal(v.surfaceRoot.elevation,7);assert.equal(v.particlesRoot.elevation,7);assert.ok(!v.lowerRoot.mask&&!v.upperRoot.mask);
 const mesh=v.lower.mesh,upper=v.upper.mesh;d.color='#ffffff';d.lowerOpacity=.4;d.swayStrength=.2;v.update({system:d});assert.equal(v.lower.mesh,mesh);assert.equal(v.upper.mesh,upper);assert.equal(v.lowerRoot.alpha,.4);
 const phase=v.time;v.animate(100);assert.ok(v.time>phase);assert.equal(v.lower.material.uniforms.uTime,v.upper.material.uniforms.uTime);
 d.swaySpeed=0;v.update({system:d});assert.equal(ticks.size,0);const frozen=v.time;d.swayEnabled=false;v.update({system:d});assert.equal(v.lower.material.uniforms.uSway,0);assert.equal(v.time,frozen);
 d.upperOpacity=0;v.update({system:d});assert.equal(v.upper.mesh,null);assert.equal(v.lower.mesh,mesh);
 const material=v.lower.material,geometry=mesh.geometry;v.destroy();v.destroy();assert.ok(material.destroyed&&geometry.disposed);assert.equal(ticks.size,0);assert.equal(canvas.primary.children.length,0);
});
test('zero density loads no artwork; late atlas loads cannot revive removed layers',async()=>{
 const count=loads,v=new WebVisual(region,{system:{...defaults(),density:0}});v.mount(canvas.primary);await flush();assert.equal(loads,count);assert.equal(ticks.size,0);v.destroy();
 const original=PIXI.Assets.load,pending=new Map();PIXI.Assets.load=path=>new Promise(resolve=>pending.set(path,resolve));const d={...defaults(),texture:'late-web.png'},w=new WebVisual(region,{system:d});
 try{w.mount(canvas.primary);const lower=w.lower,upper=w.upper;w.destroy();pending.get('late-web.png')(new Texture({width:1024,height:1024}));await flush();assert.equal(lower.mesh,null);assert.equal(upper.mesh,null);assert.equal(ticks.size,0);}finally{w.destroy();PIXI.Assets.load=original;}
});
test('Web scrollable form validates sizes and resolves all help in both languages',async()=>{
 const sheet=new WebConfig();sheet.document={type:'visual-regions.web',system:{toObject:defaults,schema:{fields:WebBehavior.defineSchema()}}};const c=await sheet._prepareContext({});assert.ok(WebConfig.PARTS.form.classes.includes('scrollable'));assert.equal(c.showSurfaceControls,false);
 const template=await readFile(new URL('../templates/visuals/web.hbs',import.meta.url),'utf8');const keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of [...c.layoutControls,...c.layerControls,...c.motionControls])keys.push(row.label,row.hint);
 for(const lang of ['en','it']){const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let v=d;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}}
 assert.throws(()=>WebBehavior.validateJoint({...defaults(),minSize:300,maxSize:200}),/InvalidSizes/);
});
test('all nine new subtypes have per-type models, sheets, visuals and manifest registration',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../module.json',import.meta.url))),hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');
 for(const [id,stem,cls] of [['web','web','Web'],['moss','moss','Moss'],['mold','mold','Mold'],['lavaCracks','lava-cracks','LavaCracks'],['smoke','smoke','Smoke'],['grease','grease','Grease'],['fire','fire','Fire'],['frost','frost','Frost'],['haze','haze','Haze']]){
  assert.ok(id in manifest.documentTypes.RegionBehavior);assert.ok(hooks.includes(`visualRegistry.register("${id}"`));const {[cls+'Behavior']:Model}=await import(`../scripts/behaviors/${stem}-behavior.js`);assert.ok(Model.defineSchema());
  await import(`../scripts/visuals/${stem}-visual.js`);await import(`../scripts/sheets/${stem}-config.js`);await readFile(new URL(`../templates/visuals/${stem}.hbs`,import.meta.url));assert.ok(hooks.includes(`model: ${cls}Behavior, visual: ${cls}Visual, sheet: ${cls}Config, developerOnly: ${['web','moss','mold','grease','fire','lavaCracks','smoke','haze','frost'].includes(id)?'false':'true'}`));
 }
});
