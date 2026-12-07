import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {scatterThorns,buildThornGeometry}=await import('../scripts/visuals/thorns/geometry.js');
const {buildThornHeight,loadThornsAtlas}=await import('../scripts/visuals/thorns/atlas.js');
const tree={bounds:{x:0,y:0,width:400,height:400},area:160000,testPoint:p=>p.x>=0&&p.x<=400&&p.y>=0&&p.y<=400,drawShape(){}};
const options={density:1,minSize:100,maxSize:170,seed:42,atlasRows:4};

test('scatter is reproducible, spreads over the area and randomizes size, orientation and variant',()=>{
  const a=scatterThorns(tree,100,options);assert.equal(a.length,9);assert.deepEqual(a,scatterThorns(tree,100,options));
  assert.notDeepEqual(a,scatterThorns(tree,100,{...options,seed:43}));
  assert.ok(a.every(p=>tree.testPoint(p)&&p.size>=100&&p.size<=170&&p.variant>=0&&p.variant<16));
  assert.ok(new Set(a.map(p=>p.variant)).size>4);assert.equal(new Set(a.map(p=>p.size)).size,9);
  assert.ok([0,1,2,3].every(q=>a.some(p=>(p.x>=200?1:0)+(p.y>=200?2:0)===q)));
  assert.deepEqual(a,scatterThorns({...tree,bounds:{...tree.bounds}},100,options));
});
test('counts scale by area/grid, honor density zero and cap sparse rejection work',()=>{
  assert.equal(scatterThorns(tree,100,{...options,density:0}).length,0);
  assert.equal(scatterThorns(tree,200,options).length,2);
  assert.equal(scatterThorns({...tree,area:1e9},100,{...options,density:6}).length,1024);
  let calls=0;const empty={...tree,testPoint:()=>{calls++;return false;}};
  assert.equal(scatterThorns(empty,100,options).length,0);assert.equal(calls,9*32);
});
test('concave shapes, holes and disconnected components reject invalid centers',()=>{
  const t={...tree,testPoint:p=>tree.testPoint(p)&&!(p.x>120&&p.x<280&&p.y>120&&p.y<280)};
  const a=scatterThorns(t,100,options);assert.equal(a.length,9);assert.ok(a.every(t.testPoint));
  const disjoint={...tree,testPoint:p=>tree.testPoint(p)&&(p.x<70||p.x>330)};
  const b=scatterThorns(disjoint,100,options);assert.equal(b.length,9);assert.ok(b.some(p=>p.x<70)&&b.some(p=>p.x>330));
});
test('one indexed mesh preserves patch overlap order, atlas variants and rotated shading axes',()=>{
  const patches=[{x:10,y:20,size:100,angle:0,variant:0,colorIndex:0},{x:50,y:30,size:50,angle:Math.PI/2,variant:7,colorIndex:2}];
  const g=buildThornGeometry(patches,2);assert.equal(g.positions.length,16);assert.equal(g.indices.length,12);
  assert.deepEqual([...g.positions.slice(0,2)],[-40,-30]);assert.deepEqual([...g.uvs.slice(8)],[.75,.5,1,.5,1,1,.75,1]);
  assert.ok(g.uvs.every(v=>v>=0&&v<=1));assert.ok(g.indices.every(v=>v<8));assert.ok(Math.abs(g.axes[8])<1e-6&&g.axes[9]===1);
});
test('derived height is zero in transparent gaps and rises toward a stem center',()=>{
  const width=32,height=32,pixels=new Uint8ClampedArray(width*height*4);
  for(let y=5;y<27;y++)for(let x=8;x<24;x++){const i=(y*width+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=150;pixels[i+3]=255;}
  const before=pixels.slice(),map=buildThornHeight(pixels,width,height),at=(x,y)=>map[(y*width+x)*4];
  assert.equal(at(0,0),0);assert.ok(at(16,16)>at(8,16));assert.ok(at(16,16)>0);assert.deepEqual(pixels,before);
  assert.equal(at(8,16),at(23,16));assert.ok(map.every((v,i)=>i%4!==3||v===255));
});
class Container {children=[];alpha=1;position={set(x,y){this.x=x;this.y=y;}};addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Geometry{attributes={};addAttribute(k,data,size){this.attributes[k]={data,size};return this;}addIndex(data){this.indices=data;return this;}dispose(){this.disposed=true;}}
class Material{constructor(texture,{uniforms}){this.uniforms=uniforms;}destroy(){this.destroyed=true;}}
class Mesh extends Container{constructor(geometry,shader){super();Object.assign(this,{geometry,shader});}destroy(){this.geometry.dispose();super.destroy();}}
class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}}
const textures=[];
class Texture {static WHITE={};constructor(baseTexture,frame){this.baseTexture=baseTexture;this.width=frame?.width??baseTexture.realWidth;this.height=frame?.height??baseTexture.realHeight;textures.push(this);}static fromBuffer(data,width,height){return new this({data,realWidth:width,realHeight:height});}}
let loads=0;
globalThis.PIXI={Container,Geometry,Mesh,MeshMaterial:Material,Program:{from:()=>({})},Texture,Rectangle,
 Graphics:class extends Container{beginFill(){}endFill(){}},ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0},
 Assets:{load:async()=>{loads++;return new Texture({realWidth:16,realHeight:16,resource:{source:{}}});}}};
globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(16*16*4)})})})};
class Field{constructor(options){this.options=options;}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}}},
 data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field,FilePathField:Field},regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},
 applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
let adds=0;const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>{adds++;ticks.add(f);},remove:f=>ticks.delete(f)}}};
const {ThornsBehavior}=await import('../scripts/behaviors/thorns-behavior.js');
const {WildThornsBehavior}=await import('../scripts/behaviors/wild-thorns-behavior.js');
const {WildThornsVisual}=await import('../scripts/visuals/wild-thorns-visual.js');
const {ThornsVisual}=await import('../scripts/visuals/thorns-visual.js');
const {ThornsConfig}=await import('../scripts/sheets/thorns-config.js');
const defaults=()=>Object.fromEntries(Object.entries(ThornsBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const flush=()=>new Promise(r=>setImmediate(r));
const region={document:{elevation:{bottom:7},polygonTree:tree}};

test('zero density loads nothing; shared atlas has one matched derived height texture',async()=>{
  const count=loads,v=new ThornsVisual(region,{system:{...defaults(),density:0}});v.mount(canvas.primary);await flush();assert.equal(loads,count);v.destroy();
  const [a,b]=await Promise.all([loadThornsAtlas('',4),loadThornsAtlas('',4)]);assert.equal(a,b);assert.equal(loads,count+1);
  assert.equal(a.width,16);assert.equal(a.height,16);assert.equal(a.heightTexture.baseTexture.alphaMode,0);
});
test('static whole brambles preserve geometry on material/order updates and clean up their own objects',async()=>{
  const d=defaults(),v=new ThornsVisual(region,{system:d});v.mount(canvas.primary);await flush();
  assert.ok(v.patchCount>0&&v.mesh);assert.ok(!v.branches.mask);
  assert.ok([...v.mesh.geometry.attributes.aVertexPosition.data].some((value,i)=>value<0||value>400));assert.equal(v.particlesContainer,null);assert.equal(adds,0);
  const mesh=v.mesh,geometry=mesh.geometry,material=v.material;d.color='#ff0000';d.opacity=.4;d.lightAngle=90;d.relief=0;d.surfaceAboveTokens=true;v.update({system:d});
  assert.equal(v.mesh,mesh);assert.equal(v.container.alpha,.4);assert.equal(v.surfaceRoot.sortLayer,701);assert.equal(v.surfaceRoot.elevation,7);
  assert.deepEqual([...v.material.uniforms.uBarkColors.slice(0,3)],[1,0,0]);assert.equal(v.material.uniforms.uRelief,0);assert.ok(v.material.uniforms.uLight[1]>0);
  const first=geometry.attributes.aVertexPosition.data.slice();d.seed=123;v.update({system:d});await flush();assert.notDeepEqual(v.mesh.geometry.attributes.aVertexPosition.data,first);assert.ok(geometry.disposed&&material.destroyed);
  v.destroy();v.destroy();assert.equal(canvas.primary.children.length,0);assert.ok(textures.every(t=>!t.destroyed));
});
test('superseded or destroyed visuals cannot be revived by pending atlas loads',async()=>{
  const original=PIXI.Assets.load,pending=new Map();PIXI.Assets.load=path=>new Promise(resolve=>pending.set(path,resolve));
  const d={...defaults(),texture:'late-a.png'},v=new ThornsVisual(region,{system:d}),tex=()=>new Texture({realWidth:16,realHeight:16,resource:{source:{}}});
  try{v.mount(canvas.primary);d.texture='late-b.png';v.update({system:d});pending.get('late-a.png')(tex());await flush();assert.equal(v.mesh,null);
    v.destroy();pending.get('late-b.png')(tex());await flush();assert.equal(v.mesh,null);
  }finally{v.destroy();PIXI.Assets.load=original;}
});
test('native scrollable form and all labels/help resolve; size validation and normal registry flag work',async()=>{
  const sheet=new ThornsConfig();sheet.document={type:'visual-regions.thorns',system:{toObject:defaults,schema:{fields:ThornsBehavior.defineSchema()}}};
  const c=await sheet._prepareContext({});assert.ok(ThornsConfig.PARTS.form.classes.includes('scrollable'));assert.ok(!('particlesAboveTokens' in defaults()));
  const template=await readFile(new URL('../templates/visuals/thorns.hbs',import.meta.url),'utf8');
  const keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of c.palette)keys.push(row.label);for(const row of [...c.scatterControls,...c.reliefControls,...c.windControls,...c.shadowControls])keys.push(row.label,row.hint);
  for(const lang of ['en','it']){const data=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let v=data;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}}
  assert.doesNotThrow(()=>ThornsBehavior.validateJoint(defaults()));assert.throws(()=>ThornsBehavior.validateJoint({...defaults(),minSize:200,maxSize:100}),/InvalidSizes/);
  const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');assert.match(hooks,/model: ThornsBehavior, visual: ThornsVisual, sheet: ThornsConfig, developerOnly: false/);
});


test('coverage compensates by squared size: half-size groups need four times the population',()=>{
  const t={...tree,area:1e6,bounds:{x:0,y:0,width:1000,height:1000},testPoint:p=>p.x>=0&&p.x<=1000&&p.y>=0&&p.y<=1000};
  const a=scatterThorns(t,100,{...options,density:1,minSize:100,maxSize:100});
  const b=scatterThorns(t,100,{...options,density:1,minSize:50,maxSize:50});
  assert.equal(a.length,100);assert.equal(b.length,400);
  assert.equal(a.reduce((sum,p)=>sum+p.size*p.size,0),b.reduce((sum,p)=>sum+p.size*p.size,0));
  const varied=scatterThorns(t,100,{...options,density:1,minSize:80,maxSize:120});
  const smaller=scatterThorns(t,100,{...options,density:1,minSize:40,maxSize:60});
  assert.ok(Math.abs(smaller.length-4*varied.length)<=2);
  const area=patches=>patches.reduce((sum,p)=>sum+p.size*p.size,0);
  assert.ok(Math.abs(area(smaller)/area(varied)-1)<0.1);
});

test('natural boundaries keep full quads while centers still avoid holes',()=>{
  const t={...tree,testPoint:p=>tree.testPoint(p)&&!(p.x>120&&p.x<280&&p.y>120&&p.y<280)};
  const patches=scatterThorns(t,100,{...options,density:2,minSize:100,maxSize:100});
  assert.ok(patches.every(t.testPoint));const data=buildThornGeometry(patches,4);
  assert.ok([...data.positions].some(v=>v<0||v>400));assert.equal(data.positions.length,patches.length*8);
  for(let i=0;i<patches.length;i++){
    const p=data.positions,offset=i*8;
    assert.ok(Math.abs(Math.hypot(p[offset+2]-p[offset],p[offset+3]-p[offset+1])-patches[i].size)<0.001);
  }
});


test('nonempty small regions keep one whole group at positive density; empty regions stay empty',()=>{
  const tiny={...tree,area:100,bounds:{x:0,y:0,width:10,height:10},testPoint:p=>p.x>=0&&p.x<=10&&p.y>=0&&p.y<=10};
  assert.equal(scatterThorns(tiny,100,{...options,density:.1}).length,1);
  assert.equal(scatterThorns({...tiny,area:0},100,options).length,0);
  assert.equal(scatterThorns(tiny,100,{...options,density:0}).length,0);
});


test('three colors are deterministic and balanced by group count for incomplete triples too',()=>{
  for(let count=1;count<=20;count++){
    const patches=scatterThorns(tree,100,{...options,density:count/16,minSize:100,maxSize:100});
    assert.equal(patches.length,count);const colors=[0,0,0];for(const p of patches)colors[p.colorIndex]++;
    assert.ok(Math.max(...colors)-Math.min(...colors)<=1);
    assert.deepEqual(patches,scatterThorns(tree,100,{...options,density:count/16,minSize:100,maxSize:100}));
  }
  const varied=scatterThorns({...tree,area:1e6,bounds:{x:0,y:0,width:1000,height:1000},testPoint:()=>true},100,{...options,density:2,minSize:40,maxSize:200});
  const areas=[0,0,0];for(const p of varied)areas[p.colorIndex]+=p.size*p.size;
  assert.ok(Math.max(...areas)/Math.min(...areas)<1.1);
  const g=buildThornGeometry(varied,4);assert.equal(g.colorIndices.length,varied.length*4);assert.ok(g.colorIndices.every(v=>v===0||v===1||v===2));
  assert.equal(g.locals.length,varied.length*8);assert.ok(g.locals.every(v=>v===-1||v===1));assert.ok(g.phases.every(Number.isFinite));
});

test('palette changes use uniforms and leave the same mesh and seeded scatter in place',async()=>{
  const d=defaults(),v=new ThornsVisual(region,{system:d});v.mount(canvas.primary);await flush();
  const geometry=v.mesh.geometry,first=geometry.attributes.aVertexPosition.data.slice(),colors=geometry.attributes.aColorIndex.data.slice();
  d.color='#ff0000';d.color2='#00ff00';d.color3='#0000ff';v.update({system:d});
  assert.equal(v.mesh.geometry,geometry);assert.deepEqual(geometry.attributes.aVertexPosition.data,first);assert.deepEqual(geometry.attributes.aColorIndex.data,colors);
  assert.deepEqual([...v.material.uniforms.uBarkColors],[1,0,0,0,1,0,0,0,1]);v.destroy();
});

test('optional wind starts only its ticker, preserves geometry, pauses and cleans up',async()=>{
  const d=defaults(),v=new ThornsVisual(region,{system:d});v.mount(canvas.primary);await flush();
  assert.equal(ticks.size,0);assert.equal(v.material.uniforms.uWindStrength,0);const geometry=v.mesh.geometry;
  d.windEnabled=true;v.update({system:d});assert.equal(ticks.size,1);assert.equal(v.material.uniforms.uWindStrength,.5);
  for(const tick of ticks)tick();assert.ok(v.windTime>0);assert.equal(v.mesh.geometry,geometry);
  v.windTime=Math.PI*200-.001;v.animate(100);assert.ok(v.windTime>=0&&v.windTime<1);
  const time=v.windTime;d.windSpeed=0;v.update({system:d});assert.equal(ticks.size,0);assert.equal(v.windTime,time);
  d.windSpeed=.15;v.update({system:d});assert.equal(ticks.size,1);assert.equal(v.windTime,time);
  d.windStrength=0;v.update({system:d});assert.equal(ticks.size,0);assert.equal(v.material.uniforms.uWindStrength,0);
  d.windStrength=.5;v.update({system:d});assert.equal(ticks.size,1);d.density=0;v.update({system:d});assert.equal(ticks.size,0);v.destroy();assert.equal(ticks.size,0);assert.equal(canvas.primary.children.length,0);
});

test('optional shadows on both thorn styles share branch geometry, follow wind and clean up',async()=>{
  for(const [Model,Visual]of [[ThornsBehavior,ThornsVisual],[WildThornsBehavior,WildThornsVisual]]){
    const d=Object.fromEntries(Object.entries(Model.defineSchema()).map(([k,v])=>[k,v.options.initial]));
    assert.equal(d.shadowEnabled,false);
    const v=new Visual(region,{system:d});v.mount(canvas.primary);await flush();const mesh=v.mesh,geometry=mesh.geometry;
    assert.ok(!v.shadowMesh);assert.equal(ticks.size,0);
    Object.assign(d,{shadowEnabled:true,shadowDistance:12,shadowOpacity:.35,lightAngle:0,windEnabled:true});v.update({system:d});
    assert.equal(v.shadowMesh.geometry,geometry);assert.equal(v.mesh,mesh);assert.equal(v.shadowMaterial.uniforms.uShadow,1);
    assert.equal(v.shadowMesh.position.x,-12);assert.ok(Math.abs(v.shadowMesh.position.y)<1e-6);assert.equal(v.shadowMaterial.uniforms.uShadowOpacity,.35);
    const material=v.shadowMaterial,shadow=v.shadowMesh;v.animate(100);
    assert.equal(material.uniforms.uWindTime,v.material.uniforms.uWindTime);assert.ok(material.uniforms.uWindTime>0);
    assert.equal(material.uniforms.uWindStrength,v.material.uniforms.uWindStrength);assert.equal(ticks.size,1);
    d.lightAngle=90;v.update({system:d});assert.ok(Math.abs(shadow.position.x)<1e-6);assert.equal(shadow.position.y,-12);
    d.windSpeed=0;v.update({system:d});assert.equal(ticks.size,0);const phase=material.uniforms.uWindTime;v.animate(100);assert.equal(material.uniforms.uWindTime,phase);
    d.shadowEnabled=false;v.update({system:d});assert.equal(shadow.visible,false);assert.equal(v.mesh,mesh);
    d.shadowEnabled=true;v.update({system:d});assert.equal(shadow.visible,true);assert.equal(v.shadowMesh,shadow);
    d.seed=123;v.update({system:d});await flush();assert.ok(material.destroyed&&shadow.destroyed);assert.equal(v.shadowMesh.geometry,v.mesh.geometry);
    v.destroy();v.destroy();assert.equal(canvas.primary.children.length,0);assert.equal(ticks.size,0);
  }
});
