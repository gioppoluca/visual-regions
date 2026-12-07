import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
class Container{children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Texture{static WHITE={};static fromBuffer(data,width,height){return new this(data,width,height);}constructor(data,width,height){this.baseTexture={data,width,height};}destroy(){this.destroyed=true;}}
let loads=0;globalThis.PIXI={Container,Texture,Assets:{load:()=>loads++},ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0}};
class Field{constructor(options){this.options=options;}}
class RegionShader{static get defaultUniforms(){return {};}}
class RegionMesh extends Container{constructor(region,Shader){super();this.shader={uniforms:Shader.defaultUniforms};}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},placeables:{regions:{RegionMesh}},rendering:{shaders:{RegionShader}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field},regionBehaviors:{RegionBehaviorType:class{}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};
const {HazeBehavior}=await import('../scripts/behaviors/haze-behavior.js');const {HazeVisual}=await import('../scripts/visuals/haze-visual.js');const {HazeConfig}=await import('../scripts/sheets/haze-config.js');
const defaults=()=>Object.fromEntries(Object.entries(HazeBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));const tree={bounds:{x:0,y:0,width:400,height:400},testPoint:p=>p.x>=0&&p.x<=400&&p.y>=0&&p.y<=400};const region={document:{elevation:{bottom:7},polygonTree:tree}};
test('native roots straddle tokens with independent alpha and share one owned boundary texture',()=>{
 const d=defaults(),v=new HazeVisual(region,{system:d});v.mount(canvas.primary);assert.equal(v.surfaceRoot.sortLayer,699);assert.equal(v.particlesRoot.sortLayer,701);assert.equal(v.surfaceRoot.elevation,7);
 assert.equal(v.container.alpha,.65);assert.equal(v.particlesContainer.alpha,.25);assert.equal(v.container.shader.uniforms.uBoundary,v.particlesContainer.shader.uniforms.uBoundary);assert.notDeepEqual(v.container.shader.uniforms.uOffset,v.particlesContainer.shader.uniforms.uOffset);
 assert.equal(loads,0);const lower=v.container,upper=v.particlesContainer,texture=v.boundaryTexture;d.color='#aabbcc';d.density=2;d.scale=6;d.edgeFade=1.5;d.seed=2147483647;d.opacity=.4;v.update({system:d});assert.equal(v.container,lower);assert.equal(v.particlesContainer,upper);assert.equal(v.boundaryTexture,texture);assert.equal(lower.alpha,.4*.65);
 d.upperOpacity=0;v.update({system:d});assert.equal(upper.visible,false);v.destroy();v.destroy();assert.ok(texture.destroyed);assert.equal(ticks.size,0);assert.equal(canvas.primary.children.length,0);
});
test('drift/evolution pause separately; uniform or invisible haze attaches no ticker',()=>{
 const d=defaults(),v=new HazeVisual(region,{system:d});v.mount(canvas.primary);assert.equal(ticks.size,1);d.evolution=0;v.update({system:d});v.animate(100);assert.ok(v.travel.x>0);assert.equal(v.time,0);
 d.speed=0;d.evolution=.1;v.update({system:d});const x=v.travel.x;v.animate(100);assert.equal(v.travel.x,x);assert.ok(v.time>0);
 d.evolution=0;v.update({system:d});assert.equal(ticks.size,0);const phase=v.time;v.animate(100);assert.equal(v.time,phase);d.evolution=.1;d.variation=0;v.update({system:d});assert.equal(ticks.size,0);
 d.variation=.5;d.density=0;v.update({system:d});assert.equal(ticks.size,0);assert.equal(v.container.visible,false);d.density=1;d.opacity=0;v.update({system:d});assert.equal(ticks.size,0);v.destroy();
});
test('periodic coordinates and local time wrap while keeping existing native meshes',()=>{
 const d=defaults(),v=new HazeVisual(region,{system:d});v.mount(canvas.primary);const mesh=v.container;v.travel={x:-d.scale*.5,y:d.scale*256.25};assert.deepEqual(v.drift(),[255.5,.25]);v.time=Math.PI*200-.001;v.animate(100);assert.ok(v.time<1);assert.equal(v.container,mesh);v.destroy();
});
test('native scrollable form resolves every label/help and public registration has no image or ordering fields',async()=>{
 const d=defaults();assert.ok(!('texture'in d)&&!('surfaceAboveTokens'in d)&&!('particlesAboveTokens'in d));
 const sheet=new HazeConfig();sheet.document={type:'visual-regions.haze',system:{toObject:defaults,schema:{fields:HazeBehavior.defineSchema()}}};const c=await sheet._prepareContext({});assert.equal(c.showSurfaceControls,false);assert.ok(HazeConfig.PARTS.form.classes.includes('scrollable'));
 const template=await readFile(new URL('../templates/visuals/haze.hbs',import.meta.url),'utf8'),keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of [...c.coverageControls,...c.layerControls,...c.motionControls])keys.push(row.label,row.hint);
 for(const lang of ['en','it']){const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let v=d;for(const p of key.split('.'))v=v?.[p];assert.equal(typeof v,'string',`${lang}: ${key}`);}}
 const hooks=await readFile(new URL('../scripts/hooks.js',import.meta.url),'utf8');assert.ok(hooks.includes('model: HazeBehavior, visual: HazeVisual, sheet: HazeConfig, developerOnly: false'));
});
