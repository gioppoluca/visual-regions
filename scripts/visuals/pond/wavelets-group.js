import { WaterMarkGroup } from "./water-mark-group.js";
import { insetPerimeterPoint } from "../../core/perimeter-scatter.js";
export class WaveletsGroup extends WaterMarkGroup {
  static boundary=true;
  static clipped=true;
  addParticle(point) {
    super.addParticle(point);
    const particle=this.particles.at(-1);
    const inset=insetPerimeterPoint(this.tree,point,particle.sprite.width*0.22);
    if (!inset) {particle.sprite.destroy();this.particles.pop();return;}
    particle.x=inset.x;particle.y=inset.y;
    particle.sprite.position.set(inset.x,inset.y);
    // Atlas crests run along X: rotate X onto the shoreline tangent.
    particle.sprite.rotation=inset.angle;
  }
}
