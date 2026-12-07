import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
class Container{scale={x:1,y:1,set(x,y=x){this.x=x;this.y=y;}};position={set(x,y){this.x=x;this.y=y;}};children=[];addChild(c){this.children.push(c);c.parent=this;return c;}sortChildren(){}destroy(){for(const c of [...this.children])c.destroy();if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.destroyed=true;}}
class Texture{static WHITE={};static fromBuffer(data,width,height){return new this(data,width,height);}constructor(data,width,height){this.baseTexture={data,width,height,resource:{update(){}}};}destroy(){this.destroyed=true;}}
let loads=0;globalThis.PIXI={Container,Texture,Assets:{load:()=>loads++},ALPHA_MODES:{NO_PREMULTIPLIED_ALPHA:0},SCALE_MODES:{LINEAR:1},MIPMAP_MODES:{OFF:0}};
class Field{constructor(options){this.options=options;}}
class RegionShader{static get defaultUniforms(){return {};}}
class RegionMesh extends Container{constructor(region,Shader){super();this.shader={uniforms:Shader.defaultUniforms};}}
globalThis.foundry={canvas:{primary:{PrimaryCanvasParticleContainer:Container},groups:{PrimaryCanvasGroup:{SORT_LAYERS:{TOKENS:700}}},placeables:{regions:{RegionMesh}},rendering:{shaders:{RegionShader}}},data:{fields:{NumberField:Field,StringField:Field,BooleanField:Field,SchemaField:Field,ArrayField:class extends Field{constructor(element,options){super(options);this.element=element;}}},regionBehaviors:{RegionBehaviorType:class{static validateJoint(){}}}},applications:{sheets:{RegionBehaviorConfig:class{async _prepareContext(){return {};} _processFormData(event,form,data){return data;}}}}};
globalThis.game={i18n:{localize:k=>k,format:k=>k}};
PIXI.RenderTexture={create:({width,height})=>Texture.fromBuffer(new Uint8Array(width*height*4),width,height)};
let renders=0;
const ticks=new Set();globalThis.canvas={grid:{size:100},primary:new Container(),app:{renderer:{render:()=>renders++},ticker:{deltaMS:16,add:f=>ticks.add(f),remove:f=>ticks.delete(f)}}};

const {LightningBehavior}=await import('../scripts/behaviors/lightning-behavior.js');
const {LightningVisual}=await import('../scripts/visuals/lightning-visual.js');
const {LightningConfig}=await import('../scripts/sheets/lightning-config.js');
const {LightningEvents}=await import('../scripts/visuals/lightning/events.js');
const {LightningRouter,distance}=await import('../scripts/visuals/lightning/routing.js');
const defaults=()=>Object.fromEntries(Object.entries(LightningBehavior.defineSchema()).map(([k,v])=>[k,v.options.initial]));
const path=[{x:0,y:0},{x:600,y:0},{x:600,y:500},{x:400,y:500},{x:400,y:200},{x:0,y:200}],hole=[{x:450,y:50},{x:550,y:50},{x:550,y:150},{x:450,y:150}],other=[{x:-200,y:300},{x:-100,y:300},{x:-100,y:400},{x:-200,y:400}];
let seed=123456;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
const tree={bounds:{x:-200,y:0,width:800,height:500},area:180000,*[Symbol.iterator](){yield{path,isHole:false};yield{path:hole,isHole:true};yield{path:other,isHole:false};},testPoint:p=>((p.x>=0&&p.x<=600&&p.y>=0&&p.y<=200)||(p.x>=400&&p.x<=600&&p.y>=0&&p.y<=500)||(p.x>=-200&&p.x<=-100&&p.y>=300&&p.y<=400))&&!(p.x>450&&p.x<550&&p.y>50&&p.y<150),sampleInterior(){for(let i=0;i<10000;i++){const p={x:-200+random()*800,y:random()*500};if(this.testPoint(p))return p;}}};
const region={document:{elevation:{bottom:7},polygonTree:tree}};


test('routing reaches exact boundary endpoints, detours around concavities and holes, rejects disconnected areas',()=>{
 const router=new LightningRouter(tree,100);
 for(const [a,b]of [[{x:0,y:100},{x:600,y:100}],[{x:0,y:100},{x:500,y:500}]]){
  assert.equal(router.segmentInside(a,b),false);const route=router.path(a,b);assert.ok(route&&route.length>2);assert.deepEqual(route[0],a);assert.deepEqual(route.at(-1),b);
  for(let i=1;i<route.length;i++)assert.ok(router.segmentInside(route[i-1],route[i]));
 }
 assert.equal(router.path({x:-150,y:350},{x:500,y:350}),null);
 const touching=new LightningRouter({*[Symbol.iterator](){yield{path:[{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}]};yield{path:[{x:10,y:10},{x:20,y:10},{x:20,y:20},{x:10,y:20}]};},testPoint:p=>(p.x>=0&&p.x<=10&&p.y>=0&&p.y<=10)||(p.x>=10&&p.x<=20&&p.y>=10&&p.y<=20)},1);assert.equal(touching.path({x:5,y:5},{x:15,y:15}),null);assert.equal(router.valid({x:500,y:100}),false);assert.equal(router.valid({x:450,y:100}),true);assert.equal(router.valid({x:NaN,y:0}),false);
 assert.deepEqual(router.pick({x:3,y:100}),{x:0,y:100});assert.equal(router.pick({x:-3,y:100}),null);
 const tiny={bounds:{x:0,y:0,width:100,height:100},*[Symbol.iterator](){yield{path:[{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}]};yield{path:[{x:49.9,y:49.9},{x:50.1,y:49.9},{x:50.1,y:50.1},{x:49.9,y:50.1}],isHole:true};},testPoint:p=>p.x>=0&&p.x<=100&&p.y>=0&&p.y<=100&&!(p.x>49.9&&p.x<50.1&&p.y>49.9&&p.y<50.1)};
 const small=new LightningRouter(tiny,10);assert.equal(small.segmentInside({x:10,y:50},{x:90,y:50}),false);assert.ok(small.path({x:10,y:50},{x:90,y:50}));
});
test('automatic paths stay boundary-to-boundary, do not shrink for wide halos, remain connected while deforming and obey caps',()=>{
 const d={...defaults(),rate:10,count:8,duration:1,glow:1,deformation:2},events=new LightningEvents(tree,100,random);events.configure(d);let total=0,long=false,island=false;
 for(let t=0;t<200;t++){
  events.animate(.05);events.uniforms();assert.ok(events.events.length<=8);
  for(const e of events.events){assert.ok(events.router.nearest(e.a).distance<.0001);assert.ok(events.router.nearest(e.b).distance<.0001);assert.deepEqual(e.points[0],e.a);assert.deepEqual(e.points.at(-1),e.b);assert.equal(e.points.length,64);for(let i=1;i<e.points.length;i++)assert.ok(events.router.segmentInside(e.points[i-1],e.points[i]));if(distance(e.a,e.b)>300)long=true;if(e.a.x<0)island=true;total++;}
 }
 assert.ok(total>100&&long&&island);assert.ok([...events.pathData].every(Number.isFinite));d.count=0;events.configure(d);events.uniforms();assert.equal(events.events.length,0);
});
test('arbitrary anchor lists connect chosen points without shortening and invalid/unreachable pairs are omitted',()=>{
 const anchors=[{x:0,y:100},{x:600,y:100}],d={...defaults(),placement:'anchors',anchors,rate:10,count:8},events=new LightningEvents(tree,100,random);events.configure(d);
 assert.ok(events.events.length);for(let i=0;i<30;i++)events.animate(.05);events.uniforms();for(const e of events.events){assert.ok(anchors.some(p=>distance(p,e.a)<.001));assert.ok(anchors.some(p=>distance(p,e.b)<.001));assert.ok(e.route.length>2);}
 events.configure({...d,anchors:[{x:-150,y:350},{x:500,y:350}]});assert.equal(events.events.length,0);
 events.configure({...d,anchors:[{x:500,y:100},{x:500,y:350}]});assert.equal(events.events.length,0);
 const many=Array.from({length:300},(_,i)=>({x:10+i,y:100}));events.configure({...d,anchors:many});assert.ok(events.events.length);
});
test('fixed above-token material preserves routes/resources, freezes shape independently and cleans owned path texture',()=>{
 const d=defaults(),v=new LightningVisual(region,{system:d});v.mount(canvas.primary);assert.equal(v.surfaceRoot.sortLayer,701);assert.equal(v.surfaceRoot.elevation,7);assert.equal(loads,0);
 const mesh=v.container,texture=v.pathTexture,events=v.events.events,first=events[0];assert.ok(first);d.color='#ff8000';d.glow=1;d.width=.05;v.update({system:d});assert.equal(v.container,mesh);assert.equal(v.pathTexture,texture);assert.equal(v.events.events,events);assert.equal(v.events.events[0].route,first.route);
 d.speed=0;v.update({system:d});const phase=first.phase,points=JSON.stringify(first.points);v.animate(10);assert.equal(first.time,0);assert.equal(first.phase,phase);assert.equal(JSON.stringify(first.points),points);assert.ok(first.age>0);
 d.placement='anchors';d.anchors=[{x:0,y:100},{x:600,y:100}];v.update({system:d});assert.notEqual(v.events.events,events);assert.equal(v.container,mesh);
 d.opacity=0;v.update({system:d});assert.equal(v.container.visible,false);assert.equal(ticks.size,0);d.opacity=1;v.update({system:d});assert.equal(ticks.size,1);
 d.rate=0;v.update({system:d});assert.equal(v.events.events.length,0);assert.equal(ticks.size,0);v.destroy();v.destroy();assert.ok(texture.destroyed);assert.equal(canvas.primary.children.length,0);
});
test('scrollable native anchor controls translate, accept boundary points and reject hole/outside or incomplete submissions',async()=>{
 const sheet=new LightningConfig();sheet.document={parent:{polygonTree:tree},type:'visual-regions.lightning',system:{toObject:defaults,schema:{fields:LightningBehavior.defineSchema()}}};const c=await sheet._prepareContext({});assert.equal(c.showSurfaceControls,false);assert.ok(LightningConfig.PARTS.form.classes.includes('scrollable'));for(const row of [...c.materialControls,...c.eventControls]){const steps=(row.value-row.min)/row.step;assert.ok(Math.abs(steps-Math.round(steps))<1e-8);}
 assert.throws(()=>sheet._processFormData(null,null,{system:{placement:'anchors',anchors:'[]'}}));assert.throws(()=>sheet._processFormData(null,null,{system:{anchors:JSON.stringify([{x:500,y:100}])}}));
 const points=[{x:0,y:100},{x:600,y:100}];assert.deepEqual(sheet._processFormData(null,null,{system:{placement:'anchors',anchors:JSON.stringify(points)}}).system.anchors,points);
 const template=await readFile(new URL('../templates/visuals/lightning.hbs',import.meta.url),'utf8'),keys=[...template.matchAll(/"(VISUAL_REGIONS\.[A-Za-z.]+)"/g)].map(m=>m[1]);for(const row of [...c.materialControls,...c.eventControls])keys.push(row.label,row.hint);for(const placement of c.placements)keys.push(placement.label);
 for(const lang of ['en','it']){const d=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url)));for(const key of keys){let value=d;for(const p of key.split('.'))value=value?.[p];assert.equal(typeof value,'string',lang+': '+key);}assert.ok(d.TYPES.RegionBehavior['visual-regions.lightning'].startsWith('Visual: '));}
 assert.ok(!('lengthMin'in defaults())&&!('margin'in defaults()));
});
