import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ClipperLib from 'clipper-lib';
globalThis.ClipperLib=ClipperLib;
const {resolveRuneText,layoutRuneText}=await import('../scripts/visuals/runes/text.js');
const {layoutRunes,insetRunePaths,measureRunePath}=await import('../scripts/visuals/runes/perimeter.js');
const ids=['alcarin','noto-runic','arcane-sigils','chymic','umberune','hayghin-daedric'];
async function pack(id){
  const data=JSON.parse(await readFile(new URL(`../assets/runes/${id}/atlas.json`,import.meta.url)));
  const byCode=new Map(data.glyphs.map(g=>[g.unicode,g]));
  return {definition:{id},data,byCode,glyphs:data.glyphs.filter(g=>g.planeBounds&&g.atlasBounds)};
}
const fallback=await pack('text-fallback'),fonts=new Map();
for(const id of ids)fonts.set(id,{...await pack(id),fallback});
const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const tree={testPoint:p=>p.x>=0&&p.x<=3000&&p.y>=0&&p.y<=1000};
const paths=[rect(100,100,2800,800)];
const asciiPunctuation='!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';
const typographic='¡¿«»‐‑‒–—―‘’‚‛“”„‟•…′″‹›⁄';

test('all fonts resolve Latin A-Z/a-z, digits, spaces, ASCII punctuation and typographic punctuation',()=>{
  for(const [id,font]of fonts){
    const text='ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 '+asciiPunctuation+typographic;
    const r=resolveRuneText(font,text);assert.deepEqual(r.unsupported,[],id);assert.equal(r.entries.length,[...text].length,id);
    assert.equal(r.entries.filter(e=>e===null).length,3);
    assert.ok(r.entries.filter(Boolean).every(e=>e.glyph.planeBounds&&e.glyph.atlasBounds));
  }
});

test('symbol fonts use stable A-Z substitutions; native characters remain directly addressable',()=>{
  for(const [id,start]of [['alcarin',0xe000],['noto-runic',0x16a0],['arcane-sigils',0xe100]]){
    const r=resolveRuneText(fonts.get(id),'AaZz');assert.deepEqual(r.entries.map(e=>e.glyph.unicode),[start,start,start+25,start+25]);
    const native=String.fromCodePoint(start+3);assert.equal(resolveRuneText(fonts.get(id),native).entries[0].glyph.unicode,start+3);
    assert.equal(resolveRuneText(fonts.get(id),'5').entries[0].source,1);
  }
  assert.notDeepEqual(fonts.get('arcane-sigils').byCode.get(0xe118).atlasBounds,fonts.get('arcane-sigils').byCode.get(0xe119).atlasBounds);
});

test('native case variants and punctuation take priority; missing punctuation uses readable fallback',()=>{
  assert.equal(resolveRuneText(fonts.get('chymic'),'!?').entries.every(e=>e.source===0),true);
  assert.equal(resolveRuneText(fonts.get('umberune'),'!?').entries.every(e=>e.source===1),true);
  for(const id of ['chymic','umberune','hayghin-daedric'])assert.ok(resolveRuneText(fonts.get(id),'Az09').entries.every(e=>e.source===0));
  const font=fonts.get('hayghin-daedric');
  assert.notDeepEqual(font.byCode.get(68).atlasBounds,font.byCode.get(100).atlasBounds);
  assert.deepEqual(fonts.get('chymic').byCode.get(65).atlasBounds,fonts.get('chymic').byCode.get(97).atlasBounds);
});

test('unsupported characters are reported and never produce a silently shortened inscription',()=>{
  const f=fonts.get('chymic'),r=resolveRuneText(f,'A 🐉 A 🐉');assert.deepEqual(r.unsupported,['🐉']);
  const layout=layoutRuneText(tree,paths,f,24,8,{text:'A🐉B'});assert.equal(layout.count,0);assert.deepEqual(layout.unsupported,['🐉']);
});

test('custom layout keeps spaces, punctuation baseline and complete copies; repeat and caps are bounded',()=>{
  const f=fonts.get('umberune'),a=layoutRuneText(tree,paths,f,24,8,{text:'AB'}),b=layoutRuneText(tree,paths,f,24,8,{text:'A B'});
  assert.equal(a.count,2);assert.equal(b.count,2);
  const xcenter=(layout,index)=>[0,2,4,6].reduce((n,i)=>n+layout.positions[index*8+i],0)/4;
  assert.ok(xcenter(b,1)-xcenter(b,0)>1.5*(xcenter(a,1)-xcenter(a,0)));
  const punct=layoutRuneText(tree,paths,f,24,8,{text:'A.'});assert.equal(punct.count,2);
  const ycenter=i=>[1,3,5,7].reduce((n,j)=>n+punct.positions[i*8+j],0)/4;
  assert.ok(ycenter(1)>ycenter(0));assert.equal(punct.fallbacks[4],1);
  const repeated=layoutRuneText(tree,paths,f,24,8,{text:'AB',repeat:true});assert.ok(repeated.count>2);assert.equal(repeated.count%2,0);
  const capped=layoutRuneText(tree,paths,f,24,8,{text:'AB',repeat:true,limit:3});assert.equal(capped.count,2);
  const short=layoutRuneText(tree,[rect(100,100,50,50)],f,100,10,{text:'THIS DOES NOT FIT'});
  assert.equal(short.count,0);assert.equal(short.unfitted,1);assert.equal(short.positions.length,0);
});

test('custom text stays within concave shapes and holes, preserves order and supports scrolling',()=>{
  const nodes=[{path:[{x:0,y:0},{x:1200,y:0},{x:1200,y:500},{x:850,y:500},{x:850,y:800},{x:0,y:800}],isHole:false},
    {path:rect(250,230,200,230),isHole:true}];
  const t={*[Symbol.iterator](){yield*nodes;},testPoint(p){let inside=false;for(const n of nodes)
    if(ClipperLib.Clipper.PointInPolygon({X:p.x,Y:p.y},n.path.map(p=>({X:p.x,Y:p.y})))!==0)inside=!inside;return inside;}};
  const p=insetRunePaths(t,40,{includeHoles:true,corners:'round',radius:24}).map(measureRunePath);
  for(const [id,f]of fonts){
    const a=layoutRuneText(t,p,f,20,8,{text:'AZ09!?',repeat:true}),b=layoutRuneText(t,p,f,20,8,{text:'AZ09!?',repeat:true,travel:7});
    assert.ok(a.count>=6,id);assert.equal(a.count%6,0,id);assert.notDeepEqual(a.positions,b.positions);
    for(let i=0;i<a.positions.length;i+=2)assert.ok(t.testPoint({x:a.positions[i],y:a.positions[i+1]}),id);
    assert.ok(a.uvs.every(v=>v>=0&&v<=1));assert.ok(a.indices.every(v=>v<a.count*4));
  }
});

test('text rendering does not alter the legacy decorative sequence or expose punctuation to it',()=>{
  for(const id of ['chymic','umberune','hayghin-daedric']){
    const f=fonts.get(id),codes=[...Array.from({length:26},(_,i)=>65+i),...Array.from({length:10},(_,i)=>48+i)];
    f.glyphs=codes.map(c=>f.byCode.get(c));
    const a=layoutRunes(tree,paths,f,24,8);layoutRuneText(tree,paths,f,24,8,{text:'Hello!?'});
    assert.deepEqual(a,layoutRunes(tree,paths,f,24,8));assert.equal(f.glyphs.length,36);
  }
});
