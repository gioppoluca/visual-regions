import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ClipperLib from 'clipper-lib';
globalThis.ClipperLib=ClipperLib;
const {inscriptionArea,inscriptionSpans,scatterInscriptions,textInscriptions}=await import('../scripts/visuals/inscriptions/layout.js');
const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
function tree(nodes){
  const all=nodes.flatMap(n=>n.path),left=Math.min(...all.map(p=>p.x)),right=Math.max(...all.map(p=>p.x)),top=Math.min(...all.map(p=>p.y)),bottom=Math.max(...all.map(p=>p.y));
  return {bounds:{x:left,y:top,width:right-left,height:bottom-top},*[Symbol.iterator](){yield*nodes;},
    testPoint(p){let inside=false;for(const n of nodes)if(ClipperLib.Clipper.PointInPolygon({X:p.x,Y:p.y},n.path.map(p=>({X:p.x,Y:p.y})))!==0)inside=!inside;return inside;},
    drawShape(g){for(const n of nodes){if(n.isHole)g.beginHole();g.drawPolygon(n.path.flatMap(p=>[p.x,p.y]));if(n.isHole)g.endHole();}}};
}
const regionTree=tree([{path:rect(0,0,900,650),isHole:false},{path:rect(350,220,150,180),isHole:true}]);
const data=JSON.parse(await readFile(new URL('../assets/runes/chymic/atlas.json',import.meta.url)));
const fallbackData=JSON.parse(await readFile(new URL('../assets/runes/text-fallback/atlas.json',import.meta.url)));
const codes=[...Array.from({length:26},(_,i)=>65+i),...Array.from({length:10},(_,i)=>48+i)];
const font={definition:{id:'chymic'},data,byCode:new Map(data.glyphs.map(g=>[g.unicode,g])),glyphs:codes.map(c=>data.glyphs.find(g=>g.unicode===c)),
  fallback:{data:fallbackData,byCode:new Map(fallbackData.glyphs.map(g=>[g.unicode,g]))}};
const config={font:'chymic',mode:'random',text:'SEALED 2026!\nKEEP OUT?',runeSize:40,spacing:8,lineSpacing:12,padding:20,rotation:0,density:1.5,seed:42,randomRotation:true};

test('full-height interior spans reject an enclosed hole even when a rectangle’s corners would be outside it',()=>{
  const t=tree([{path:rect(0,0,500,400),isHole:false},{path:rect(200,100,100,100),isHole:true}]);
  const a=inscriptionArea(t,0),spans=inscriptionSpans(a,-120,20);
  assert.equal(spans.length,2);assert.ok(spans[0][1]<=-49.999);assert.ok(spans[1][0]>=49.999);
  const padded=inscriptionArea(t,20);assert.equal(padded.left,-230);assert.equal(padded.right,230);
  assert.equal(inscriptionSpans(a,-250,20).length,0);
});

test('random runes are repeatable, bounded, non-overlapping and have no partial glyphs across holes',()=>{
  const a=scatterInscriptions(regionTree,font,config,100),b=scatterInscriptions(regionTree,font,config,100);
  assert.deepEqual(a,b);assert.ok(a.count>20&&a.count<=2048);assert.notDeepEqual(a.positions,scatterInscriptions(regionTree,font,{...config,seed:77},100).positions);
  for(let i=0;i<a.positions.length;i+=2)assert.ok(regionTree.testPoint({x:a.positions[i],y:a.positions[i+1]}));
  const boxes=[];
  for(let i=0;i<a.count;i++){
    const xs=[0,2,4,6].map(k=>a.positions[i*8+k]),ys=[1,3,5,7].map(k=>a.positions[i*8+k]);
    const q={left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
    for(const p of boxes)assert.ok(q.right<=p.left||q.left>=p.right||q.bottom<=p.top||q.top>=p.bottom);
    boxes.push(q);
  }
  assert.equal(scatterInscriptions(regionTree,font,{...config,density:0},100).count,0);
});

test('random placement handles disconnected parts and rotated writing axes without escaping the Region',()=>{
  const t=tree([{path:rect(0,0,400,400),isHole:false},{path:rect(600,150,300,350),isHole:false}]);
  const a=scatterInscriptions(t,font,{...config,rotation:37,randomRotation:false,density:3},100);
  assert.ok(a.count>10);const xs=[];
  for(let i=0;i<a.positions.length;i+=2){assert.ok(t.testPoint({x:a.positions[i],y:a.positions[i+1]}));xs.push(a.positions[i]);}
  assert.ok(xs.some(x=>x<400)&&xs.some(x=>x>600));
});

test('interior text preserves complete words, explicit newlines, punctuation and readable row direction',()=>{
  const a=textInscriptions(regionTree,font,config,100),text=config.text;
  assert.equal(a.unsupported.length,0);assert.equal(a.unfitted,false);assert.equal(a.count,[...text].filter(c=>!/\s/u.test(c)).length);
  assert.ok(a.fallbacks.some(v=>v===0));
  const centers=[];
  for(let i=0;i<a.count;i++){
    const x=[0,2,4,6].reduce((n,j)=>n+a.positions[i*8+j],0)/4,y=[1,3,5,7].reduce((n,j)=>n+a.positions[i*8+j],0)/4;
    centers.push({x,y});for(let j=0;j<8;j+=2)assert.ok(regionTree.testPoint({x:a.positions[i*8+j],y:a.positions[i*8+j+1]}));
  }
  assert.ok(centers[1].x>centers[0].x);assert.ok(centers[11].y>centers[0].y);
});

test('text never truncates an inscription or drops unsupported symbols and can rotate as a block',()=>{
  assert.equal(textInscriptions(regionTree,font,{...config,text:'A🐉B'},100).count,0);
  assert.deepEqual(textInscriptions(regionTree,font,{...config,text:'A🐉B'},100).unsupported,['🐉']);
  const t=tree([{path:rect(0,0,70,50),isHole:false}]);const a=textInscriptions(t,font,{...config,text:'NO ROOM FOR THIS'},100);
  assert.equal(a.count,0);assert.equal(a.unfitted,true);
  const rotated=textInscriptions(regionTree,font,{...config,text:'AB 09!?',rotation:32},100);assert.equal(rotated.count,6);assert.equal(rotated.unfitted,false);
  for(let i=0;i<rotated.positions.length;i+=2)assert.ok(regionTree.testPoint({x:rotated.positions[i],y:rotated.positions[i+1]}));
});

class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);}}
class VertexBuffer{constructor(data){this.data=data;}update(data){this.data=data;}}
class Geometry{attributes={};addAttribute(name,data){this.attributes[name]=new VertexBuffer(data);return this;}addIndex(data){this.index=new VertexBuffer(data);return this;}getBuffer(name){return this.attributes[name];}getIndex(){return this.index;}dispose(){this.disposed=true;}}
class Material{constructor(texture,{uniforms}){this.uniforms=uniforms;}destroy(){this.destroyed=true;}}
class Mesh extends Container{constructor(geometry,material){super();this.geometry=geometry;this.shader=material;}destroy(){this.geometry.dispose();super.destroy();}}
class Field{constructor(options){this.options=options;}}
globalThis.PIXI={Container,Geometry,Mesh,MeshMaterial:Material,Program:{from:()=>({})},Graphics:class extends Container{beginFill(){}endFill(){}beginHole(){}endHole(){}drawPolygon(){}},
  BaseTexture:class{constructor(bitmap,options){Object.assign(this,bitmap,options);}},Texture:class{static WHITE={};constructor(baseTexture){Object.assign(this,{baseTexture,width:baseTexture.width,height:baseTexture.height});}},
  ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0}};
globalThis.createImageBitmap=async blob=>{const b=Buffer.from(await blob.arrayBuffer());return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)};};
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}}},
  data:{regionBehaviors:{RegionBehaviorType:class{}},fields:{NumberField:Field,StringField:Field,BooleanField:Field}},
  applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={user:{isGM:true},i18n:{localize:k=>k,format:k=>k}};globalThis.ui={notifications:{warn:()=>{}}};
globalThis.fetch=async p=>{const b=await readFile(new URL('../'+p.replace('modules/visual-regions/',''),import.meta.url));return {ok:true,json:async()=>JSON.parse(b),blob:async()=>new Blob([b])};};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};
const {InscriptionsBehavior}=await import('../scripts/behaviors/inscriptions-behavior.js');
const {InscriptionsConfig}=await import('../scripts/sheets/inscriptions-config.js');
const {InscriptionsVisual}=await import('../scripts/visuals/inscriptions-visual.js');
const {RunesBehavior}=await import('../scripts/behaviors/runes-behavior.js');
const defaults=()=>Object.fromEntries(Object.entries(InscriptionsBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const flush=()=>new Promise(r=>setImmediate(r));
const until=async predicate=>{for(let i=0;i<100&&!predicate();i++)await new Promise(r=>setTimeout(r,5));assert.ok(predicate());};

test('etching is optional and disabled by default on interior and perimeter rune styles',()=>{
  for(const Model of [InscriptionsBehavior,RunesBehavior]){
    const s=Model.defineSchema();assert.equal(s.etched.options.initial,false);assert.ok(s.etchDepth&&s.bevelWidth&&s.lightAngle);
  }
});

test('new style is static; material edits reuse geometry, font edits rebuild, and cleanup releases owned resources',async()=>{
  const d={...defaults(),...config},region={document:{elevation:{bottom:4},polygonTree:regionTree}};
  const v=new InscriptionsVisual(region,{system:d});v.mount(canvas.primary);await until(()=>!!v.mesh);
  assert.ok(v.mesh);const mesh=v.mesh,geometry=mesh.geometry,material=v.material;
  Object.assign(d,{etched:true,etchDepth:2,bevelWidth:3,lightAngle:45,color:'#ffffff',opacity:.5});v.update({system:d});
  assert.equal(v.mesh,mesh);assert.equal(v.material,material);assert.equal(material.uniforms.uEtched,1);assert.equal(material.uniforms.uEtchDepth,2);
  assert.equal(material.uniforms.uBevelWidth,3);assert.equal(v.container.alpha,.5);assert.equal(ticks.size,0);
  d.seed=99;v.update({system:d});await flush();assert.notEqual(v.mesh,mesh);assert.ok(geometry.disposed&&material.destroyed);
  v.destroy();v.destroy();assert.equal(canvas.primary.children.length,0);assert.equal(ticks.size,0);
  const late=new InscriptionsVisual(region,{system:d});late.mount(canvas.primary);late.destroy();await flush();assert.equal(late.mesh,null);assert.equal(canvas.primary.children.length,0);
});

test('registration, manifest and native sheet expose localized controls and the existing six fonts',async()=>{
  const manifest=JSON.parse(await readFile(new URL('../module.json',import.meta.url)));assert.ok('inscriptions'in manifest.documentTypes.RegionBehavior);
  const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');assert.ok(hooks.includes('model:InscriptionsBehavior,visual:InscriptionsVisual,sheet:InscriptionsConfig,developerOnly:false'));
  const sheet=new InscriptionsConfig();sheet.document={type:'visual-regions.inscriptions',system:{toObject:defaults,schema:{fields:InscriptionsBehavior.defineSchema()}}};
  const c=await sheet._prepareContext({});assert.equal(c.fonts.length,6);assert.ok(InscriptionsConfig.PARTS.form.classes.includes('scrollable'));
  const template=await readFile(new URL('../templates/visuals/inscriptions.hbs',import.meta.url),'utf8');
  const keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);
  for(const rows of [c.layoutControls,c.scatterControls,c.etchControls,c.glowControls,c.modes])for(const row of rows){keys.push(row.label);if(row.hint)keys.push(row.hint);}
  for(const lang of ['en','it']){
    const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));
    assert.ok(d.TYPES.RegionBehavior['visual-regions.inscriptions'].startsWith('Visual: '));
    for(const key of keys){let v=d;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}
  }
});
