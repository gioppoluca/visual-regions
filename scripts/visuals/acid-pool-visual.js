import { BaseVisual } from "../core/base-visual.js";
import { AcidPoolShader } from "./acid-pool/acid-pool-shader.js";
import { BubbleEmitter } from "./acid-pool/bubble-emitter.js";

export class AcidPoolVisual extends BaseVisual {
  static get animated() { return true; }

  createDisplayObject() {
    this.elapsed = 0;
    this.surface = new foundry.canvas.placeables.regions.RegionMesh(this.region, AcidPoolShader);
    return this.surface;
  }

  createParticleDisplayObject() {
    const container = new PIXI.Container();
    this.emitter = new BubbleEmitter(container, this.region.document.polygonTree);
    const mask = container.addChild(new PIXI.Graphics());
    mask.beginFill(0xffffff);
    this.region.document.polygonTree.drawShape(mask);
    mask.endFill();
    this.emitter.layer.mask = mask;
    return container;
  }

  applyConfig() {
    super.applyConfig();
    this.surface.tint = Number.parseInt(this.config.color.slice(1), 16);
    this.emitter.configure(this.config);
  }

  animate(deltaMS) {
    // Skip elapsed background-tab time instead of producing a burst of catch-up particles.
    const seconds = Math.min(deltaMS, 100) / 1000;
    this.elapsed += seconds;
    this.surface.shader.uniforms.uTime = this.elapsed;
    this.emitter.animate(seconds);
  }

  destroy() {
    this.emitter?.destroy();
    this.emitter = null;
    super.destroy();
  }
}
