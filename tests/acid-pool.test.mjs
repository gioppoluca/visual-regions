import test from 'node:test';
import assert from 'node:assert/strict';

class Container {
  children = [];
  addChild(child) { this.children.push(child); child.parent = this; return child; }
  destroy() {
    for (const child of [...this.children]) child.destroy();
    if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1);
    this.destroyed = true;
  }
}
class Sprite extends Container {
  constructor(texture) { super(); this.texture = texture; }
  anchor = {set() {}};
  position = {set(x, y) { this.x = x; this.y = y; }};
}
let loads = 0;
globalThis.PIXI = {
  Container, Sprite,
  Rectangle: class { constructor(x, y, width, height) { Object.assign(this, {x,y,width,height}); } },
  Texture: class { constructor(baseTexture, frame) { Object.assign(this, {baseTexture, frame}); } },
  Assets: {load: async () => { loads++; return {width: 1024, height: 1024, baseTexture: {}}; }}
};
class Field { constructor(options) { this.options = options; } }
globalThis.foundry = {data: {
  fields: {StringField: Field, NumberField: Field, BooleanField: Field, FilePathField: Field},
  regionBehaviors: {RegionBehaviorType: class { static validateJoint() {} }}
}};
globalThis.game = {i18n: {localize: key => key, format: key => key}};
globalThis.canvas = {grid: {size: 100}};
const {bubbleRate, BubbleEmitter} = await import('../scripts/visuals/acid-pool/bubble-emitter.js');
const {sliceSpriteAtlas} = await import('../scripts/core/sprite-atlas.js');
const {AcidPoolBehavior} = await import('../scripts/behaviors/acid-pool-behavior.js');
const tree = {area: 100000, sampleInterior: () => ({x: 48, y: 63})};
const config = {bubbles: false, bubbleColor: '#abcdef', bubbleMinSize: 24, bubbleMaxSize: 72, bubbleDensity: 1, bubbleAtlas: 'default.png', bubbleAtlasRows: 4};

test('density scales with area in grid squares and is bounded', () => {
  assert.equal(bubbleRate(100000, 100, 0.5), 5);
  assert.equal(bubbleRate(100000, 200, 0.5), 1.25);
  assert.equal(bubbleRate(100000, 100, 0), 0);
  assert.equal(bubbleRate(100000000, 100, 10), 300);
});

test('optional particles load lazily, randomize size/position, tint, expire and clean up', async () => {
  const root = new Container();
  const emitter = new BubbleEmitter(root, tree);
  emitter.configure(config);
  emitter.animate(10);
  assert.equal(loads, 0);
  assert.equal(emitter.particles.length, 0);
  emitter.configure({...config, bubbles: true});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(loads, 1);
  assert.equal(emitter.frames.length, 16);
  assert.deepEqual(emitter.frames[15].frame, new PIXI.Rectangle(768, 768, 256, 256));
  for (let i = 0; i < 20; i++) emitter.spawn();
  const sizes = emitter.particles.map(p => p.sprite.width);
  assert.ok(sizes.every(n => n >= 24 && n <= 72));
  assert.ok(new Set(sizes).size > 1);
  for (const {sprite} of emitter.particles) {
    assert.equal(sprite.position.x, 48);
    assert.equal(sprite.position.y, 63);
    assert.equal(sprite.tint, 0xabcdef);
  }
  emitter.configure({...config, bubbles: true, bubbleColor: '#ff0000'});
  assert.ok(emitter.particles.every(p => p.sprite.tint === 0xff0000));
  emitter.remaining = 100;
  emitter.animate(0.7);
  assert.ok(emitter.particles.every(p => p.sprite.texture !== emitter.frames[0]));
  emitter.animate(2);
  assert.equal(emitter.particles.length, 0);
  emitter.spawn();
  emitter.configure(config);
  assert.equal(emitter.particles.length, 0);
  emitter.configure({...config, bubbles: true, bubbleDensity: 0});
  emitter.animate(5);
  assert.equal(emitter.particles.length, 0);
  emitter.destroy();
  assert.equal(root.children.length, 0);
});

test('discarding an emitter before its atlas resolves never revives it', async () => {
  const emitter = new BubbleEmitter(new Container(), tree);
  emitter.configure({...config, bubbles: true});
  emitter.destroy();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(emitter.frames, null);
  assert.equal(emitter.particles.length, 0);
});

test('inverted bubble size ranges are rejected and equal bounds are accepted', () => {
  assert.throws(() => AcidPoolBehavior.validateJoint({bubbleMinSize: 100, bubbleMaxSize: 20}), /InvalidSizes/);
  assert.doesNotThrow(() => AcidPoolBehavior.validateJoint({bubbleMinSize: 20, bubbleMaxSize: 20}));
  const schema = AcidPoolBehavior.defineSchema();
  assert.equal(schema.bubbleDensity.options.min, 0);
  assert.equal(schema.bubbleMinSize.options.min, 4);
});

test('4-column atlas slicing keeps square resolution for arbitrary positive row counts', () => {
  for (const rows of [1,4,6,9]) {
    const texture={width:1024,height:256*rows,baseTexture:{}};
    const frames=sliceSpriteAtlas(texture,rows);
    assert.equal(frames.length,4*rows);
    assert.deepEqual(frames.at(-1).frame,new PIXI.Rectangle(768,256*(rows-1),256,256));
  }
  assert.equal(sliceSpriteAtlas({width:1254,height:1254,baseTexture:{}},4).length,16);
  assert.throws(()=>sliceSpriteAtlas({width:1024,height:1024},6),/InvalidDimensions/);
  assert.throws(()=>sliceSpriteAtlas({width:1024,height:1024},0),/InvalidRows/);
  assert.throws(()=>sliceSpriteAtlas({width:1024,height:1024},1.5),/InvalidRows/);
});

test('changing atlas or rows ignores an older pending load and clears old particles', async () => {
  const originalLoad=PIXI.Assets.load;
  const pending=new Map();
  PIXI.Assets.load=path=>new Promise(resolve=>pending.set(path,resolve));
  const emitter=new BubbleEmitter(new Container(),tree);
  try {
    emitter.configure({...config,bubbles:true,bubbleAtlas:'switch-A.png',bubbleAtlasRows:4});
    emitter.configure({...config,bubbles:true,bubbleAtlas:'switch-B.png',bubbleAtlasRows:6});
    pending.get('switch-B.png')({width:1024,height:1536,baseTexture:{}});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(emitter.frames.length,24);
    emitter.spawn();
    assert.equal(emitter.particles.length,1);
    pending.get('switch-A.png')({width:1024,height:1024,baseTexture:{}});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(emitter.frames.length,24);
    emitter.configure({...config,bubbles:true});
    assert.equal(emitter.particles.length,0);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(emitter.frames.length,16);
  } finally {emitter.destroy();PIXI.Assets.load=originalLoad;}
});
