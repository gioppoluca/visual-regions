import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {scatterBlackTentacles,blackTentacleGeometry,MAX_BLACK_TENTACLES,TENTACLE_FRAME_SCALE,LONG_TENTACLE_FRAME_SCALE} from '../scripts/visuals/black-tentacles/geometry.js';
const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const tree={bounds:{x:0,y:0,width:900,height:600},area:540000,
  *[Symbol.iterator](){yield{path:rect(0,0,900,600),isHole:false};yield{path:rect(350,200,100,200),isHole:true};},
  testPoint:p=>p.x>=0&&p.x<=900&&p.y>=0&&p.y<=600&&!(p.x>350&&p.x<450&&p.y>200&&p.y<400),drawShape(){throw new Error("The Region defines roots, never a rendering mask");}};
const options={density:.8,minSize:110,maxSize:170,seed:42,edgeInset:10};
test('fixed roots, eight variants and independent poses are reproducible and exclude holes',()=>{
  const a=scatterBlackTentacles(tree,100,options);assert.equal(a.length,43);assert.deepEqual(a,scatterBlackTentacles(tree,100,options));
  assert.notDeepEqual(a,scatterBlackTentacles(tree,100,{...options,seed:43}));assert.ok(a.every(tree.testPoint));
  assert.equal(new Set(a.map(p=>p.variant)).size,8);assert.equal(new Set(a.map(p=>p.rate)).size,3);
  assert.ok(a.every(p=>p.size>=110&&p.size<=170&&p.phase>=0&&p.phase<Math.PI*2));
  assert.equal(new Set(a.map(p=>p.angle)).size,a.length);assert.equal(new Set(a.map(p=>p.phase)).size,a.length);
});
test('random sizes cover the chosen interval, stay seeded and support an exact fixed size',()=>{
  const d={...options,minSize:100,maxSize:240},a=scatterBlackTentacles(tree,100,d),sizes=a.map(p=>p.size);
  assert.ok(Math.min(...sizes)<105);assert.ok(Math.max(...sizes)>235);assert.ok(new Set(sizes).size>30);
  assert.deepEqual(a,scatterBlackTentacles(tree,100,d));
  assert.ok(scatterBlackTentacles(tree,100,{...d,minSize:140,maxSize:140}).every(p=>p.size===140));
});
test('seeded mirror mixes both directions and is stored once per fixed quad',()=>{
  const points=scatterBlackTentacles(tree,100,options),g=blackTentacleGeometry(points);
  assert.deepEqual(new Set(points.map(p=>p.mirror)),new Set([-1,1]));
  assert.deepEqual(points,scatterBlackTentacles(tree,100,{...options,randomMirror:false}));
  for(let i=0;i<points.length;i++)assert.deepEqual(Array.from(g.mirrors.slice(i*4,i*4+4)),Array(4).fill(points[i].mirror));
});
test('density, grid scaling, tiny regions and rejection work remain bounded',()=>{
  assert.equal(scatterBlackTentacles(tree,100,{...options,density:0}).length,0);
  assert.equal(scatterBlackTentacles({...tree,area:0},100,options).length,0);
  assert.equal(scatterBlackTentacles({...tree,area:1},100,options).length,1);
  const scaled=scatterBlackTentacles(tree,200,options);assert.ok(scaled.length>0&&scaled.length<=11);assert.ok(scaled.every(p=>p.size>=220&&p.size<=340));
  assert.equal(scatterBlackTentacles({...tree,area:1e9},100,options).length,MAX_BLACK_TENTACLES);
  let calls=0;assert.equal(scatterBlackTentacles({...tree,testPoint:()=>{calls++;return false;}},100,options).length,0);assert.equal(calls,43*32);
});
test('sprite playback uses fixed-size quads with a ground anchor shared by all four vertices',()=>{
  const points=scatterBlackTentacles({...tree,area:1e9},100,options),g=blackTentacleGeometry(points);
  assert.equal(g.positions.length,points.length*8);assert.equal(g.indices.length,points.length*6);
  assert.ok(g.indices.every(i=>i<points.length*4));assert.ok(g.positions.every(Number.isFinite));
  for(let i=0;i<points.length;i++){
    const p=points[i],j=i*8;
    assert.ok(Math.abs((g.positions[j]+g.positions[j+4])/2-p.x)<.001);assert.ok(Math.abs((g.positions[j+1]+g.positions[j+5])/2-p.y)<.001);
    assert.ok(Math.abs(Math.hypot(g.positions[j+2]-g.positions[j],g.positions[j+3]-g.positions[j+1])-p.size*TENTACLE_FRAME_SCALE*(p.variant===2?LONG_TENTACLE_FRAME_SCALE:1))<.001);
    for(let k=0;k<4;k++){assert.ok(Math.abs(g.centers[j+k*2]-p.x)<.001);assert.ok(Math.abs(g.centers[j+k*2+1]-p.y)<.001);}
  }
});
test('root inset respects outer edges and holes without squeezing large bodies into the center',()=>{
  const points=scatterBlackTentacles(tree,100,{...options,edgeInset:20});
  for(const p of points){
    const radius=20;
    assert.ok(p.x>=radius&&p.y>=radius&&p.x<=900-radius&&p.y<=600-radius);
    const dx=Math.max(350-p.x,0,p.x-450),dy=Math.max(200-p.y,0,p.y-400);assert.ok(Math.hypot(dx,dy)>=radius);
  }
  const large=scatterBlackTentacles(tree,100,{...options,minSize:400,maxSize:400,edgeInset:0});
  const small=scatterBlackTentacles(tree,100,{...options,minSize:30,maxSize:30,edgeInset:0});
  assert.deepEqual(large.map(p=>[p.x,p.y]),small.map(p=>[p.x,p.y]));
  const vertices=blackTentacleGeometry(large).positions;assert.ok(vertices.some((v,i)=>v<0||v>(i%2?600:900)));
  assert.ok(large.some(p=>p.x<50));assert.ok(large.some(p=>p.x>850));assert.ok(large.some(p=>p.y<50));assert.ok(large.some(p=>p.y>550));
  const narrow={...tree,bounds:{x:0,y:0,width:40,height:400},area:16000,*[Symbol.iterator](){yield{path:rect(0,0,40,400)};}};
  assert.ok(scatterBlackTentacles(narrow,100,options).length>0);
  assert.equal(scatterBlackTentacles(narrow,100,{...options,edgeInset:25}).length,0);
  const scaled=scatterBlackTentacles(tree,200,{...options,edgeInset:20});assert.ok(scaled.every(p=>p.x>=40&&p.y>=40&&p.x<=860&&p.y<=560));
});

class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Geometry{attributes={};refCount=0;addAttribute(k,data,size){this.attributes[k]={data,size};return this;}addIndex(data){this.indices=data;return this;}dispose(){this.disposed=true;}}
class Material{constructor(texture,{uniforms}){this.uniforms=uniforms;}destroy(){this.destroyed=true;}}
class Mesh extends Container{constructor(geometry,shader){super();Object.assign(this,{geometry,shader});geometry.refCount++;}destroy(){if(--this.geometry.refCount===0)this.geometry.dispose();super.destroy();}}
let loads=0;const atlases=[];
globalThis.fetch=async()=>{loads++;return {ok:true,blob:async()=>({})};};
globalThis.createImageBitmap=async()=>({width:4,height:4,close(){}});
globalThis.document={createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(64).fill(255)})})})};
globalThis.PIXI={Container,Geometry,Mesh,MeshMaterial:Material,Program:{from:()=>({})},Texture:{WHITE:{},fromBuffer:()=>{const atlas={destroy(){this.destroyed=true;}};atlases.push(atlas);return atlas;}},FORMATS:{RG:33319},TYPES:{UNSIGNED_BYTE:5121},ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{ON:1},Graphics:class extends Container{beginFill(){}endFill(){}},Assets:{load:async()=>{loads++;return atlas;}}};
class Field{constructor(options){this.options=options;}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}}},
  data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field},regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},
  applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};
const {BlackTentaclesBehavior}=await import('../scripts/behaviors/black-tentacles-behavior.js');
const {BlackTentaclesVisual}=await import('../scripts/visuals/black-tentacles-visual.js');
const {BlackTentaclesConfig}=await import('../scripts/sheets/black-tentacles-config.js');
const defaults=()=>Object.fromEntries(Object.entries(BlackTentaclesBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const flush=()=>new Promise(r=>setImmediate(r)),region={document:{elevation:{bottom:7},polygonTree:tree}};
test('zero density loads no sprites and starts no ticker',async()=>{
  const before=loads,v=new BlackTentaclesVisual(region,{system:{...defaults(),density:0}});v.mount(canvas.primary);await flush();
  assert.equal(loads,before);assert.equal(v.tentacleCount,0);assert.equal(ticks.size,0);v.destroy();
});
test('unmasked smoke stays beneath unmasked tentacles; colors and playback preserve the scatter',async()=>{
  const d=defaults(),v=new BlackTentaclesVisual(region,{system:d});v.mount(canvas.primary);await flush();
  assert.equal(v.meshes.length,2);assert.equal(v.materials.length,2);assert.ok(!v.shadow);
  assert.equal(v.smokeBack.geometry,v.mesh.geometry);assert.equal(v.mesh.geometry.refCount,2);assert.ok(v.effect.children.indexOf(v.smokeBack)<v.effect.children.indexOf(v.mesh));assert.ok(!v.smokeFront);assert.ok(!v.effect.mask&&!v.container.mask&&!v.surfaceRoot.mask);
  const mesh=v.mesh,geometry=mesh.geometry,positions=geometry.attributes.aVertexPosition.data.slice();v.animate(100);assert.ok(v.time>0);
  Object.assign(d,{color:'#00ff00',smokeColor:'#ff0000',opacity:.5,smokeSize:140,surfaceAboveTokens:true});v.update({system:d});
  assert.equal(v.mesh,mesh);assert.deepEqual(v.materials[1].uniforms.uTentacleColor,[0,1,0]);assert.deepEqual(v.materials[0].uniforms.uSmokeColor,[1,0,0]);
  assert.equal(v.materials[0].uniforms.uSmokeScale,1.4);assert.equal(v.container.alpha,.5);assert.equal(v.surfaceRoot.sortLayer,701);assert.equal(v.surfaceRoot.elevation,7);
  assert.deepEqual(geometry.attributes.aVertexPosition.data,positions);assert.equal(ticks.size,1);
  assert.equal(v.materials[1].uniforms.uMirrorEnabled,1);
  d.randomMirror=false;v.update({system:d});assert.equal(v.materials[1].uniforms.uMirrorEnabled,0);assert.equal(v.mesh.geometry,geometry);
  d.randomMirror=true;v.update({system:d});assert.equal(v.materials[1].uniforms.uMirrorEnabled,1);assert.deepEqual(geometry.attributes.aVertexPosition.data,positions);
  d.speed=0;v.update({system:d});const phase=v.time;v.animate(100);assert.equal(v.time,phase);assert.equal(ticks.size,0);
  d.speed=.2;v.update({system:d});assert.equal(ticks.size,1);v.animate(100);assert.ok(v.time>phase);
  for(const material of v.materials)assert.equal(material.uniforms.uTime,v.time);
  d.smokeEnabled=false;v.update({system:d});assert.equal(v.smokeBack.visible,false);assert.equal(ticks.size,1);
  d.opacity=0;v.update({system:d});assert.equal(ticks.size,0);
  const materials=[...v.materials],smoke=v.smokeBack.geometry;v.destroy();v.destroy();
  assert.equal(geometry.refCount,0);assert.equal(smoke.refCount,0);assert.ok(geometry.disposed&&smoke.disposed);
  assert.ok(materials.every(m=>m.destroyed));assert.ok(atlases.every(a=>!a.destroyed));assert.equal(canvas.primary.children.length,0);assert.equal(ticks.size,0);
});
test('layout changes release old meshes and pending loads cannot revive a destroyed effect',async()=>{
  const d=defaults(),v=new BlackTentaclesVisual(region,{system:d});v.mount(canvas.primary);await flush();const g=v.mesh.geometry;
  d.edgeInset=100;v.update({system:d});await flush();assert.notEqual(v.mesh.geometry,g);assert.ok(g.disposed);
  const insetGeometry=v.mesh.geometry;d.seed=2;v.update({system:d});await flush();assert.notEqual(v.mesh.geometry,insetGeometry);assert.ok(insetGeometry.disposed);v.destroy();
  const late=new BlackTentaclesVisual(region,{system:defaults()});
  late.mount(canvas.primary);late.config.seed=4;late.update(late.behavior);late.destroy();
  await flush();assert.equal(late.mesh,null);assert.equal(late.meshes.length,0);assert.equal(ticks.size,0);
});
test('native scrollable form exposes localized controls and the public v14 behavior',async()=>{
  const sheet=new BlackTentaclesConfig();sheet.document={type:'visual-regions.blackTentacles',system:{toObject:defaults,schema:{fields:BlackTentaclesBehavior.defineSchema()}}};
  const c=await sheet._prepareContext({}),template=await readFile(new URL('../templates/visuals/black-tentacles.hbs',import.meta.url),'utf8');
  assert.ok(BlackTentaclesConfig.PARTS.form.classes.includes('scrollable'));assert.ok(!('particlesAboveTokens'in defaults()));
  const keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);
  for(const row of [...c.layoutControls,...c.motionControls,...c.smokeControls])keys.push(row.label,row.hint);
  for(const lang of ['en','it']){
    const data=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));
    for(const key of keys){let v=data;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}
    assert.ok(data.TYPES.RegionBehavior['visual-regions.blackTentacles'].startsWith('Visual: '));
  }
  assert.doesNotThrow(()=>BlackTentaclesBehavior.validateJoint(defaults()));assert.throws(()=>BlackTentaclesBehavior.validateJoint({...defaults(),minSize:200,maxSize:100}),/InvalidSizes/);
  const manifest=JSON.parse(await readFile(new URL('../module.json',import.meta.url)));assert.ok('blackTentacles'in manifest.documentTypes.RegionBehavior);
  const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');assert.ok(hooks.includes('model:BlackTentaclesBehavior,visual:BlackTentaclesVisual,sheet:BlackTentaclesConfig,developerOnly:false'));
});
test('eight HD atlases contain complete sequences, baked ground shadows and rendered 3D provenance',async()=>{
  for(let i=1;i<=8;i++){
    const png=await readFile(new URL(`../assets/black-tentacles/motion-hd-${i}.png`,import.meta.url));assert.equal(png[25],6);
    assert.equal(png.readUInt32BE(16),3840);assert.equal(png.readUInt32BE(20),3840);
  }
  const metadata=JSON.parse(await readFile(new URL('../assets/black-tentacles/animation.json',import.meta.url)));
  assert.equal(metadata.framesPerVariant,96);assert.equal(metadata.cellSize,384);assert.equal(metadata.bakedGroundShadow,true);assert.equal(metadata.variants,8);assert.ok(metadata.max_arc_length_error<1e-5);assert.equal(metadata.max_root_error,0);
  for(const v of metadata.variantChecks){assert.ok(v.distinctFrames>=95);assert.equal(v.rootAlphaMin,255);assert.equal(v.edgeAlphaMax,0);assert.ok(v.minVisiblePixels>100);assert.ok(v.minBakedShadowPixels>10);}
  for(const motion of metadata.motionChecks.slice(4)){assert.equal(motion.actions.length,3);assert.ok(motion.headingCoverageDegrees>270);assert.ok(motion.maxTipHeight-motion.minTipHeight>1.5);assert.ok(motion.maxTipReach>2.4);}
  const [up,snake,wave,whip]=metadata.motionChecks;
  assert.deepEqual(up.actions,['overhead grasp']);assert.ok(up.minTipHeight>2.4&&up.maxTipHeight>3.1);
  assert.deepEqual(snake.actions,['ground scouting']);assert.ok(snake.maxTipHeight<.7&&snake.minTipReach>2.5);
  assert.equal(wave.bodyLength/3.4,4.8/3.4);assert.ok(wave.maxTipHeight-wave.minTipHeight>1);assert.ok(Math.max(...wave.midpointHeights)-Math.min(...wave.midpointHeights)>1.4);
  assert.ok(wave.minTipReach>3.5);assert.equal(wave.cameraScale/up.cameraScale,LONG_TENTACLE_FRAME_SCALE);
  assert.deepEqual(whip.actions,['whip crack','whip crack']);
  const speed=whip.tipPositions.map((p,i)=>Math.hypot(...p.map((v,k)=>v-whip.tipPositions[(i+95)%96][k])));
  assert.ok(Math.max(...speed.slice(0,48))>.8&&Math.max(...speed.slice(48))>.8);
  assert.ok(Math.max(...speed)>3*[...speed].sort((a,b)=>a-b)[48]);
  assert.ok(!('sway'in defaults())&&!('emergeEnabled'in defaults()));
});
