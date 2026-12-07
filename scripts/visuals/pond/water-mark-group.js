import { PondSpriteGroup } from "./sprite-group.js";
/** Independent local events with random pauses, shared by rings and shore wavelets. */
export class WaterMarkGroup extends PondSpriteGroup {
  addParticle(point) {
    super.addParticle(point);
    const particle=this.particles.at(-1);
    particle.duration=1.6+Math.random()*1.4;
    particle.pause=1.5+Math.random()*3;
    particle.age=-Math.random()*particle.pause;
    particle.sprite.alpha=0;
  }
  restart(particle) {}
  animate(seconds) {
    for (const particle of this.particles) {
      particle.age+=seconds;
      if (particle.age>=particle.duration) {
        particle.duration=1.6+Math.random()*1.4;
        particle.pause=1.5+Math.random()*3;
        particle.age=-particle.pause;
        this.restart(particle);
      }
      if (particle.age<0) {particle.sprite.alpha=0;continue;}
      const progress=particle.age/particle.duration;
      particle.sprite.texture=this.frames[Math.min(this.frames.length-1,Math.floor(progress*this.frames.length))];
      particle.sprite.alpha=Math.sin(progress*Math.PI)*0.75;
    }
  }
}
