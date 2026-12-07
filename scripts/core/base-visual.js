import { VisualLayer } from "./visual-layer.js";
/** One client-side visual per behavior, with independent surface/particle roots. */
export class BaseVisual {
  constructor(region, behavior) {
    this.region = region;
    this.behavior = behavior;
    this.container = null;
    this.particlesContainer = null;
    this.surfaceRoot = null;
    this.particlesRoot = null;
    this._ticker = null;
  }
  get config() { return this.behavior.system; }
  get particlesAboveTokens() { return this.config.particlesAboveTokens; }

  /** Required: surface display object in scene coordinates. */
  createDisplayObject() {
    throw new Error("A visual must implement createDisplayObject().");
  }
  /** Optional: particle display object, including its own mask if needed. */
  createParticleDisplayObject() { return null; }

  applyConfig() {
    this.container.alpha = this.config.opacity;
    this.surfaceRoot.setOrder(this.config.surfaceAboveTokens);
    if (this.particlesContainer) {
      this.particlesContainer.alpha = this.config.opacity;
      this.particlesRoot.setOrder(this.particlesAboveTokens);
    }
  }
  animate(deltaMS) {}
  static get animated() { return false; }

  mount(parent) {
    this.surfaceRoot = parent.addChild(new VisualLayer(this.region));
    this.container = this.createDisplayObject();
    this.container.eventMode = "none";
    this.surfaceRoot.addChild(this.container);
    this.particlesContainer = this.createParticleDisplayObject();
    if (this.particlesContainer) {
      this.particlesRoot = parent.addChild(new VisualLayer(this.region, 1));
      this.particlesContainer.eventMode = "none";
      this.particlesRoot.addChild(this.particlesContainer);
    }
    this.applyConfig();
    parent.sortChildren();
    if (this.constructor.animated) {
      this._ticker = () => this.animate(canvas.app.ticker.deltaMS);
      canvas.app.ticker.add(this._ticker);
    }
  }
  update(behavior) {
    this.behavior = behavior;
    this.applyConfig();
  }
  refreshGeometry() {
    const parent = this.surfaceRoot.parent;
    this.destroy();
    this.mount(parent);
  }
  destroy() {
    if (this._ticker) canvas.app.ticker.remove(this._ticker);
    this._ticker = null;
    this.surfaceRoot?.destroy({children: true});
    this.particlesRoot?.destroy({children: true});
    this.container = this.particlesContainer = this.surfaceRoot = this.particlesRoot = null;
  }
}
