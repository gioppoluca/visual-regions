import { visualRegistry } from "./registry.js";
import { reportError, log } from "../common.js";

/** Owns runtime instances for the currently viewed scene only. */
export class VisualManager {
  #instances = new Map();
  #active = false;

  initialize() {
    this.clear();
    this.#active = true;
    for (const region of canvas.regions.placeables) this.syncRegion(region);
  }

  syncRegion(region, {geometry = false} = {}) {
    if (!this.#active || !region || region.isPreview || region.document.parent?.id !== canvas.scene?.id) return;
    const active = new Set();
    for (const behavior of region.document.behaviors) {
      const definition = visualRegistry.get(behavior.type);
      if (!definition || !visualRegistry.isEnabled(behavior.type) || behavior.disabled) continue;
      const key = behavior.uuid;
      active.add(key);
      let entry = this.#instances.get(key);
      try {
        if (!entry || entry.type !== behavior.type || entry.visual.region !== region) {
          if (entry) this.#remove(key);
          const visual = new definition.visual(region, behavior);
          try { visual.mount(canvas.primary); }
          catch (error) { visual.destroy(); throw error; }
          entry = {regionId: region.id, type: behavior.type, visual};
          this.#instances.set(key, entry);
          log("Mounted", key);
        } else {
          entry.visual.update(behavior);
          if (geometry) entry.visual.refreshGeometry();
        }
      } catch (error) {
        this.#remove(key);
        reportError(error, `Rendering ${key}`);
      }
    }
    for (const [key, entry] of this.#instances) {
      if (entry.regionId === region.id && !active.has(key)) this.#remove(key);
    }
  }

  removeRegion(regionId) {
    for (const [key, entry] of this.#instances) {
      if (entry.regionId === regionId) this.#remove(key);
    }
  }

  #remove(key) {
    this.#instances.get(key)?.visual.destroy();
    this.#instances.delete(key);
  }

  clear() {
    for (const key of this.#instances.keys()) this.#remove(key);
    this.#active = false;
  }
}
export const visualManager = new VisualManager();
