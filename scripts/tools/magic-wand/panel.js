import { templatePath } from "../../common.js";
import { MAGIC_WAND_TOOL } from "./controls.js";

const {ApplicationV2, HandlebarsApplicationMixin} = foundry.applications.api;
const key = name => `VISUAL_REGIONS.MagicWand.${name}`;
const color = 0x35d5ff;
const maxImageSide = 2048;
const sampleStep = 12;

export class MagicWandPanel extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "visual-regions-magic-wand",
    window: {title: key("Title"), icon: "fa-solid fa-wand-magic-sparkles"},
    position: {width: 350},
    actions: {
      clear() { this.#clear(); },
      create() { return this.#createRegion(); }
    }
  };

  static PARTS = {main: {template: templatePath("magic-wand")}};

  #lifetime = new AbortController();
  #scene = canvas.scene;
  #level = canvas.level;
  #worker;
  #preview;
  #image;
  #seeds = [];
  #hasMask = false;
  #texture;
  #stroke;
  #brushCursor;
  #brushMode = false;
  #brushRadius = 12;
  #revision = 0;
  #timer;
  #busy = false;
  #saving = false;
  #board;

  _onRender(context, options) {
    super._onRender(context, options);
    if (!options.isFirstRender || this.#lifetime.signal.aborted) return;

    try {
      const primary = canvas.primary;
      const src = this.#level?.background?.src;
      const texture = src ? foundry.canvas.getTexture(src) : null;
      const background = texture && primary.background?.texture?.baseTexture !== texture.baseTexture
        ? primary.levelTextures?.find(mesh => mesh.texture?.baseTexture === texture.baseTexture)
        : primary.background;
      const source = background?.texture?.baseTexture?.resource?.source
        ?? (background && background === primary.background ? primary.backgroundSource : null);
      const width = source?.naturalWidth ?? source?.width;
      const height = source?.naturalHeight ?? source?.height;
      if (!background || !width || !height || source instanceof HTMLVideoElement) {
        this.#status("StaticImageRequired");
        return;
      }

      const scale = Math.min(1, maxImageSide / Math.max(width, height));
      const bitmap = document.createElement("canvas");
      bitmap.width = Math.max(1, Math.round(width * scale));
      bitmap.height = Math.max(1, Math.round(height * scale));
      const ctx = bitmap.getContext("2d", {willReadFrequently: true});
      ctx.drawImage(source, 0, 0, bitmap.width, bitmap.height);
      const pixels = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      const bounds = background.getLocalBounds();
      if (!(bounds.width > 0 && bounds.height > 0)) throw new Error("Empty background bounds");
      this.#image = {background, x: bounds.x, y: bounds.y,
        stepX: bounds.width / pixels.width, stepY: bounds.height / pixels.height,
        width: pixels.width, height: pixels.height};

      this.#worker = new Worker(new URL("./worker.js", import.meta.url), {type: "module"});
      this.#worker.onmessage = event => this.#receive(event.data);
      this.#worker.onerror = event => this.#fail(event);
      this.#worker.postMessage({image: {data: pixels.data, width: pixels.width, height: pixels.height}},
        [pixels.data.buffer]);

      this.#preview = canvas.regions.addChild(new PIXI.Sprite(PIXI.Texture.WHITE));
      this.#preview.eventMode = "none";
      this.#preview.visible = false;
      this.#preview.tint = color;
      this.#preview.alpha = 0.35;
      this.#brushCursor = canvas.regions.addChild(new PIXI.Graphics());
      this.#brushCursor.eventMode = "none";
      this.#brushCursor.visible = false;
      const {signal} = this.#lifetime;
      this.#board = canvas.app.view;
      // Capture before the event reaches Foundry's canvas and PIXI placeable tools.
      const capture = {capture: true, signal};
      document.addEventListener("pointerdown", this.#onMapClick, capture);
      document.addEventListener("pointermove", this.#moveStroke, capture);
      document.addEventListener("pointerup", this.#endStroke, capture);
      document.addEventListener("pointercancel", this.#endStroke, capture);
      this.element.querySelector("[name=tolerance]").addEventListener("input", event => {
        this.element.querySelector("output[for=vr-wand-tolerance]").value = event.target.value;
        if (this.#seeds.length) this.#recalculate();
      }, {signal});
      this.element.querySelector("[name=mode]").addEventListener("change", event => {
        this.#brushMode = event.target.value === "brush";
        this.#brushCursor.visible = false;
        this.#syncControls();
      }, {signal});
      const size = this.element.querySelector("[name=brushSize]");
      this.#brushRadius = Number(size.value) / 2;
      size.addEventListener("input", event => {
        this.#brushRadius = Number(event.target.value) / 2;
        this.element.querySelector("output[for=vr-wand-brush-size]").value = event.target.value;
      }, {signal});
    } catch (error) {
      this.#fail(error);
    }
  }

  #onMapClick = event => {
    if (event.button !== 0 || !event.composedPath().includes(this.#board)
      || !this.#isCurrent() || !this.#worker) return;
    event.preventDefault();
    event.stopPropagation();
    if (this.#saving) return;

    const pixel = this.#pixelAt(event);
    if (!pixel) return this.#status("Outside");
    const subtract = event.altKey;
    if (!this.#brushMode && !event.shiftKey && !subtract) this.#seeds = [];
    if (!this.#seeds.length && subtract) return;
    const radius = this.#brushMode ? this.#brushRadius : undefined;
    this.#stroke = {...pixel, id: event.pointerId, subtract, radius};
    this.#seeds.push(radius ? {...pixel, fromX: pixel.x, fromY: pixel.y, radius, subtract} : {...pixel, subtract});
    this.#recalculate();
  };

  #moveStroke = event => {
    this.#updateBrushCursor(event);
    if (event.pointerId === this.#stroke?.id && (event.buttons & 1)) this.#sampleStroke(event, false);
  };

  #endStroke = event => {
    if (event.pointerId !== this.#stroke?.id) return;
    if (event.type === "pointerup") this.#sampleStroke(event, true);
    this.#stroke = null;
  };

  #sampleStroke(event, finalSample) {
    if (!this.#stroke || this.#saving || !this.#isCurrent() || !event.composedPath().includes(this.#board)) return;
    const pixel = this.#pixelAt(event);
    if (!pixel) return;
    const stroke = this.#stroke;
    const dx = pixel.x - stroke.x, dy = pixel.y - stroke.y;
    if (stroke.radius) {
      if (!dx && !dy) return;
      this.#seeds.push({...pixel, fromX: stroke.x, fromY: stroke.y, radius: stroke.radius, subtract: stroke.subtract});
      Object.assign(stroke, pixel);
      this.#recalculate();
      return;
    }
    const distance = Math.hypot(dx, dy);
    if (!distance) return;
    const count = finalSample ? Math.ceil(distance / sampleStep) : Math.floor(distance / sampleStep);
    if (!count) return;
    const originX = stroke.x, originY = stroke.y;
    for (let i = 1; i <= count; i++) {
      const t = Math.min(1, i * sampleStep / distance);
      stroke.x = Math.round(originX + dx * t);
      stroke.y = Math.round(originY + dy * t);
      this.#seeds.push({x: stroke.x, y: stroke.y, subtract: stroke.subtract});
    }
    this.#recalculate();
  }

  #updateBrushCursor(event) {
    if (!this.#brushCursor) return;
    const pixel = this.#brushMode && !this.#saving && this.#isCurrent()
      && event.composedPath().includes(this.#board) && this.#pixelAt(event);
    this.#brushCursor.visible = Boolean(pixel);
    if (!pixel) return;

    const radius = this.#stroke?.radius ?? this.#brushRadius;
    const subtract = this.#stroke?.subtract ?? event.altKey;
    this.#brushCursor.transform.setFromMatrix(this.#imageTransform(pixel.x + 0.5, pixel.y + 0.5));
    this.#brushCursor.clear().lineStyle(1.5, subtract ? 0xff956e : 0xffffff).drawCircle(0, 0, radius);
  }

  #pixelAt(event) {
    const {background, x, y, stepX, stepY, width, height} = this.#image;
    const screen = new PIXI.Point();
    canvas.app.renderer.events.mapPositionToPoint(screen, event.clientX, event.clientY);
    const local = background.toLocal(screen);
    const px = Math.floor((local.x - x) / stepX);
    const py = Math.floor((local.y - y) / stepY);
    return px >= 0 && py >= 0 && px < width && py < height ? {x: px, y: py} : null;
  }

  #isCurrent() {
    return !this.#lifetime.signal.aborted && canvas.ready && game.user.isGM
      && canvas.scene === this.#scene && canvas.level === this.#level
      && ui.controls.tool?.name === MAGIC_WAND_TOOL && !canvas.regions?.templateMode;
  }

  #recalculate() {
    this.#revision++;
    this.#hasMask = false;
    this.#status("Working");
    if (this.#timer) return;
    this.#timer = setTimeout(() => {
      this.#timer = null;
      this.#request();
    }, 75);
  }

  #request() {
    if (this.#busy || !this.#seeds.length || !this.#worker || !this.#isCurrent()) return;
    this.#busy = true;
    const tolerance = Number(this.element.querySelector("[name=tolerance]").value);
    this.#worker.postMessage({revision: this.#revision, seeds: this.#seeds, tolerance});
  }

  #receive({revision, preview, shapes, tooComplex}) {
    this.#busy = false;
    if (!this.#isCurrent()) return;
    if (revision !== this.#revision) {
      if (!this.#timer) this.#request();
      return;
    }

    if (shapes) {
      if (tooComplex || !shapes.length) {
        this.#saving = false;
        this.#status(tooComplex ? "TooComplex" : "NoPolygon");
      } else void this.#saveRegion(shapes);
      return;
    }

    this.#hasMask = Boolean(preview);
    try {
      if (!preview) {
        this.#hidePreview();
        return this.#status("Empty");
      }

      this.#preview.transform.setFromMatrix(this.#imageTransform(preview.x, preview.y));
      const texture = PIXI.Texture.fromBuffer(preview.pixels, preview.width, preview.height,
        {scaleMode: PIXI.SCALE_MODES.NEAREST});
      this.#preview.texture = texture;
      this.#texture?.destroy(true);
      this.#texture = texture;
      this.#preview.visible = true;
      this.#status("Selected");
    } catch (error) {
      this.#fail(error);
    }
  }

  #imageTransform(px, py) {
    const {background, x, y, stepX, stepY} = this.#image;
    const left = x + px * stepX, top = y + py * stepY;
    const parent = this.#preview.parent;
    const origin = parent.toLocal(new PIXI.Point(left, top), background);
    const column = parent.toLocal(new PIXI.Point(left + stepX, top), background);
    const row = parent.toLocal(new PIXI.Point(left, top + stepY), background);
    return new PIXI.Matrix(column.x - origin.x, column.y - origin.y,
      row.x - origin.x, row.y - origin.y, origin.x, origin.y);
  }

  #hidePreview() {
    if (!this.#preview) return;
    this.#preview.visible = false;
    this.#preview.texture = PIXI.Texture.WHITE;
    this.#texture?.destroy(true);
    this.#texture = null;
  }

  #status(state) {
    this.element.querySelector("[role=status]").textContent = game.i18n.localize(key(state));
    this.#syncControls();
  }

  #syncControls() {
    this.element.querySelector("[name=mode]").disabled = this.#saving;
    this.element.querySelector("[name=brushSize]").disabled = this.#saving || !this.#brushMode;
    this.element.querySelector("[name=tolerance]").disabled = this.#saving;
    this.element.querySelector("[data-action=create]").disabled = !this.#hasMask || this.#saving;
    this.element.querySelector("[data-action=clear]").disabled = !this.#seeds.length || this.#saving;
  }

  #clear() {
    if (this.#saving || !this.#worker) return;
    this.#revision++;
    clearTimeout(this.#timer);
    this.#timer = null;
    this.#seeds = [];
    this.#hasMask = false;
    this.#stroke = null;
    this.#hidePreview();
    this.#status("Ready");
  }

  #fail(error) {
    console.error("Visual Regions | Magic Wand", error);
    this.#worker?.terminate();
    this.#worker = null;
    this.#seeds = [];
    this.#hasMask = false;
    this.#saving = false;
    this.#stroke = null;
    this.#hidePreview();
    this.#status("ReadError");
  }

  #createRegion() {
    if (this.#saving || !this.#hasMask || !this.#isCurrent()) return;
    this.#saving = true;
    this.#stroke = null;
    this.#brushCursor.visible = false;
    this.#status("Saving");
    this.#worker.postMessage({revision: this.#revision, convert: true});
  }

  async #saveRegion(shapes) {
    try {
      const name = this.element.querySelector("[name=regionName]").value.trim() || game.i18n.localize(key("DefaultName"));
      const {background, x, y, stepX, stepY} = this.#image;
      const data = {name, shapes: shapes.map(shape => {
        const points = [];
        for (let i = 0; i < shape.points.length; i += 2) {
          const point = canvas.stage.toLocal(new PIXI.Point(x + shape.points[i] * stepX,
            y + shape.points[i + 1] * stepY), background);
          points.push(point.x, point.y);
        }
        return {...shape, points};
      })};
      if (this.#level) {
        data.levels = [this.#level.id];
        const {bottom, top} = this.#level.elevation;
        data.elevation = {bottom: Number.isFinite(bottom) ? bottom : null, top: Number.isFinite(top) ? top : null};
      }

      const [region] = await this.#scene.createEmbeddedDocuments("Region", [data]);
      if (!region) throw new Error("Region creation was rejected");
      ui.notifications.info(game.i18n.localize(key("Created")));
      await this.close();
    } catch (error) {
      console.error("Visual Regions | Magic Wand", error);
      if (!this.#lifetime.signal.aborted) {
        this.#saving = false;
        this.#status("SaveError");
      }
    }
  }

  close(options) {
    this.#lifetime.abort();
    clearTimeout(this.#timer);
    this.#worker?.terminate();
    this.#worker = null;
    this.#hidePreview();
    this.#brushCursor?.destroy();
    this.#brushCursor = null;
    this.#preview?.destroy();
    this.#preview = null;
    return super.close(options);
  }
}
