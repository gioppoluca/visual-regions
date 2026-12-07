import { PondSpriteGroup } from "./sprite-group.js";
export class FishGroup extends PondSpriteGroup {
  animateParticle(particle,seconds) { this.move(particle,seconds); }
}
