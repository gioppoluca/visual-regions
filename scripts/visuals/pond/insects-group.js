import { PondSpriteGroup } from "./sprite-group.js";
export class InsectsGroup extends PondSpriteGroup {
  static frameRate = 24;
  animateParticle(particle,seconds) { this.move(particle,seconds,true); }
}
