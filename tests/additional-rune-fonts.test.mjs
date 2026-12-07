import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ClipperLib from 'clipper-lib';
globalThis.ClipperLib=ClipperLib;
class Field{constructor(options){this.options=options;}}
globalThis.foundry={data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field},regionBehaviors:{RegionBehaviorType:class{}}},
  canvas:{primary:{PrimaryCanvasParticleContainer:class{}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k}};
const bitmapOptions=[];
globalThis.createImageBitmap=async(blob,options)=>{
  bitmapOptions.push(options);const data=Buffer.from(await blob.arrayBuffer());return {width:data.readUInt32BE(16),height:data.readUInt32BE(20)};
};
globalThis.PIXI={BaseTexture:class{constructor(bitmap,options){Object.assign(this,bitmap,options);}},Texture:class{
  constructor(baseTexture){Object.assign(this,{baseTexture,width:baseTexture.width,height:baseTexture.height});}},
  ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0}};
const {runeFonts,loadRuneFont}=await import('../scripts/visuals/runes/fonts.js');
const {RunesBehavior}=await import('../scripts/behaviors/runes-behavior.js');
const {ArcaneRunesBehavior}=await import('../scripts/behaviors/arcane-runes-behavior.js');
const {RunesConfig}=await import('../scripts/sheets/runes-config.js');
const {ArcaneRunesConfig}=await import('../scripts/sheets/arcane-runes-config.js');
const {insetRunePaths,layoutRunes}=await import('../scripts/visuals/runes/perimeter.js');
const ids=['chymic','umberune','hayghin-daedric'];
const codes=[...Array.from({length:26},(_,i)=>65+i),...Array.from({length:10},(_,i)=>48+i)];
const counts=new Map();
globalThis.fetch=async path=>{
  counts.set(path,(counts.get(path)??0)+1);
  const relative=path.replace('modules/visual-regions/','');const data=await readFile(new URL('../'+relative,import.meta.url));
  return {ok:true,json:async()=>JSON.parse(data),blob:async()=>new Blob([data])};
};
const loaded=new Map();

test('all six fonts are selectable without changing the existing default fonts',()=>{
  assert.equal(runeFonts.entries().length,6);
  const defaults=Model=>Object.fromEntries(Object.entries(Model.defineSchema()).map(([k,v])=>[k,v.options.initial]));
  assert.equal(defaults(RunesBehavior).font,'alcarin');assert.equal(defaults(ArcaneRunesBehavior).font,'arcane-sigils');
  for(const id of ids){
    assert.ok(RunesBehavior.defineSchema().font.options.choices()[id]);assert.ok(ArcaneRunesBehavior.defineSchema().font.options.choices()[id]);
    assert.deepEqual(runeFonts.get(id).characters,codes);
  }
});

for(const id of ids)test(`${id}: real atlas and metadata load once, preserve distances and contain every selected glyph`,async()=>{
  const pack=runeFonts.get(id),promise=loadRuneFont(id);assert.equal(promise,loadRuneFont(id));
  const font=await promise;loaded.set(id,font);assert.equal(await loadRuneFont(id),font);
  assert.equal(font.data.atlas.type,'mtsdf');assert.equal(font.data.atlas.yOrigin,'bottom');
  assert.equal(font.texture.width,font.data.atlas.width);assert.equal(font.texture.height,font.data.atlas.height);
  assert.equal(font.glyphs.length,36);assert.deepEqual(new Set(font.glyphs.map(g=>g.unicode)),new Set(codes));
  assert.equal(counts.get(pack.image),1);assert.equal(counts.get(pack.metadata),1);
  const png=await readFile(new URL(`../assets/runes/${id}/atlas.png`,import.meta.url));assert.equal(png[25],6);
  for(const glyph of font.glyphs){
    const b=glyph.atlasBounds,p=glyph.planeBounds;
    assert.ok(b.left>=0&&b.bottom>=0&&b.right<=font.texture.width&&b.top<=font.texture.height);
    assert.ok(b.right>b.left&&b.top>b.bottom&&p.right>p.left&&p.top>p.bottom&&glyph.advance>0);
  }
  const options=bitmapOptions.at(-1);assert.equal(options.premultiplyAlpha,'none');assert.equal(options.colorSpaceConversion,'none');
  const license=await readFile(new URL(`../assets/runes/${id}/OFL.txt`,import.meta.url),'utf8');
  assert.ok(license.includes('Copyright'));assert.ok(license.includes('SIL OPEN FONT LICENSE'));
  assert.ok(license.includes(id==='hayghin-daedric'?'Duffner':'Howard A. Kistler'));
});

test('each font fits concave boundaries and holes, and scroll offsets change positions',async()=>{
  const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
  const nodes=[{path:[{x:0,y:0},{x:650,y:0},{x:650,y:260},{x:500,y:260},{x:500,y:500},{x:0,y:500}],isHole:false},
    {path:rect(190,130,130,150),isHole:true}];
  const tree={*[Symbol.iterator](){yield*nodes;},testPoint(p){let inside=false;for(const n of nodes)
    if(ClipperLib.Clipper.PointInPolygon({X:p.x,Y:p.y},n.path.map(p=>({X:p.x,Y:p.y})))!==0)inside=!inside;return inside;}};
  const paths=insetRunePaths(tree,30,{includeHoles:true,corners:'round',radius:24});assert.equal(paths.length,2);
  for(const id of ids){
    const font=loaded.get(id)??await loadRuneFont(id),a=layoutRunes(tree,paths,font,24,8),b=layoutRunes(tree,paths,font,24,8,false,2048,10);
    assert.ok(a.count>12,id);assert.notDeepEqual(a.positions,b.positions);
    assert.ok(a.uvs.every(v=>v>=0&&v<=1));assert.ok(a.indices.every(v=>v<a.count*4));
    for(let i=0;i<a.positions.length;i+=2)assert.ok(tree.testPoint({x:a.positions[i],y:a.positions[i+1]}),id);
  }
});

test('Perimeter runes and Arcane runes sheets expose every new font and retain selection',async()=>{
  for(const [Sheet,Model,type]of [[RunesConfig,RunesBehavior,'runes'],[ArcaneRunesConfig,ArcaneRunesBehavior,'arcaneRunes']])for(const id of ids){
    const sheet=new Sheet(),data=Object.fromEntries(Object.entries(Model.defineSchema()).map(([k,v])=>[k,v.options.initial]));data.font=id;
    sheet.document={type:`visual-regions.${type}`,system:{toObject:()=>data,schema:{fields:Model.defineSchema()}}};
    const c=await sheet._prepareContext({});assert.equal(c.fonts.length,6);
    assert.deepEqual(c.fonts.filter(f=>f.selected).map(f=>f.value),[id]);
  }
});
