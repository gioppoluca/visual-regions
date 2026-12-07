import { PondSpriteGroup } from "./sprite-group.js";
export class PlantsGroup extends PondSpriteGroup {
  static boundary = true;
  static frameRate = 3;
  addParticle(point) {
    super.addParticle(point);
    // The bundled reed atlas roots sit at 65% of the cell height.
    this.particles.at(-1).sprite.anchor.set(0.5,0.65);
  }
  animateParticle(particle,seconds) {
    particle.sprite.rotation = particle.baseAngle + Math.sin(particle.time*1.2+particle.phase)*0.06;
  }
}
