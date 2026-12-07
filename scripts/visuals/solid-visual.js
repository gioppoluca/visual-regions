import { BaseVisual } from "../core/base-visual.js";
/** Reference implementation: uses the native Region shader and triangulated shape. */
export class SolidVisual extends BaseVisual {
  createDisplayObject() {
    return new foundry.canvas.placeables.regions.RegionMesh(this.region);
  }
  applyConfig() {
    super.applyConfig();
    this.container.tint = Number.parseInt(this.config.color.slice(1), 16);
  }
}
