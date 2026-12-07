import test from 'node:test';
import assert from 'node:assert/strict';

class Container {
  children = [];
  alpha = 1;
  addChild(child) { this.children.push(child); child.parent = this; return child; }
  sortChildren() {
    this.children.sort((a,b) => (a.elevation ?? 0) - (b.elevation ?? 0)
      || (a.sortLayer ?? 0) - (b.sortLayer ?? 0) || (a.sort ?? 0) - (b.sort ?? 0));
  }
  destroy() {
    for (const child of [...this.children]) child.destroy();
    this.children.length = 0;
    if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.destroyed = true;
  }
}
globalThis.PIXI = {Container};
globalThis.foundry = {
  canvas: {primary: {PrimaryCanvasParticleContainer: Container},
    groups: {PrimaryCanvasGroup: {SORT_LAYERS: {TOKENS: 700}}}},
  utils: {setProperty(object, path, value) {
    const keys = path.split('.');
    const last = keys.pop();
    for (const key of keys) object = object[key] ??= {};
    object[last] = value;
  }},
  data: {regionBehaviors: {RegionBehaviorType: class {}}},
  applications: {apps: {DocumentSheetConfig: {registerSheet(...args) { registrations.push(args); }}}}
};
const registrations = [];
globalThis.CONFIG = {RegionBehavior: {dataModels: {}, typeLabels: {}, typeHints: {}, typeIcons: {}, documentClass: class {}}};
globalThis.game = {settings: {get: () => false}};
const callbacks = new Set();
globalThis.canvas = {
  scene: {id: 'scene'}, primary: new Container(), regions: {placeables: []},
  app: {ticker: {deltaMS: 16, add: fn => callbacks.add(fn), remove: fn => callbacks.delete(fn)}}
};
const {BaseVisual} = await import('../scripts/core/base-visual.js');
const {BaseVisualBehavior} = await import('../scripts/behaviors/base-visual-behavior.js');
const {visualRegistry} = await import('../scripts/core/registry.js');
const {VisualManager} = await import('../scripts/core/visual-manager.js');
class ReferenceVisual extends BaseVisual {
  static get animated() { return true; }
  createDisplayObject() { return new Container(); }
}
class ReferenceBehavior extends BaseVisualBehavior {}
const type = visualRegistry.register('test', {label: 'Test', model: ReferenceBehavior, visual: ReferenceVisual, sheet: class {}});
const region = {id: 'region', document: {parent: {id: 'scene'}, elevation: {bottom: 0}, behaviors: []}};
const behavior = id => ({uuid: `Scene.scene.Region.region.RegionBehavior.${id}`, type, system: {opacity: 0.4, surfaceAboveTokens: false, particlesAboveTokens: false}});

test('registry registers only the namespaced subtype and rejects duplicates', () => {
  assert.equal(type, 'visual-regions.test');
  assert.equal(CONFIG.RegionBehavior.dataModels[type], ReferenceBehavior);
  assert.deepEqual(registrations[0][3].types, [type]);
  assert.throws(() => visualRegistry.register('test', {}), /Duplicate/);
});

test('multiple behaviors, updates, geometry rebuild, disable, deletion and scene teardown', () => {
  const manager = new VisualManager();
  const first = behavior('a'), second = behavior('b');
  region.document.behaviors = [first, second, {uuid: 'gameplay', type: 'teleportToken'}];
  canvas.regions.placeables = [region];
  manager.initialize();
  const root = canvas.primary;
  assert.equal(root.children.length, 2);
  assert.equal(callbacks.size, 2);
  const original = root.children[0].children[0];
  first.system.opacity = 0.8;
  manager.syncRegion(region);
  assert.equal(root.children[0].children[0], original);
  assert.equal(original.alpha, 0.8);
  manager.syncRegion(region, {geometry: true});
  assert.equal(original.destroyed, true);
  assert.equal(root.children.length, 2);
  assert.equal(callbacks.size, 2);
  first.disabled = true;
  manager.syncRegion(region);
  assert.equal(root.children.length, 1);
  assert.equal(callbacks.size, 1);
  region.document.behaviors = [first];
  manager.syncRegion(region);
  assert.equal(root.children.length, 0);
  assert.equal(callbacks.size, 0);
  first.disabled = false;
  manager.syncRegion(region);
  assert.equal(root.children.length, 1);
  manager.removeRegion(region.id);
  assert.equal(root.children.length, 0);
  manager.initialize();
  assert.equal(canvas.primary.children.length, 1);
  assert.equal(callbacks.size, 1);
  manager.clear();
  manager.clear();
  assert.equal(callbacks.size, 0);
  assert.equal(canvas.primary.children.length, 0);
});

test('preview and documents belonging to another scene never mount', () => {
  const manager = new VisualManager();
  canvas.regions.placeables = [];
  manager.initialize();
  manager.syncRegion({...region, isPreview: true});
  manager.syncRegion({...region, document: {...region.document, parent: {id: 'other'}}});
  assert.equal(canvas.primary.children.length, 0);
  manager.clear();
});

test('developer-only visuals are suppressed by default and refresh when mode changes', () => {
  let developerMode = false;
  game.settings.get = (_module, key) => key === 'developerMode' && developerMode;
  const devType = visualRegistry.register('developer-test', {
    label: 'Developer test', model: ReferenceBehavior, visual: ReferenceVisual, sheet: class {}, developerOnly: true
  });
  assert.equal(visualRegistry.get(type).developerOnly, false);
  assert.equal(visualRegistry.get(devType).developerOnly, true);
  assert.equal(CONFIG.RegionBehavior.dataModels[devType], ReferenceBehavior);
  const dev = {...behavior('dev'), type: devType};
  region.document.behaviors = [behavior('normal'), dev];
  canvas.regions.placeables = [region];
  const manager = new VisualManager();
  manager.initialize();
  const root = canvas.primary;
  assert.equal(root.children.length, 1);
  developerMode = true;
  manager.syncRegion(region);
  assert.equal(root.children.length, 2);
  developerMode = false;
  manager.syncRegion(region);
  assert.equal(root.children.length, 1);
  assert.equal(dev.disabled, undefined);
  dev.disabled = true;
  developerMode = true;
  manager.syncRegion(region);
  assert.equal(root.children.length, 1);
  manager.clear();
  game.settings.get = () => false;
});

test('display names receive the shared Visual prefix after localization', () => {
  game.i18n = {translations: {}, localize(key) {
    if (key === 'Test') return 'Superficie di prova';
    return key.split('.').reduce((value, part) => value?.[part], this.translations) ?? key;
  }};
  visualRegistry.refreshLabels();
  assert.equal(CONFIG.RegionBehavior.typeLabels[type], 'Visual: Superficie di prova');
  assert.equal(game.i18n.translations.TYPES.RegionBehavior[type], 'Visual: Superficie di prova');
  assert.equal(game.i18n.localize(CONFIG.RegionBehavior.typeLabels[type]), 'Visual: Superficie di prova');
  visualRegistry.refreshLabels();
  assert.equal(game.i18n.localize(CONFIG.RegionBehavior.typeLabels[type]), 'Visual: Superficie di prova');
});

test('every built-in behavior is declared in the module manifest', async () => {
  const {readFile} = await import('node:fs/promises');
  const manifest = JSON.parse(await readFile(new URL('../module.json', import.meta.url), 'utf8'));
  const hooks = await readFile(new URL('../scripts/hooks.js', import.meta.url), 'utf8');
  const types = [...hooks.matchAll(/visualRegistry\.register\("([^"]+)"/g)].map(match => match[1]);
  assert.ok(types.length);
  for (const id of types) assert.ok(Object.hasOwn(manifest.documentTypes.RegionBehavior, id), `Undeclared behavior: ${id}`);
});

test('type selectors show translated names even when Foundry supplies the raw subtype', async () => {
  const {localizeVisualTypeOptions} = await import('../scripts/sheets/type-labels.js');
  const options = [{value:type, textContent:type}, {value:'teleportToken',textContent:'Teleport'}];
  localizeVisualTypeOptions({querySelectorAll: () => options});
  assert.equal(options[0].textContent, 'Visual: Superficie di prova');
  assert.equal(options[1].textContent, 'Teleport');
});

test('surface and particles independently interleave around tokens without recreating them', () => {
  class ParticleVisual extends ReferenceVisual {
    createParticleDisplayObject() { return new Container(); }
  }
  for (const surfaceAboveTokens of [false,true]) {
    for (const particlesAboveTokens of [false,true]) {
      const token = new Container();
      Object.assign(token,{elevation:0,sortLayer:700});
      canvas.primary.addChild(token);
      const doc=behavior('layers');
      doc.system={...doc.system,surfaceAboveTokens,particlesAboveTokens};
      const visual=new ParticleVisual(region,doc);
      visual.mount(canvas.primary);
      assert.equal(visual.surfaceRoot.elevation,0);
      assert.equal(visual.surfaceRoot.sortLayer,surfaceAboveTokens ? 701 : 699);
      assert.equal(visual.particlesRoot.sortLayer,particlesAboveTokens ? 701 : 699);
      const index=object=>canvas.primary.children.indexOf(object);
      assert.equal(index(visual.surfaceRoot)>index(token),surfaceAboveTokens);
      assert.equal(index(visual.particlesRoot)>index(token),particlesAboveTokens);
      const surface=visual.container, particles=visual.particlesContainer;
      visual.update({...doc,system:{...doc.system,surfaceAboveTokens:!surfaceAboveTokens,particlesAboveTokens:!particlesAboveTokens}});
      assert.equal(visual.container,surface);
      assert.equal(visual.particlesContainer,particles);
      assert.equal(index(visual.surfaceRoot)>index(token),!surfaceAboveTokens);
      assert.equal(index(visual.particlesRoot)>index(token),!particlesAboveTokens);
      region.document.elevation.bottom=5;
      visual.update(visual.behavior);
      assert.equal(visual.surfaceRoot.elevation,5);
      assert.equal(visual.particlesRoot.elevation,5);
      region.document.elevation.bottom=0;
      visual.destroy();visual.destroy();token.destroy();
      assert.equal(canvas.primary.children.length,0);
    }
  }
});

test('native type translation tables include literal full subtype keys for all declared types', async () => {
  const {readFile}=await import('node:fs/promises');
  const manifest=JSON.parse(await readFile(new URL('../module.json',import.meta.url),'utf8'));
  const types=Object.keys(manifest.documentTypes.RegionBehavior);
  assert.equal(types.length,30);
  for (const lang of ['en','it']) {
    const translations=JSON.parse(await readFile(new URL(`../lang/${lang}.json`,import.meta.url),'utf8'));
    for (const id of types) {
      const label=translations.TYPES.RegionBehavior[`visual-regions.${id}`];
      assert.equal(typeof label,'string',`${lang}: ${id}`);
      assert.ok(label.startsWith('Visual: '),`${lang}: ${id}`);
    }
  }
});

test('developer-only placeholders are hidden in editable type selectors and reappear in developer mode',async()=>{
 const {localizeVisualTypeOptions}=await import('../scripts/sheets/type-labels.js');
 const devType=visualRegistry.register('test-placeholder',{label:'Test',model:ReferenceBehavior,visual:ReferenceVisual,sheet:class{},developerOnly:true});
 let value=devType;const select={disabled:false,get value(){return value;},set value(v){value=v;},get selectedOptions(){return this.options.filter(o=>o.value===value);}};
 const options=[{value:devType,closest:()=>select},{value:type,closest:()=>select},{value:'teleportToken',textContent:'Teleport',closest:()=>select}];select.options=options;
 const original=game.settings.get;
 try{
  game.settings.get=()=>false;localizeVisualTypeOptions({querySelectorAll:()=>options});assert.ok(options[0].hidden&&options[0].disabled);assert.equal(value,type);assert.ok(!options[1].hidden);assert.equal(options[2].textContent,'Teleport');
  game.settings.get=()=>true;localizeVisualTypeOptions({querySelectorAll:()=>options});assert.equal(options[0].hidden,false);assert.equal(options[0].disabled,false);
 }finally{game.settings.get=original;}
});
