import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ClipperLib from 'clipper-lib';
globalThis.ClipperLib=ClipperLib;
const {insetRunePaths,measureRunePath,layoutRunes}=await import('../scripts/visuals/runes/perimeter.js');
const {runeFonts,RuneFontRegistry,loadRuneFont}=await import('../scripts/visuals/runes/fonts.js');
const atlas=JSON.parse(await readFile(new URL('../assets/runes/alcarin/atlas.json',import.meta.url),'utf8'));
const font={data:atlas,glyphs:atlas.glyphs.filter(g=>g.planeBounds)};
const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
function tree(nodes) {
  return {*[Symbol.iterator](){yield* nodes;},drawShape(){},testPoint(p){let inside=false;
    for(const node of nodes)if(ClipperLib.Clipper.PointInPolygon({X:p.x,Y:p.y},node.path.map(v=>({X:v.x,Y:v.y})))!==0)inside=!inside;
    return inside;}};
}
const outer=rect(0,0,600,400),hole=rect(200,130,160,140);
test('rectangle inset has exact distance; rounding changes corners without changing region',()=>{
  const t=tree([{path:outer,isHole:false}]),before=JSON.stringify(outer);
  const sharp=insetRunePaths(t,30,{corners:'sharp'}),rounded=insetRunePaths(t,30,{corners:'round',radius:24});
  assert.equal(sharp.length,1);assert.equal(sharp[0].length,4);
  assert.deepEqual([Math.min(...sharp[0].map(p=>p.x)),Math.max(...sharp[0].map(p=>p.x)),Math.min(...sharp[0].map(p=>p.y)),Math.max(...sharp[0].map(p=>p.y))],[30,570,30,370]);
  assert.ok(rounded[0].length>4);assert.ok(rounded[0].every(p=>t.testPoint(p)));
  assert.ok(measureRunePath(rounded[0]).length<measureRunePath(sharp[0]).length);assert.equal(JSON.stringify(outer),before);
});
test('hole offsets expand into material, can be excluded and ignore input winding',()=>{
  for(const reverse of [false,true]){
    const t=tree([{path:reverse?[...outer].reverse():outer,isHole:false},{path:reverse?[...hole].reverse():hole,isHole:true}]);
    const all=insetRunePaths(t,20,{includeHoles:true,corners:'sharp'});
    assert.equal(all.length,2);assert.equal(insetRunePaths(t,20,{includeHoles:false,corners:'sharp'}).length,1);
    const inner=all.find(p=>Math.min(...p.map(v=>v.x))>100);
    assert.equal(Math.min(...inner.map(p=>p.x)),180);assert.equal(Math.max(...inner.map(p=>p.x)),380);assert.ok(all.flat().every(p=>t.testPoint(p)));
  }
});
test('concavities and disjoint parts stay inside; narrow bridges split and exhausted areas disappear',()=>{
  const l=[{x:0,y:0},{x:400,y:0},{x:400,y:100},{x:100,y:100},{x:100,y:400},{x:0,y:400}];
  const t=tree([{path:l,isHole:false},{path:rect(500,0,100,100),isHole:false}]);
  const paths=insetRunePaths(t,20,{corners:'round',radius:12});assert.equal(paths.length,2);assert.ok(paths.flat().every(p=>t.testPoint(p)));assert.equal(insetRunePaths(t,70).length,0);
  const bridge=[{x:0,y:0},{x:100,y:0},{x:100,y:40},{x:200,y:40},{x:200,y:0},{x:300,y:0},{x:300,y:100},{x:200,y:100},{x:200,y:60},{x:100,y:60},{x:100,y:100},{x:0,y:100}];
  assert.equal(insetRunePaths(tree([{path:bridge,isHole:false}]),15).length,2);
});
test('layout is deterministic and bounded; glyph footprints stay inside the filled area',()=>{
  const t=tree([{path:outer,isHole:false},{path:hole,isHole:true}]);
  const paths=insetRunePaths(t,30,{includeHoles:true,corners:'sharp'}),a=layoutRunes(t,paths,font,24,8,true);
  assert.ok(a.count>20);assert.deepEqual(a,layoutRunes(t,paths,font,24,8,true));assert.equal(a.positions.length,a.count*8);
  assert.ok(a.uvs.every(v=>v>=0&&v<=1));assert.ok(a.indices.every(i=>i<a.count*4));
  for(let i=0;i<a.positions.length;i+=2)assert.ok(t.testPoint({x:a.positions[i],y:a.positions[i+1]}));
  assert.equal(layoutRunes(t,paths,font,24,8,true,3).count,3);assert.equal(layoutRunes(t,paths,font,1000,8).count,0);
});
test('rounded corners and narrow strips do not overlap glyph rectangles',()=>{
  const t=tree([{path:rect(0,0,250,120),isHole:false}]);
  const paths=insetRunePaths(t,45,{corners:'round',radius:24});
  const layout=layoutRunes(t,paths,font,32,0);assert.ok(layout.count>0);
  for(let i=0;i<layout.count;i++)for(let j=i+1;j<layout.count;j++){
    const quad=index=>Array.from({length:4},(_,k)=>({X:Math.round(layout.positions[index*8+k*2]*100),Y:Math.round(layout.positions[index*8+k*2+1]*100)}));
    const clipper=new ClipperLib.Clipper(),solution=[];
    clipper.AddPath(quad(i),ClipperLib.PolyType.ptSubject,true);clipper.AddPath(quad(j),ClipperLib.PolyType.ptClip,true);
    clipper.Execute(ClipperLib.ClipType.ctIntersection,solution,ClipperLib.PolyFillType.pftNonZero,ClipperLib.PolyFillType.pftNonZero);
    assert.ok(solution.every(p=>Math.abs(ClipperLib.Clipper.Area(p))<10));
  }
});
test('Alcarin atlas contains 47 rune glyphs and a matching RGBA MTSDF image',async()=>{
  assert.equal(atlas.atlas.type,'mtsdf');assert.equal(atlas.atlas.yOrigin,'bottom');assert.equal(font.glyphs.length,47);
  const png=await readFile(new URL('../assets/runes/alcarin/atlas.png',import.meta.url));
  assert.equal(png.readUInt32BE(16),atlas.atlas.width);assert.equal(png.readUInt32BE(20),atlas.atlas.height);assert.equal(png[25],6);
  for(const g of font.glyphs){assert.ok(g.unicode>=0xe000&&g.unicode<=0xe02e);assert.ok(g.atlasBounds.right<=atlas.atlas.width&&g.atlasBounds.top<=atlas.atlas.height);}
});
class Container {
  children=[];alpha=1;addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}
  destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}
}
class Buffer {constructor(data){this.data=data;}update(data){this.data=data;}}
class Geometry {attributes={};addAttribute(name,data,size){this.attributes[name]=new Buffer(data);return this;}addIndex(data){this.indices=new Buffer(data);return this;}getBuffer(name){return this.attributes[name];}getIndex(){return this.indices;}dispose(){this.disposed=true;}}
class Material {constructor(texture,{uniforms}){this.uniforms=uniforms;}destroy(){this.destroyed=true;}}
class Mesh extends Container {constructor(geometry,shader){super();Object.assign(this,{geometry,shader});}destroy(){this.geometry.dispose();super.destroy();}}
const bitmaps=[],textures=[];
globalThis.createImageBitmap=async(blob,options)=>{const bitmap={width:atlas.atlas.width,height:atlas.atlas.height};bitmaps.push({bitmap,options});return bitmap;};
class BaseTexture {constructor(bitmap,options){Object.assign(this,{width:bitmap.width,height:bitmap.height,...options});}}
class Texture {static WHITE={};constructor(baseTexture){Object.assign(this,{baseTexture,width:baseTexture.width,height:baseTexture.height});textures.push(this);}}
globalThis.PIXI={Container,Geometry,Mesh,MeshMaterial:Material,Program:{from:()=>({})},Texture,BaseTexture,LINE_JOIN:{ROUND:"round",MITER:"miter"},Graphics:class extends Container{
  commands=[];beginFill(){}endFill(){}clear(){this.commands=[];}
  lineStyle(style){this.commands.push({style});}moveTo(x,y){this.commands.push({move:[x,y]});}lineTo(x,y){this.commands.push({line:[x,y]});}closePath(){this.commands.push({close:true});}
 },
 ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0}};
class Field{constructor(options){this.options=options;}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}}},
 data:{regionBehaviors:{RegionBehaviorType:class{}},fields:{NumberField:Field,StringField:Field,BooleanField:Field}},
 applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k}};globalThis.fetch=async()=>({ok:true,json:async()=>atlas,blob:async()=>({})});
const tickers=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{add:f=>tickers.add(f),remove:f=>tickers.delete(f)}}};
const {RunesBehavior}=await import('../scripts/behaviors/runes-behavior.js');
const {RunesVisual}=await import('../scripts/visuals/runes-visual.js');
const {RunesConfig}=await import('../scripts/sheets/runes-config.js');
const defaults=()=>Object.fromEntries(Object.entries(RunesBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const flush=()=>new Promise(r=>setImmediate(r));
test('registry supports N fonts and dynamic model choices; duplicate IDs fail',()=>{
  const registry=new RuneFontRegistry();for(let i=0;i<5;i++)registry.register('font'+i,{label:'Font '+i,image:'a',metadata:'b',characters:[1]});
  assert.equal(registry.entries().length,5);assert.throws(()=>registry.register('font0',{}),/Duplicate/);
  runeFonts.register('second',{label:'Second font',image:'second.png',metadata:'second.json',characters:[0xe000]});
  assert.equal(RunesBehavior.defineSchema().font.options.choices().second,'Second font');assert.ok(!('particlesAboveTokens' in RunesBehavior.defineSchema()));
});
test('font atlases are shared data without premultiplication; unknown font IDs fail',async()=>{
  const [a,b]=await Promise.all([loadRuneFont('alcarin'),loadRuneFont('alcarin')]);assert.equal(a,b);assert.equal(a.texture.baseTexture.alphaMode,0);assert.equal(a.glyphs.length,47);
  assert.deepEqual(bitmaps[0].options,{premultiplyAlpha:"none",colorSpaceConversion:"none"});
  assert.equal(a.texture.baseTexture.resourceOptions.alphaMode,0);
  await assert.rejects(loadRuneFont('missing'),/Unknown/);
});
test('visual is rune-only; appearance and ordering update without rebuilding layout',async()=>{
  const d=defaults(),v=new RunesVisual({document:{elevation:{bottom:5},polygonTree:tree([{path:outer,isHole:false}])}},{system:d});
  v.mount(canvas.primary);await flush();assert.ok(v.runeCount>0);assert.equal(v.particlesContainer,null);assert.ok(v.runes.mask);
  const mesh=v.mesh,geometry=mesh.geometry,material=v.material;
  d.opacity=0.4;d.surfaceAboveTokens=true;d.color='#ff0000';d.animation='chase';v.update({system:d});
  assert.equal(v.mesh,mesh);assert.equal(v.container.alpha,0.4);assert.equal(v.surfaceRoot.sortLayer,701);assert.equal(v.surfaceRoot.elevation,5);
  assert.deepEqual(v.material.uniforms.uRuneColor,[1,0,0]);assert.equal(v.material.uniforms.uMode,2);
  v.animate(100);const time=v.time;assert.ok(time>0);d.animationSpeed=0;v.update({system:d});v.animate(100);assert.equal(v.time,time);
  d.inset=45;v.update({system:d});await flush();assert.notEqual(v.mesh,mesh);assert.ok(geometry.disposed&&material.destroyed);
  v.destroy();v.destroy();assert.equal(canvas.primary.children.length,0);assert.equal(tickers.size,0);assert.ok(textures.every(t=>!t.destroyed));
});
test('late loads cannot revive superseded font choices or destroyed visuals',async()=>{
  const original=fetch,pending=new Map();globalThis.fetch=path=>path.endsWith('.png')?Promise.resolve({ok:true,blob:async()=>({})}):new Promise(resolve=>pending.set(path,resolve));
  for(const id of ['late-a','late-b'])runeFonts.register(id,{label:id,image:id+'.png',metadata:id+'.json',characters:[0xe000]});
  const d={...defaults(),font:'late-a'},v=new RunesVisual({document:{elevation:{bottom:0},polygonTree:tree([{path:outer,isHole:false}])}},{system:d});
  try{v.mount(canvas.primary);d.font='late-b';v.update({system:d});pending.get('late-a.json')({ok:true,json:async()=>atlas});await flush();assert.equal(v.mesh,null);
    v.destroy();pending.get('late-b.json')({ok:true,json:async()=>atlas});await flush();assert.equal(v.mesh,null);assert.equal(tickers.size,0);
  }finally{globalThis.fetch=original;v.destroy();}
});
test('native scrollable sheet lists registered fonts and resolves all labels/help in both languages',async()=>{
  const sheet=new RunesConfig();sheet.document={type:'visual-regions.runes',system:{toObject:defaults,schema:{fields:RunesBehavior.defineSchema()}}};
  const c=await sheet._prepareContext({});assert.ok(c.fonts.length>=2);assert.ok(RunesConfig.PARTS.form.classes.includes('scrollable'));
  const template=await readFile(new URL('../templates/visuals/runes.hbs',import.meta.url),'utf8');assert.ok(!template.includes('particlesAboveTokens'));
  const keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);
  for(const row of [...c.layoutControls,...c.lightControls,...c.lineControls,...c.scrollControls])keys.push(row.label,row.hint);for(const row of [...c.corners,...c.animations])keys.push(row.label);
  for(const lang of ['en','it']){const data=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let v=data;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}}
});


test('Noto Runic is selectable and all 89 standalone rune glyphs have atlas bounds',async()=>{
  const data=JSON.parse(await readFile(new URL('../assets/runes/noto-runic/atlas.json',import.meta.url)));
  const pack=runeFonts.get('noto-runic');assert.equal(pack.label,'Noto Sans Runic');assert.equal(pack.characters.length,89);
  assert.equal(data.atlas.type,'mtsdf');assert.equal(data.glyphs.length,89);
  const codes=new Set(data.glyphs.filter(g=>g.planeBounds&&g.atlasBounds).map(g=>g.unicode));
  assert.ok(pack.characters.every(code=>codes.has(code)));
  const png=await readFile(new URL('../assets/runes/noto-runic/atlas.png',import.meta.url));
  assert.equal(png.readUInt32BE(16),data.atlas.width);assert.equal(png.readUInt32BE(20),data.atlas.height);assert.equal(png[25],6);
});


test('scroll offsets wrap at the seam and reverse while preserving glyph order',()=>{
  const t=tree([{path:outer,isHole:false}]),paths=insetRunePaths(t,30,{corners:'sharp'});
  const distance=measureRunePath(paths[0]).length;
  const a=layoutRunes(t,paths,font,24,8,true),b=layoutRunes(t,paths,font,24,8,true,2048,distance);
  assert.deepEqual(a,b);
  const forward=layoutRunes(t,paths,font,24,8,true,2048,8),backward=layoutRunes(t,paths,font,24,8,true,2048,-8);
  assert.notDeepEqual(a.positions,forward.positions);assert.notDeepEqual(forward.positions,backward.positions);
  assert.deepEqual(forward,layoutRunes(t,paths.map(measureRunePath),font,24,8,true,2048,8));
});

test('parallel lines use symmetric offsets, omit an outside line and respect toggles',async()=>{
  const d={...defaults(),linesEnabled:true,glow:0,corners:'sharp',lineDistance:20},v=new RunesVisual({document:{elevation:{bottom:0},polygonTree:tree([{path:outer,isHole:false}])}},{system:d});
  v.mount(canvas.primary);await flush();
  const moves=v.lines.commands.filter(c=>c.move).map(c=>c.move);
  assert.equal(moves.length,2);assert.equal(v.lines.commands.filter(c=>c.close).length,2);
  const xs=v.lines.commands.flatMap(c=>c.move??c.line??[]).filter((_,i)=>i%2===0);
  assert.equal(Math.min(...xs),10);assert.equal(Math.max(...xs),590);
  const geometry=v.mesh.geometry;d.lineDistance=40;v.update({system:d});
  assert.equal(v.lines.commands.filter(c=>c.close).length,1);assert.equal(v.mesh.geometry,geometry);
  d.color='#ff8000';v.update({system:d});assert.equal(v.lines.tint,0xff8000);
  d.linesEnabled=false;v.update({system:d});assert.equal(v.lines.commands.length,0);v.destroy();
});

test('inner and outer lines can be shown independently without rebuilding the runes',async()=>{
  const d={...defaults(),linesEnabled:true,glow:0,corners:'sharp',lineDistance:20},v=new RunesVisual({document:{elevation:{bottom:0},polygonTree:tree([{path:outer,isHole:false}])}},{system:d});
  v.mount(canvas.primary);await flush();const geometry=v.mesh.geometry;
  const minX=()=>Math.min(...v.lines.commands.flatMap(c=>c.move??c.line??[]).filter((_,i)=>i%2===0));
  d.outerLineEnabled=false;v.update({system:d});assert.equal(v.lines.commands.filter(c=>c.close).length,1);assert.equal(minX(),50);
  d.innerLineEnabled=false;d.outerLineEnabled=true;v.update({system:d});assert.equal(v.lines.commands.filter(c=>c.close).length,1);assert.equal(minX(),10);
  d.outerLineEnabled=false;v.update({system:d});assert.equal(v.lines.commands.length,0);
  d.innerLineEnabled=true;d.outerLineEnabled=true;v.update({system:d});assert.equal(v.lines.commands.filter(c=>c.close).length,2);
  assert.equal(v.mesh.geometry,geometry);v.destroy();
});

test('moving runes reuse the mesh, pause/resume/reverse without jumps and leave lines stationary',async()=>{
  const d={...defaults(),scrollEnabled:true,scrollSpeed:20,linesEnabled:true,animationSpeed:0},v=new RunesVisual({document:{elevation:{bottom:0},polygonTree:tree([{path:outer,isHole:false}])}},{system:d});
  v.mount(canvas.primary);await flush();const mesh=v.mesh,geometry=mesh.geometry,lines=JSON.stringify(v.lines.commands);
  const first=geometry.getBuffer('aVertexPosition').data.slice();v.animate(100);
  assert.equal(v.travel,2);assert.equal(v.time,0);assert.equal(v.mesh,mesh);assert.equal(v.mesh.geometry,geometry);
  assert.notDeepEqual(geometry.getBuffer('aVertexPosition').data,first);assert.equal(JSON.stringify(v.lines.commands),lines);
  d.scrollSpeed=0;v.update({system:d});const paused=geometry.getBuffer('aVertexPosition').data.slice();v.animate(100);
  assert.equal(v.travel,2);assert.deepEqual(geometry.getBuffer('aVertexPosition').data,paused);
  d.scrollSpeed=-20;v.update({system:d});v.animate(100);assert.equal(v.travel,0);assert.deepEqual(geometry.getBuffer('aVertexPosition').data,first);
  d.scrollEnabled=false;v.update({system:d});v.animate(100);assert.equal(v.travel,0);v.destroy();
});
