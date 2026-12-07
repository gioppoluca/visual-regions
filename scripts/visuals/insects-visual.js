import { BaseVisual } from "../core/base-visual.js";
import { INSECT_SPECIES, allocatePopulation } from "./insects/species.js";
import { SwarmGroup } from "./insects/swarm-group.js";

export class InsectsVisual extends BaseVisual {
  static get animated() { return true; }
  createDisplayObject() { return new PIXI.Container(); }
  createParticleDisplayObject() {
    const root = new PIXI.Container();
    const tree = this.region.document.polygonTree;
    this.groups = INSECT_SPECIES.map(species => new SwarmGroup(root, tree, canvas.grid.size, species));
    return root;
  }
  applyConfig() {
    super.applyConfig();
    const counts = allocatePopulation(this.config, this.region.document.polygonTree.area, canvas.grid.size);
    this.groups.forEach((group, i) => group.configure(this.config, counts[i]));
  }
  animate(deltaMS) {
    const seconds = Math.min(deltaMS, 100) / 1000;
    for (const group of this.groups) group.animate(seconds);
  }
  destroy() {
    for (const group of this.groups ?? []) group.destroy();
    this.groups = [];
    super.destroy();
  }
}
