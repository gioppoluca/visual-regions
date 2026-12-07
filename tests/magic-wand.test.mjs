import test from "node:test";
import assert from "node:assert/strict";
import { MAGIC_WAND_TOOL } from "../scripts/tools/magic-wand/controls.js";
import { applySeeds, createSelectionImage, measureMask, polygonizeMask } from "../scripts/tools/magic-wand/selection.js";

const land = [140, 107, 55, 255], water = [25, 100, 145, 255], deepWater = [29, 96, 155, 255];
const seed = (x, y, subtract = false) => ({x, y, subtract});
const inside = (x, y, x1, y1, x2, y2) => x >= x1 && x < x2 && y >= y1 && y < y2;

function image(width, height, colorAt) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) data.set(colorAt(x, y), (y * width + x) * 4);
  }
  return createSelectionImage({data, width, height});
}

function selectContours(image, seeds, tolerance) {
  const {data} = applySeeds(image, seeds, tolerance);
  const {width, height} = image;
  const bounds = measureMask(data, width, height);
  return bounds ? polygonizeMask({data, width, height, bounds}).shapes : [];
}

function contains({points}, x, y) {
  let hit = false;
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    const [ax, ay] = [points[i], points[i + 1]], [bx, by] = [points[j], points[j + 1]];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

function covers(shapes, x, y) {
  return shapes.some(shape => !shape.hole && contains(shape, x, y))
    && !shapes.some(shape => shape.hole && contains(shape, x, y));
}

test("creates simplified scene polygons with a hole for an island", () => {
  const map = image(100, 60, (x, y) => inside(x, y, 0, 5, 96, 55)
    && !inside(x, y, 15, 20, 32, 39) ? water : land);
  const shapes = selectContours(map, [seed(3, 10)], 0);
  assert.deepEqual(shapes.map(({type, hole}) => [type, hole]), [["polygon", false], ["polygon", true]]);
  assert.equal(covers(shapes, 2, 8), true);
  assert.equal(covers(shapes, 23, 28), false);
  assert.equal(covers(shapes, 3, 3), false);
  assert.ok(shapes.every(shape => shape.points.length <= 16));
  for (const {points} of shapes) assert.notDeepEqual(points.slice(0, 2), points.slice(-2));
});

test("increasing tolerance connects similar water colors and leaves land out", () => {
  const map = image(70, 30, (x, y) => !inside(x, y, 5, 5, 65, 25) ? land : x < 36 ? water : deepWater);
  assert.equal(covers(selectContours(map, [seed(10, 10)], 5), 50, 15), false);
  const shapes = selectContours(map, [seed(10, 10)], 10);
  assert.equal(covers(shapes, 50, 15), true);
  assert.equal(covers(shapes, 3, 3), false);
});

test("adds disconnected patches and lets a later seed subtract or restore them", () => {
  const map = image(90, 60, (x, y) => inside(x, y, 4, 4, 35, 40)
    || inside(x, y, 40, 4, 80, 40) ? water : land);
  const first = seed(8, 8), second = seed(50, 8), subtract = seed(50, 8, true);
  assert.equal(covers(selectContours(map, [first], 0), 55, 10), false);
  assert.equal(covers(selectContours(map, [first, second], 0), 55, 10), true);
  assert.equal(covers(selectContours(map, [first, second, subtract], 0), 55, 10), false);
  assert.equal(covers(selectContours(map, [first, second, subtract, second], 0), 55, 10), true);
});

test("transparent pixels block flood fill even when their RGB matches the seed", () => {
  const map = image(50, 40, (x, y) => x >= 20 && x < 25 ? [...water.slice(0, 3), 0] : water);
  const shapes = selectContours(map, [seed(5, 5)], 100);
  assert.equal(covers(shapes, 12, 12), true);
  assert.equal(covers(shapes, 34, 12), false);
  assert.deepEqual(selectContours(map, [seed(22, 5)], 100), []);
});

test("the raster preserves hundreds of speckles, while save simplifies them and preserves a large hole", () => {
  const map = image(200, 200, (x, y) => inside(x, y, 80, 80, 110, 110)
    || (x > 0 && y > 0 && x % 8 <= 1 && y % 8 <= 1) ? land : water);
  const {data} = applySeeds(map, [seed(4, 4)], 0);
  assert.equal(data[9 * 200 + 9], 0);
  const shapes = selectContours(map, [seed(4, 4)], 0);
  assert.ok(shapes.length < 200);
  assert.equal(covers(shapes, 9.5, 9.5), true);
  assert.equal(covers(shapes, 90, 90), false);
});

test("brush fills holes and erases continuous strokes independently of color and tolerance", () => {
  const map = image(60, 40, (x, y) => inside(x, y, 24, 16, 29, 21) ? land : water);
  const wand = seed(2, 2);
  const fillHole = {...seed(26, 18), fromX: 26, fromY: 18, radius: 4};
  const erase = {...seed(44, 18, true), fromX: 35, fromY: 18, radius: 3};
  const selection = applySeeds(map, [wand], 0);
  assert.equal(selection.data[18 * 60 + 26], 0);
  applySeeds(map, [fillHole, erase], 0, selection);
  assert.equal(selection.data[18 * 60 + 26], 1);
  assert.equal(selection.data[18 * 60 + 40], 0);
  assert.equal(selection.data[22 * 60 + 40], 1);
  assert.deepEqual(applySeeds(map, [wand, fillHole, erase], 10).data, selection.data);
  const shapes = selectContours(map, [wand, fillHole, erase], 0);
  assert.equal(covers(shapes, 26.5, 18.5), true);
  assert.equal(covers(shapes, 40.5, 18.5), false);
});

test("uses image coordinates for clicks, saves scene coordinates on the current level and cleans up", async () => {
  const elements = new Map([
    ["[name=tolerance]", Object.assign(new EventTarget(), {value: "15"})],
    ["[name=mode]", Object.assign(new EventTarget(), {value: "wand"})],
    ["[name=brushSize]", Object.assign(new EventTarget(), {value: "6"})],
    ["[name=regionName]", {value: "Test River"}],
    ["[role=status]", {}],
    ["[data-action=create]", {}],
    ["[data-action=clear]", {}]
  ]);
  let saved, worker, graphics, requestedSeeds, conversions = 0;
  class App extends EventTarget {
    element = {querySelector: selector => elements.get(selector)};
    _onRender() {}
    close() { this.dispatchEvent(new Event("close")); }
  }
  class BackgroundImage {
    naturalWidth = 40;
    naturalHeight = 24;
  }
  globalThis.HTMLVideoElement = class {};
  const baseTexture = {resource: {source: new BackgroundImage()}};
  globalThis.foundry = {canvas: {getTexture: () => ({baseTexture})},
    applications: {api: {ApplicationV2: App, HandlebarsApplicationMixin: base => base}}};
  globalThis.PIXI = {
    Point: class { constructor(x, y) { Object.assign(this, {x, y}); } },
    Matrix: class {},
    Texture: {WHITE: {}, fromBuffer: () => ({destroy() {}})},
    SCALE_MODES: {NEAREST: 0},
    Graphics: class {
      transform = {setFromMatrix() {}};
      clear() { return this; }
      lineStyle() { return this; }
      drawCircle() {}
      destroy() { this.destroyed = true; }
    },
    Sprite: class {
      transform = {setFromMatrix() {}};
      destroy() { this.destroyed = true; }
    }
  };
  globalThis.self = {postMessage(data) { worker.onmessage({data}); }};
  await import("../scripts/tools/magic-wand/worker.js");
  globalThis.Worker = class {
    constructor() { worker = this; }
    postMessage(data) {
      if (data.seeds) requestedSeeds = data.seeds;
      if (data.convert) conversions++;
      self.onmessage({data: structuredClone(data)});
    }
    terminate() { this.terminated = true; }
  };
  const rgba = new Uint8ClampedArray(40 * 24 * 4);
  for (let i = 0; i < rgba.length; i += 4) rgba.set(water, i);
  globalThis.document = Object.assign(new EventTarget(), {createElement: () => ({getContext: () => ({
    drawImage(source) { assert.equal(source, baseTexture.resource.source); },
    getImageData: () => ({data: rgba, width: 40, height: 24})
  })})});
  globalThis.CONFIG = {Region: {documentClass: class {
    constructor() { assert.fail("Preview must not construct a temporary Region"); }
  }}};
  globalThis.game = {user: {isGM: true}, i18n: {localize: key => key}};
  globalThis.ui = {controls: {tool: {name: "select"}}, notifications: {info() {}}};
  const board = new EventTarget();
  globalThis.canvas = {
    ready: true,
    scene: {createEmbeddedDocuments(type, [data]) { saved = {type, ...data}; return [{}]; }},
    level: {id: "river-level", background: {src: "river.webp"}, elevation: {bottom: 10, top: 20}},
    app: {view: board, renderer: {events: {mapPositionToPoint(point, x, y) { Object.assign(point, {x, y}); }}}},
    regions: {active: true, addChild(g) { g.parent = this; if (g instanceof PIXI.Sprite) graphics = g; return g; },
      toLocal: ({x, y}) => ({x: 300 + 3 * x, y: 120 + 2 * y})},
    primary: {background: {texture: {baseTexture: {}}}, levelTextures: [{
      texture: {baseTexture}, getLocalBounds: () => ({x: -20, y: -12, width: 40, height: 24}),
      toLocal: ({x, y}) => ({x: (x - 200) / 2, y: (y - 100) / 2})
    }]},
    stage: {toLocal: ({x, y}) => ({x: 300 + 3 * x, y: 120 + 2 * y})}
  };

  const {MagicWandPanel} = await import("../scripts/tools/magic-wand/panel.js");
  const panel = new MagicWandPanel();
  panel._onRender({}, {isFirstRender: true});
  function click(x, y, target = board, type = "pointerdown", altKey = false) {
    document.dispatchEvent(Object.assign(new Event(type), {
      button: 0, buttons: 1, pointerId: 1, clientX: x, clientY: y, altKey, shiftKey: false,
      composedPath: () => [target, document]
    }));
  }
  click(204, 106);
  assert.equal(elements.get("[role=status]").textContent, undefined);
  ui.controls.tool.name = MAGIC_WAND_TOOL;
  click(204, 106, new EventTarget());
  assert.equal(elements.get("[role=status]").textContent, undefined);
  click(204, 106);
  click(166, 106, board, "pointermove");
  click(166, 106, board, "pointerup");
  assert.match(elements.get("[role=status]").textContent, /Working$/);
  await new Promise(resolve => setTimeout(resolve, 85));
  assert.deepEqual(requestedSeeds, [seed(22, 15), seed(10, 15), seed(3, 15)]);
  assert.equal(conversions, 0);
  assert.equal(saved, undefined);
  assert.equal(graphics.visible, true);
  assert.equal(elements.get("[data-action=create]").disabled, false);
  const mode = elements.get("[name=mode]");
  mode.value = "brush";
  mode.dispatchEvent(new Event("change"));
  assert.equal(elements.get("[name=brushSize]").disabled, false);
  click(200, 100, board, "pointerdown", true);
  click(210, 100, board, "pointerup", true);
  await new Promise(resolve => setTimeout(resolve, 85));
  assert.deepEqual(requestedSeeds.slice(-2), [
    {x: 20, y: 12, fromX: 20, fromY: 12, radius: 3, subtract: true},
    {x: 25, y: 12, fromX: 20, fromY: 12, radius: 3, subtract: true}
  ]);
  assert.equal(saved, undefined);
  await MagicWandPanel.DEFAULT_OPTIONS.actions.create.call(panel);
  assert.equal(conversions, 1);
  assert.equal(saved.type, "Region");
  assert.equal(saved.name, "Test River");
  assert.deepEqual(saved.levels, ["river-level"]);
  assert.deepEqual(saved.elevation, {bottom: 10, top: 20});
  assert.equal(Object.hasOwn(saved, "behaviors"), false);
  assert.equal(saved.shapes.some(shape => shape.hole), true);
  assert.equal(Math.min(...saved.shapes[0].points.filter((_, i) => i % 2 === 0)), 241.5);
  assert.equal(Math.min(...saved.shapes[0].points.filter((_, i) => i % 2 === 1)), 97);
  assert.equal(worker.terminated, true);
  assert.equal(graphics.destroyed, true);
});
