import { WaterMarkGroup } from "./water-mark-group.js";
export class WaterRingsGroup extends WaterMarkGroup {
  restart(particle) {
    const point=this.tree.sampleInterior();
    particle.x=point.x;particle.y=point.y;
    particle.sprite.position.set(point.x,point.y);
    const size=this.config.MinSize+Math.random()*(this.config.MaxSize-this.config.MinSize);
    particle.sprite.width=particle.sprite.height=size;
  }
}
