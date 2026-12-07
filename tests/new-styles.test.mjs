import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ClipperLib from 'clipper-lib';
globalThis.ClipperLib=ClipperLib;
class Container{
  children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}
  destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);}
}
class Field{constructor(options){this.options=options;}}
class RegionShader{static get defaultUniforms(){return {};}}
class Texture{
  static WHITE={};static fromBuffer(data,width,height){return new this({data,width,height});}
  constructor(baseTexture){Object.assign(this,{baseTexture,width:baseTexture.width,height:baseTexture.height});}
  destroy(){this.destroyed=true;}
}
class RegionMesh extends Container{constructor(region,Shader){super();this.shader={uniforms:Shader.defaultUniforms};this.Shader=Shader;}}
globalThis.PIXI={Container,Texture,BaseTexture:class{constructor(bitmap,options){Object.assign(this,{...bitmap,...options});}},
  ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0}};
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},
  placeables:{regions:{RegionMesh}},rendering:{shaders:{RegionShader}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field,FilePathField:Field},
  regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};
const {WildThornsBehavior}=await import('../scripts/behaviors/wild-thorns-behavior.js');
const {CrystalFrostBehavior}=await import('../scripts/behaviors/crystal-frost-behavior.js');
const {ArcaneRunesBehavior}=await import('../scripts/behaviors/arcane-runes-behavior.js');
const {BasaltLavaBehavior}=await import('../scripts/behaviors/basalt-lava-behavior.js');
const {CrystalFrostVisual}=await import('../scripts/visuals/crystal-frost-visual.js');
const {BasaltLavaVisual}=await import('../scripts/visuals/basalt-lava-visual.js');
const {FrostShader}=await import('../scripts/visuals/frost/frost-shader.js');
const {LavaCracksShader}=await import('../scripts/visuals/lava-cracks/lava-cracks-shader.js');
const {runeFonts,loadRuneFont}=await import('../scripts/visuals/runes/fonts.js');
const {insetRunePaths,layoutRunes}=await import('../scripts/visuals/runes/perimeter.js');
const defaults=Model=>Object.fromEntries(Object.entries(Model.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const path=[{x:0,y:0},{x:500,y:0},{x:500,y:400},{x:300,y:400},{x:300,y:300},{x:0,y:300}];
const hole=[{x:330,y:80},{x:400,y:80},{x:400,y:160},{x:330,y:160}];
const inside=(p,points)=>ClipperLib.Clipper.PointInPolygon({X:p.x,Y:p.y},points.map(v=>({X:v.x,Y:v.y})))!==0;
const tree={bounds:{x:0,y:0,width:500,height:400},testPoint:p=>inside(p,path)&&!inside(p,hole),
  *[Symbol.iterator](){yield{path,isHole:false};yield{path:hole,isHole:true};}};
const region={document:{elevation:{bottom:7},polygonTree:tree}};

test('new public styles and native names are registered and their default sizes pass joint validation',async()=>{
  const manifest=JSON.parse(await readFile(new URL('../module.json',import.meta.url)));
  const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');
  for(const [id,Model]of [['wildThorns',WildThornsBehavior],['crystalFrost',CrystalFrostBehavior],['arcaneRunes',ArcaneRunesBehavior],['basaltLava',BasaltLavaBehavior]]){
    assert.ok(id in manifest.documentTypes.RegionBehavior);assert.ok(hooks.includes(`visualRegistry.register("${id}"`));
    assert.doesNotThrow(()=>Model.validateJoint(defaults(Model)));
    for(const lang of ['en','it']){
      const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));
      assert.ok(d.TYPES.RegionBehavior[`visual-regions.${id}`].startsWith('Visual: '));
    }
  }
  assert.throws(()=>WildThornsBehavior.validateJoint({...defaults(WildThornsBehavior),minSize:300,maxSize:100}));
  assert.throws(()=>BasaltLavaBehavior.validateJoint({...defaults(BasaltLavaBehavior),cellSize:.3,crackWidth:.6}));
});

test('crystal frost selects its own shader; growth completes, edits reuse distance resources and cleanup stops animation',()=>{
  const d={...defaults(CrystalFrostBehavior),sparklesEnabled:false,growthEnabled:true,growthDuration:1};
  const v=new CrystalFrostVisual(region,{system:d});v.mount(canvas.primary);
  const mesh=v.container,field=v.boundaryTexture;
  assert.equal(mesh.Shader.name,'CrystalFrostShader');assert.equal(v.amount(),0);assert.equal(ticks.size,1);
  for(let i=0;i<12;i++)v.animate(100);
  assert.equal(v.amount(),d.amount);assert.equal(ticks.size,0);assert.equal(v.surfaceRoot.sortLayer,699);
  d.seed=2147483647;d.crystalSize=2;v.update({system:d});assert.equal(v.container,mesh);assert.equal(v.boundaryTexture,field);
  const old=FrostShader._createFragmentShader(),newShader=mesh.Shader._createFragmentShader();
  assert.ok(old.includes('float slope=')&&!old.includes('Folding the plane'));
  assert.ok(newShader.includes('Folding the plane')&&!newShader.includes('float slope='));
  v.refreshGeometry();assert.ok(field.destroyed);assert.notEqual(v.container,mesh);
  v.destroy();v.destroy();assert.equal(ticks.size,0);assert.equal(canvas.primary.children.length,0);
});

test('basalt lava keeps the original cracks material separate, pauses/resumes and updates without rebuilding',()=>{
  const d=defaults(BasaltLavaBehavior),v=new BasaltLavaVisual(region,{system:d});v.mount(canvas.primary);const mesh=v.container;
  assert.equal(mesh.Shader.name,'BasaltLavaShader');assert.equal(v.surfaceRoot.sortLayer,699);
  v.animate(100);assert.ok(v.time>0);const phase=v.time;
  Object.assign(d,{speed:0,crustColor:'#ffffff',relief:2,seed:2147483647});v.update({system:d});v.animate(100);
  assert.equal(ticks.size,0);assert.equal(v.time,phase);assert.equal(v.container,mesh);
  assert.deepEqual(mesh.shader.uniforms.uCrustColor,[1,1,1]);assert.equal(mesh.shader.uniforms.uRelief,2);
  assert.ok(mesh.Shader._createFragmentShader().includes('uniform vec3 uCrustColor;'));
  assert.ok(!LavaCracksShader._createFragmentShader().includes('uCrustColor'));
  d.speed=.1;v.update({system:d});assert.equal(ticks.size,1);v.destroy();v.destroy();assert.equal(ticks.size,0);
});

test('Arcane Sigils contains 24 usable original SDF glyphs; loader and layout support holes and concave areas',async()=>{
  const d=JSON.parse(await readFile(new URL('../assets/runes/arcane-sigils/atlas.json',import.meta.url)));
  const png=await readFile(new URL('../assets/runes/arcane-sigils/atlas.png',import.meta.url));
  assert.equal(png.readUInt32BE(16),d.atlas.width);assert.equal(png.readUInt32BE(20),d.atlas.height);assert.equal(png[25],6);
  assert.equal(d.atlas.type,'sdf');assert.equal(d.glyphs.length,24);assert.equal(new Set(d.glyphs.map(g=>g.unicode)).size,24);
  assert.equal(runeFonts.choices()['arcane-sigils'],'Arcane Sigils');assert.equal(defaults(ArcaneRunesBehavior).font,'arcane-sigils');
  const originalFetch=globalThis.fetch,originalBitmap=globalThis.createImageBitmap;
  globalThis.fetch=async()=>({ok:true,json:async()=>d,blob:async()=>({})});
  globalThis.createImageBitmap=async()=>({width:d.atlas.width,height:d.atlas.height});
  try{
    const font=await loadRuneFont('arcane-sigils');assert.equal(font.glyphs.length,24);
    const paths=insetRunePaths(tree,28,{includeHoles:true,corners:'round',radius:30});
    const layout=layoutRunes(tree,paths,font,30,9);assert.ok(layout.count>10);
    for(let i=0;i<layout.positions.length;i+=2)assert.ok(tree.testPoint({x:layout.positions[i],y:layout.positions[i+1]}));
    assert.ok(layout.uvs.every(v=>v>=0&&v<=1));
  }finally{globalThis.fetch=originalFetch;globalThis.createImageBitmap=originalBitmap;}
});

test('wild brambles ship a complete transparent 4 by 4 sprite atlas',async()=>{
  const d=defaults(WildThornsBehavior),png=await readFile(new URL('../assets/wild-thorns/brambles.png',import.meta.url));
  const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
  assert.equal(width%4,0);assert.equal(width,height);assert.equal(png[25],6);assert.equal(d.atlasRows,4);
  assert.ok(d.texture.endsWith('/assets/wild-thorns/brambles.png'));
});

test('all four configuration sheets resolve labels and help in English and Italian',async()=>{
  for(const [file,klass,Model,type]of [['wild-thorns','WildThornsConfig',WildThornsBehavior,'wildThorns'],['crystal-frost','CrystalFrostConfig',CrystalFrostBehavior,'crystalFrost'],
    ['arcane-runes','ArcaneRunesConfig',ArcaneRunesBehavior,'arcaneRunes'],['basalt-lava','BasaltLavaConfig',BasaltLavaBehavior,'basaltLava']]){
    const mod=await import(`../scripts/sheets/${file}-config.js`),sheet=new mod[klass]();
    sheet.document={type:`visual-regions.${type}`,system:{toObject:()=>defaults(Model),schema:{fields:Model.defineSchema()}}};
    const c=await sheet._prepareContext({}),keys=c.styleHint?[c.styleHint]:[];
    for(const value of Object.values(c))if(Array.isArray(value))for(const item of value){if(item.label)keys.push(item.label);if(item.hint)keys.push(item.hint);}
    const template=await readFile(new URL('../'+mod[klass].visualTemplate.replace('modules/visual-regions/',''),import.meta.url),'utf8');
    keys.push(...[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]));
    for(const lang of ['en','it']){
      const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));
      for(const key of keys.filter(k=>k.startsWith('VISUAL_REGIONS.'))){let v=d;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}
    }
    assert.ok(mod[klass].PARTS.form.classes.includes('scrollable'));
  }
});
