import { loadSpriteAtlas } from "../../core/sprite-atlas.js";
import { reportError } from "../../common.js";
const random = (min, max) => min + Math.random() * (max - min);

/** A bounded, reusable population; shared atlas textures outlive this group. */
export class SwarmGroup {
  constructor(parent, tree, gridSize, species) {
    Object.assign(this, {tree, gridSize, species});
    this.root = parent.addChild(new PIXI.Container());
    this.particles = [];
    this.generation = 0;
    this.destroyed = false;
  }
  configure(data, count) {
    const id = this.species.id;
    const sizes = JSON.stringify([data[`${id}MinSize`], data[`${id}MaxSize`]]);
    if (sizes !== this.sizes) {
      for (const p of this.particles) this.setSize(p, data);
      this.sizes = sizes;
    }
    this.data = data;
    this.count = count;
    const signature = count ? JSON.stringify([data[`${id}Texture`], data[`${id}Rows`]]) : null;
    if (signature === this.signature) { this.resize(); return; }
    this.signature = signature;
    const generation = ++this.generation;
    this.clear();
    this.frames = null;
    if (!count) return;
    loadSpriteAtlas(data[`${id}Texture`], data[`${id}Rows`]).then(frames => {
      if (this.destroyed || generation !== this.generation) return;
      this.frames = frames;
      this.resize();
    }).catch(error => reportError(error, `Loading insects ${id} atlas`));
  }
  resize() {
    while (this.particles.length > this.count) this.particles.pop().sprite.destroy();
    if (!this.frames) return;
    while (this.particles.length < this.count) {
      const sprite = this.root.addChild(new PIXI.Sprite(this.frames[0]));
      sprite.anchor.set(0.5);
      const particle = {sprite};
      this.reset(particle, true);
      this.particles.push(particle);
    }
  }
  reset(p, initial = false) {
    const point = this.tree.sampleInterior();
    p.x = point.x; p.y = point.y;
    p.life = random(this.data.minLife, this.data.maxLife);
    p.age = initial ? random(0.3, p.life * 0.8) : 0;
    p.heading = random(0, Math.PI * 2);
    p.target = p.heading;
    p.turn = random(0.2, 1.5);
    p.speed = this.gridSize * this.species.speed * random(0.65, 1.35);
    p.phase = random(0, this.frames.length);
    p.fps = this.species.fps * random(0.8, 1.2);
    p.escape = null;
    this.setSize(p, this.data);
    p.sprite.position.set(p.x, p.y);
    p.sprite.rotation = p.heading;
    p.sprite.alpha = initial ? 1 : 0;
  }
  setSize(p, data) {
    const id = this.species.id;
    const size = random(data[`${id}MinSize`], data[`${id}MaxSize`]);
    p.sprite.width = p.sprite.height = size * this.gridSize / 100;
  }
  animate(seconds) {
    for (const p of this.particles) {
      p.age += seconds;
      if (p.age >= p.life) { this.reset(p); continue; }
      p.turn -= seconds;
      if (p.turn <= 0) {
        p.target = p.heading + random(-2.2, 2.2);
        p.turn = random(0.3, 1.6);
      }
      const difference = Math.atan2(Math.sin(p.target - p.heading), Math.cos(p.target - p.heading));
      p.heading += difference * Math.min(1, seconds * 4);
      const distance = p.speed * this.data.movementSpeed * seconds;
      p.x += Math.cos(p.heading) * distance;
      p.y += Math.sin(p.heading) * distance;
      if (p.escape === null && !this.tree.testPoint(p)) {
        p.escape = 0;
        p.exitX = p.x; p.exitY = p.y;
      }
      if (p.escape !== null) {
        p.escape += seconds;
        // End escapes even after re-entry; also bound their distance.
        if (p.escape >= this.data.escapeDuration || Math.hypot(p.x - p.exitX, p.y - p.exitY) >= this.gridSize * 0.25) {
          this.reset(p); continue;
        }
      }
      p.sprite.position.set(p.x, p.y);
      p.sprite.rotation = p.heading;
      p.sprite.texture = this.frames[Math.floor(p.age * p.fps + p.phase) % this.frames.length];
      p.sprite.alpha = Math.max(0, Math.min(1, p.age / 0.2, (p.life - p.age) / 0.4,
        p.escape === null ? 1 : 1 - p.escape / this.data.escapeDuration));
    }
  }
  clear() {
    for (const {sprite} of this.particles) sprite.destroy();
    this.particles.length = 0;
  }
  destroy() {
    this.destroyed = true;
    ++this.generation;
    this.clear();
    this.root.destroy({children: true});
  }
}
