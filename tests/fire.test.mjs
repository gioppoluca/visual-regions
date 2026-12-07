import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
class Container{children=[];visible=true;addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Graphics extends Container{commands=[];clear(){this.commands=[];return this;}beginFill(...args){this.commands.push(args);return this;}drawCircle(){return this;}endFill(){return this;}}
class Texture{static WHITE={};static fromBuffer(data,width,height){return new this({data,width,height});}constructor(baseTexture,frame){Object.assign(this,{baseTexture,frame});}destroy(){this.destroyed=true;}}
class Geometry{buffers=new Map();addAttribute(name,data){this.buffers.set(name,{data,update(){}});return this;}addIndex(){return this;}getBuffer(name){return this.buffers.get(name);}}
class Material{constructor(texture,options){this.uniforms=options.uniforms;}destroy(){this.destroyed=true;}}
class Mesh extends Container{constructor(geometry,material){super();Object.assign(this,{geometry,material});}}
let resolveAtlas,loads=0;
globalThis.PIXI={Container,Graphics,Texture,Geometry,Mesh,MeshMaterial:Material,Program:{from:()=>({})},Rectangle:class{constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}},
 Assets:{load:path=>{loads++;if(path.includes("/smoke/"))return Promise.resolve({width:1024,height:1024,baseTexture:{width:1024,height:1024}});return new Promise(resolve=>resolveAtlas=()=>resolve({width:1024,height:3072,baseTexture:{width:1024,height:3072}}));}},ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0}};
class Field{constructor(options){this.options=options;}}
class RegionShader{static get defaultUniforms(){return {};}}
class RegionMesh extends Container{constructor(region,Shader){super();this.shader={uniforms:Shader.defaultUniforms};}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},placeables:{regions:{RegionMesh}},rendering:{shaders:{RegionShader}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field},regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};
const {FireBehavior}=await import('../scripts/behaviors/fire-behavior.js');const {FireVisual}=await import('../scripts/visuals/fire-visual.js');const {FireConfig}=await import('../scripts/sheets/fire-config.js');
const {buildFireBoundary,fireDistance}=await import('../scripts/visuals/fire/boundary.js');const {scatterFire}=await import('../scripts/visuals/fire/layout.js');
const defaults=()=>Object.fromEntries(Object.entries(FireBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const path=[{x:0,y:0},{x:500,y:0},{x:500,y:400},{x:0,y:400}],hole=[{x:280,y:130},{x:380,y:130},{x:380,y:230},{x:280,y:230}];
const tree={bounds:{x:0,y:0,width:500,height:400},area:190000,drawShape(){},*[Symbol.iterator](){yield{path,isHole:false};yield{path:hole,isHole:true};},testPoint:p=>p.x>=0&&p.x<=500&&p.y>=0&&p.y<=400&&!(p.x>280&&p.x<380&&p.y>130&&p.y<230),sampleInterior:()=>({x:200,y:200})};
const region={document:{elevation:{bottom:7},polygonTree:tree}},flush=()=>new Promise(resolve=>setImmediate(resolve));
test('padded signed field fades the outside, suppresses hole overflow and seeded jitter stays inside with bounded populations',()=>{
 const field=buildFireBoundary(tree,100);assert.ok(fireDistance(field,{x:200,y:200})>0);assert.ok(fireDistance(field,{x:-25,y:100})<0);assert.ok(fireDistance(field,{x:330,y:180})<0);
 const x=Math.floor((330-field.bounds.x)/field.cell),y=Math.floor((180-field.bounds.y)/field.cell);assert.equal(field.data[(y*field.width+x)*4+2],255);
 const d=defaults(),a=scatterFire(tree,100,d,field),b=scatterFire(tree,100,d,field);assert.deepEqual(a,b);assert.ok(a.length>10&&a.length<=384);assert.ok(a.every(p=>tree.testPoint(p)&&p.variant>=0&&p.variant<3&&p.phase<16));
 const full=scatterFire({...tree,bounds:{x:0,y:0,width:100000,height:100000},testPoint:()=>true},100,{...d,flameDensity:6},field);assert.equal(full.length,384);
});
test('stale atlas load cannot resurrect a destroyed Fire; live copies reuse fields and share atlas resources',async()=>{
 const d=defaults(),dead=new FireVisual(region,{system:defaults()}),v=new FireVisual(region,{system:d});dead.mount(canvas.primary);v.mount(canvas.primary);const discarded=dead.boundaryTexture;dead.destroy();resolveAtlas();await flush();assert.ok(discarded.destroyed);assert.equal(dead.flames,null);assert.ok(v.flames.lower);assert.equal(loads,1);
 assert.equal(v.surfaceRoot.sortLayer,699);assert.equal(v.particlesRoot.sortLayer,701);assert.equal(v.surfaceRoot.elevation,7);
 const field=v.boundaryTexture,ground=v.ground,lower=v.flames.lower,upper=v.flames.upper,positions=v.flames.patches.map(p=>[p.x,p.y]);
 v.animate(100);const phases=v.flames.patches.map(p=>p.phase);d.coreColor='#88bbff';d.upperFraction=1;v.update({system:d});assert.equal(v.boundaryTexture,field);assert.equal(v.ground,ground);assert.equal(v.flames.lower,lower);assert.equal(v.flames.upper,upper);assert.deepEqual(v.flames.patches.map(p=>[p.x,p.y]),positions);assert.deepEqual(v.flames.patches.map(p=>p.phase),phases);assert.equal(lower.mesh.visible,false);assert.equal(upper.mesh.size,v.flames.patches.length*6);
 d.upperFraction=0;v.update({system:d});assert.equal(upper.mesh.visible,false);assert.equal(lower.mesh.size,v.flames.patches.length*6);
 d.overflow=0;v.update({system:d});const masks=v.flames.masks;assert.ok(masks.every(mask=>mask.visible));assert.equal(v.lowerFlames.mask,masks[0]);
 d.overflow=.15;v.update({system:d});assert.equal(v.lowerFlames.mask,null);assert.ok(masks.every(mask=>!mask.visible));
 const shared=lower.frames[0].baseTexture;v.destroy();v.destroy();assert.ok(field.destroyed);assert.ok(masks.every(mask=>mask.destroyed));assert.ok(!shared.destroyed);assert.equal(ticks.size,0);assert.equal(canvas.primary.children.length,0);
});
test('pause holds all clocks and frames; disabled components and invisible fire have no ticker; embers are independent',async()=>{
 const d={...defaults(),embersEnabled:true},v=new FireVisual(region,{system:d});v.mount(canvas.primary);await flush();assert.ok(v.embers.particles.length);assert.equal(ticks.size,1);
 v.animate(100);d.speed=0;v.update({system:d});const phase=v.flames.patches.map(p=>p.phase),time=v.time,ages=v.embers.particles.map(p=>p.age);v.animate(100);assert.equal(v.time,time);assert.deepEqual(v.flames.patches.map(p=>p.phase),phase);assert.deepEqual(v.embers.particles.map(p=>p.age),ages);assert.equal(ticks.size,0);
 d.speed=1;d.groundEnabled=d.flamesEnabled=false;v.update({system:d});assert.equal(v.ground.visible,false);assert.equal(v.flames.lower,null);assert.equal(ticks.size,1);
 d.embersEnabled=false;v.update({system:d});assert.equal(v.embers.particles.length,0);assert.equal(ticks.size,0);
 d.groundEnabled=true;d.opacity=0;v.update({system:d});assert.equal(ticks.size,0);d.opacity=1;d.intensity=0;v.update({system:d});assert.equal(ticks.size,0);v.destroy();
});
test('native scrollable form validates sizes, translates every control/help and exposes Fire publicly',async()=>{
 assert.throws(()=>FireBehavior.validateJoint({...defaults(),minSize:2,maxSize:1}),/InvalidSizes/);
 const d=defaults();assert.ok(!('surfaceAboveTokens'in d)&&!('particlesAboveTokens'in d));const sheet=new FireConfig();sheet.document={type:'visual-regions.fire',system:{toObject:defaults,schema:{fields:FireBehavior.defineSchema()}}};
 const c=await sheet._prepareContext({});assert.equal(c.showSurfaceControls,false);assert.ok(FireConfig.PARTS.form.classes.includes('scrollable'));
 const template=await readFile(new URL('../templates/visuals/fire.hbs',import.meta.url),'utf8'),keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);
 for(const row of [...c.colors,...c.generalControls,...c.groundControls,...c.flameControls,...c.borderControls,...c.smokeControls])keys.push(row.label,row.hint);
 for(const lang of ['en','it']){const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let value=d;for(const p of key.split('.'))value=value?.[p];assert.equal(typeof value,'string',lang+': '+key);}}
 const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');assert.ok(hooks.includes('model: FireBehavior, visual: FireVisual, sheet: FireConfig, developerOnly: false'));
 const png=await readFile(new URL('../assets/fire/fire-atlas.png',import.meta.url));assert.equal(png.readUInt32BE(16),1024);assert.equal(png.readUInt32BE(20),3072);assert.equal(png[25],6);
});

test('optional Smoke lazily creates unsigned boundary data and both native layers; pause and disable preserve Fire',async()=>{
 const d=defaults(),v=new FireVisual(region,{system:d});v.mount(canvas.primary);await flush();assert.equal(v.smoke.lower,null);assert.equal(v.smoke.texture,null);const flame=v.flames.lower,fireField=v.boundaryTexture,phase=v.flames.patches[0].phase;
 d.smokeEnabled=true;v.update({system:d});await flush();const lower=v.smoke.lower,upper=v.smoke.upper,texture=v.smoke.texture;
 assert.ok(lower.banks.mesh&&upper.banks.mesh);assert.equal(lower.content.alpha,.2);assert.equal(upper.content.alpha,.3);assert.equal(lower.veil.shader.uniforms.uBoundary,texture);assert.notEqual(texture,fireField);
 assert.equal(v.flames.lower,flame);assert.equal(v.flames.patches[0].phase,phase);v.animate(100);assert.ok(v.smoke.time>0);
 const time=v.smoke.time,age=upper.banks.particles[0].age;d.speed=0;v.update({system:d});v.animate(100);assert.equal(v.smoke.time,time);assert.equal(upper.banks.particles[0].age,age);
 d.speed=1;d.smokeSpeed=0;v.update({system:d});v.animate(100);assert.equal(v.smoke.time,time);assert.equal(upper.banks.particles[0].age,age);
 d.smokeColor='#4499aa';d.smokeLowerOpacity=0;v.update({system:d});assert.equal(v.smoke.lower,lower);assert.equal(v.smoke.texture,texture);assert.equal(lower.content.visible,false);
 d.smokeEnabled=false;v.update({system:d});assert.equal(v.smoke.lower,null);assert.ok(texture.destroyed);assert.equal(v.flames.lower,flame);assert.equal(v.boundaryTexture,fireField);
 d.smokeEnabled=true;d.smokeSpeed=.6;v.update({system:d});const pending=v.smoke.texture;v.destroy();await flush();assert.ok(pending.destroyed);assert.equal(v.smoke,null);assert.equal(ticks.size,0);
});
