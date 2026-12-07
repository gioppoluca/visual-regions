import { loadSpriteAtlas } from "../../core/sprite-atlas.js";
import { measurePerimeter, scatterPerimeter } from "../../core/perimeter-scatter.js";
import { reportError } from "../../common.js";
const MAX_SPRITES = 256;

/** Shared ownership, lazy atlas loading and persistent population for pond groups. */
export class PondSpriteGroup {
  static boundary = false;
  static clipped = false;
  static animated = true;
  static frameRate = 12;
  constructor(parent, tree, gridSize, id) {
    this.tree = tree;
    this.gridSize = gridSize;
    this.id = id;
    this.root = parent.addChild(new PIXI.Container());
    this.layer = this.root.addChild(new PIXI.Container());
    this.particles = [];
    this.generation = 0;
    this.destroyed = false;
    this.boundary = this.constructor.boundary ? measurePerimeter(tree) : null;
    if (!this.constructor.boundary || this.constructor.clipped) {
      const mask = this.root.addChild(new PIXI.Graphics());
      mask.beginFill(0xffffff);
      tree.drawShape(mask);
      mask.endFill();
      this.layer.mask = mask;
    }
  }

  configure(data) {
    const next = {};
    for (const key of ["Enabled", "Color", "Density", "MinSize", "MaxSize", "Texture", "Rows"]) next[key] = data[this.id + key];
    this.config = next;
    const signature = JSON.stringify([next.Enabled,next.Density,next.MinSize,next.MaxSize,next.Texture,next.Rows]);
    const tint = Number.parseInt(next.Color.slice(1),16);
    for (const {sprite} of this.particles) sprite.tint = tint;
    if (signature === this.signature) return;
    this.signature = signature;
    const generation = ++this.generation;
    this.clear();
    if (!next.Enabled || !next.Density) return;
    const measure = this.constructor.boundary ? this.boundary.length / this.gridSize : this.tree.area / (this.gridSize*this.gridSize);
    const count = Math.min(MAX_SPRITES,Math.round(measure*next.Density));
    if (!count) return;
    loadSpriteAtlas(next.Texture,next.Rows).then(frames => {
      if (this.destroyed || generation !== this.generation) return;
      this.frames = frames;
      const points = this.constructor.boundary ? scatterPerimeter(this.boundary,count) : null;
      for (let i=0;i<count;i++) this.addParticle(points?.[i] ?? this.tree.sampleInterior());
    }).catch(error => reportError(error,`Loading pond ${this.id} atlas`));
  }

  addParticle(point) {
    const phase = Math.random()*this.frames.length;
    const sprite = this.layer.addChild(new PIXI.Sprite(this.frames[Math.floor(phase)]));
    sprite.anchor.set(0.5);
    sprite.position.set(point.x,point.y);
    const size = this.config.MinSize + Math.random()*(this.config.MaxSize-this.config.MinSize);
    sprite.width = sprite.height = size;
    sprite.tint = Number.parseInt(this.config.Color.slice(1),16);
    const heading = Math.random()*Math.PI*2;
    sprite.rotation = heading;
    this.particles.push({sprite,x:point.x,y:point.y,heading,target:heading,
      time:0,phase,turn:0,baseAngle:heading,speed:this.gridSize*(0.12+Math.random()*0.10)});
  }

  animate(seconds) {
    if (!this.constructor.animated) return;
    for (const particle of this.particles) {
      particle.time += seconds;
      particle.sprite.texture = this.frames[Math.floor(particle.time*this.constructor.frameRate+particle.phase)%this.frames.length];
      this.animateParticle(particle,seconds);
    }
  }
  animateParticle(particle,seconds) {}

  /** Steer inside the polygon; the mask also clips the sprite footprint at edges. */
  move(particle,seconds,fast = false) {
    particle.turn -= seconds;
    if (particle.turn <= 0) {
      particle.target = particle.heading + (Math.random()-0.5)*(fast ? 4 : 1.5);
      particle.turn = fast ? 0.3+Math.random()*0.6 : 1.5+Math.random()*2.5;
    }
    const difference = Math.atan2(Math.sin(particle.target-particle.heading),Math.cos(particle.target-particle.heading));
    particle.heading += difference*Math.min(1,seconds*(fast ? 5 : 2));
    const distance = particle.speed*(fast ? 2.2 : 1)*seconds;
    const point = {x:particle.x+Math.cos(particle.heading)*distance,y:particle.y+Math.sin(particle.heading)*distance};
    if (this.tree.testPoint(point)) {
      particle.x=point.x;particle.y=point.y;
    } else {
      const target = this.tree.sampleInterior();
      particle.target = Math.atan2(target.y-particle.y,target.x-particle.x);
      particle.turn = 1;
    }
    particle.sprite.position.set(particle.x,particle.y);
    particle.sprite.rotation = particle.heading;
  }
  clear() {
    for (const {sprite} of this.particles) sprite.destroy();
    this.particles.length = 0;
  }
  destroy() {
    this.destroyed = true;
    ++this.generation;
    this.clear();
    this.root.destroy({children:true});
  }
}
