import { PondSpriteGroup } from "./sprite-group.js";
/** Natural-color cattail patches with a centered root pivot. */
export class TyphaGroup extends PondSpriteGroup {
  static boundary = true;
  static frameRate = 3;
  animateParticle(particle,seconds) {
    particle.sprite.rotation=particle.baseAngle+Math.sin(particle.time*0.9+particle.phase)*0.045;
  }
}
