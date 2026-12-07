import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
class Container {
  children=[];alpha=1;
  addChild(child) { this.children.push(child);child.parent=this;return child; }
  sortChildren() { this.children.sort((a,b)=>(a.elevation??0)-(b.elevation??0)||(a.sortLayer??0)-(b.sortLayer??0)||(a.sort??0)-(b.sort??0)); }
  destroy() {
    for(const c of [...this.children]) c.destroy();
    if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);
    this.destroyed=true;
  }
}
class Sprite extends Container {
  constructor(texture) { super();this.texture=texture;this.tint=0xffffff; }
  anchor={set(x,y=x) {this.x=x;this.y=y;}};
  position={set(x,y) { this.x=x;this.y=y; }};
}
class Graphics extends Container {
  commands=[];
  clear(){this.commands=[];return this;}
  lineStyle(){return this;}
  moveTo(...args){this.commands.push(args);return this;}
  lineTo(...args){this.commands.push(args);return this;}
  beginFill(){return this;}endFill(){return this;}
  drawCircle(...args){this.commands.push(args);return this;}
}
let loads=0;
globalThis.PIXI={Container,Sprite,Graphics,
  Rectangle:class {constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}},
  SCALE_MODES:{LINEAR:1,NEAREST:0},ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},MIPMAP_MODES:{OFF:0},
  Texture:class {
    static WHITE={};
    constructor(baseTexture,frame){Object.assign(this,{baseTexture,frame});}
    static fromBuffer(data,width,height){return new this({data,width,height},{});}
    destroy(){this.destroyed=true;}
  },
  Assets:{load:async()=>{loads++;return {width:1024,height:1024,baseTexture:{width:1024,height:1024}};}}
};
class Field {constructor(options){this.options=options;}}
globalThis.foundry={
  applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};} _processFormData(event,form,data){return data.object;}}}},
  data:{fields:{StringField:Field,NumberField:Field,BooleanField:Field,FilePathField:Field},regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},
  canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},
    rendering:{shaders:{RegionShader:class{static get defaultUniforms(){return {};}}}},
    placeables:{regions:{RegionMesh:class extends Container {
      constructor(region,Shader) {super();this.region=region;this.shader={uniforms:Shader.defaultUniforms};}
    }}}
  }
};
let developer=false;
globalThis.game={i18n:{localize:key=>key,format:key=>key},user:{isGM:true},settings:{get:()=>developer}};
const tickers=new Set();
globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:fn=>tickers.add(fn),remove:fn=>tickers.delete(fn)}}};
PIXI.Geometry=class{buffers=new Map();addAttribute(name,data){this.buffers.set(name,{data,update(){}});return this;}addIndex(){return this;}getBuffer(name){return this.buffers.get(name);}};
PIXI.Program={from:()=>({})};PIXI.MeshMaterial=class{constructor(texture,options){this.uniforms=options.uniforms;}destroy(){this.destroyed=true;}};
PIXI.Mesh=class extends Container{constructor(geometry,material){super();Object.assign(this,{geometry,material});}};
const {LavaBehavior}=await import('../scripts/behaviors/lava-behavior.js');
const {LavaVisual}=await import('../scripts/visuals/lava-visual.js');
const {LavaConfig}=await import('../scripts/sheets/lava-config.js');
const {LAVA_CRUST_ATLAS}=await import('../scripts/common.js');
const path=[{x:0,y:0},{x:500,y:0},{x:500,y:120},{x:0,y:120}];
const tree={bounds:{x:0,y:0,width:500,height:120},area:60000,*[Symbol.iterator](){yield{path};},
  testPoint:p=>p.x>=0&&p.x<=500&&p.y>=0&&p.y<=120,sampleInterior:()=>({x:250,y:60}),drawShape(){}};
const region={document:{elevation:{bottom:0},polygonTree:tree}};
const defaults=()=>Object.fromEntries(Object.entries(LavaBehavior.defineSchema()).map(([key,field])=>[key,field.options.initial]));
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('Lava now uses River-style flow textures and preserves transport phase/resources across material changes',async()=>{
 const d=defaults(),v=new LavaVisual(region,{system:d});v.mount(canvas.primary);await flush();assert.ok(v.crusts.mesh);assert.ok(v.crusts.transport.plates.length);
 const mesh=v.surface,field=v.flowTexture,geometry=v.geometry,rock=v.crusts.mesh;v.animate(100);const phase=v.flowPhase();assert.ok(phase>0);
 d.flowSpeed=0;d.color='#aabbcc';v.update({system:d});v.animate(100);assert.equal(v.flowPhase(),phase);assert.equal(v.geometry,geometry);assert.equal(v.flowTexture,field);assert.equal(v.surface,mesh);assert.equal(v.crusts.mesh,rock);
 d.inlet='custom';d.inletX=250;d.inletY=60;v.update({system:d});assert.ok(field.destroyed);assert.equal(v.field.interiorSource,true);assert.ok(v.field.nodes[v.field.roots[0]].x>100);
 const owned=v.flowTexture;v.destroy();v.destroy();assert.ok(owned.destroyed);assert.equal(canvas.primary.children.length,0);assert.equal(tickers.size,0);
});
test('crusts follow surface ordering, sparks remain separately optional, disabled atlas cannot revive a disposed batch',async()=>{
 const d={...defaults(),sparksEnabled:true,sparksDensity:10,surfaceAboveTokens:true},v=new LavaVisual(region,{system:d});v.mount(canvas.primary);await flush();assert.equal(v.surfaceRoot.sortLayer,701);assert.equal(v.particlesRoot.sortLayer,701);assert.ok(v.sparks.graphics.mask);
 d.platesEnabled=false;v.update({system:d});assert.equal(v.crusts.mesh,null);assert.equal(v.crusts.transport.plates.length,0);d.sparksEnabled=false;v.update({system:d});assert.equal(v.sparks.particles.length,0);
 d.platesEnabled=true;v.update({system:d});v.destroy();await flush();assert.equal(v.crusts,null);assert.equal(tickers.size,0);
});
test('Lava size validation, native scrollable sheet and all labels/help resolve in both languages',async()=>{
 assert.throws(()=>LavaBehavior.validateJoint({...defaults(),crustMinSize:2,crustMaxSize:1}),/InvalidCrustSize/);
 const sheet=new LavaConfig();sheet.document={type:'visual-regions.lava',system:{toObject:defaults,schema:{fields:LavaBehavior.defineSchema()}}};
 const c=await sheet._prepareContext({});assert.ok(LavaConfig.PARTS.form.classes.includes('scrollable'));
 const template=await readFile(new URL('../templates/visuals/lava.hbs',import.meta.url),'utf8');const keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);
 for(const row of [...c.flowControls,...c.materialControls,...c.reliefControls,...c.liquidControls])keys.push(row.label,row.hint);
 for(const lang of ['en','it']){const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let x=d;for(const p of key.split('.'))x=x?.[p];assert.equal(typeof x,'string',lang+': '+key);}}
 const png=await readFile(new URL('../assets/lava/crust-atlas.png',import.meta.url));assert.equal(png.readUInt32BE(16),1024);assert.equal(png.readUInt32BE(20),1024);assert.ok(LAVA_CRUST_ATLAS.endsWith('crust-atlas.png'));
});

test('manual Lava origin submission rejects the boundary and exterior using the same strict validator as River',()=>{
 const sheet=new LavaConfig();sheet.document={parent:{polygonTree:tree},system:{toObject:defaults}};
 for(const [x,y]of [[0,60],[-1,60],[250,121]])assert.throws(()=>sheet._processFormData(null,null,{object:{system:{inlet:'custom',inletX:x,inletY:y}}}),/InvalidOrigin/);
 assert.equal(sheet._processFormData(null,null,{object:{system:{inlet:'custom',inletX:250,inletY:60}}}).system.inletX,250);
});
