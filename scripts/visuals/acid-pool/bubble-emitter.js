import { reportError } from "../../common.js";
import { loadSpriteAtlas } from "../../core/sprite-atlas.js";
const MAX_BUBBLES = 300;

export function bubbleRate(area, gridSize, density) {
  return Math.min(MAX_BUBBLES, area / (gridSize * gridSize) * density);
}

export class BubbleEmitter {
  constructor(parent, polygonTree) {
    this.tree = polygonTree;
    this.layer = parent.addChild(new PIXI.Container());
    this.particles = [];
    this.frames = null;
    this.config = null;
    this.pending = false;
    this.destroyed = false;
    this.remaining = 0;
  }

  configure(config) {
    this.config = config;
    this.rate = bubbleRate(this.tree.area, canvas.grid.size, config.bubbleDensity);
    if (!config.bubbles || !this.rate) {
      this.clear();
      return;
    }
    const key = JSON.stringify([config.bubbleAtlas, config.bubbleAtlasRows]);
    if (key !== this.atlasKey) {
      this.clear();
      this.atlasKey = key;
      this.frames = null;
      this.pending = false;
    }
    const tint = Number.parseInt(config.bubbleColor.slice(1), 16);
    for (const particle of this.particles) particle.sprite.tint = tint;
    if (!this.frames && !this.pending) {
      this.pending = true;
      loadSpriteAtlas(config.bubbleAtlas, config.bubbleAtlasRows).then(frames => {
        if (!this.destroyed && this.atlasKey === key) {
          this.frames = frames;
          this.remaining = this.nextInterval();
        }
      }).catch(error => reportError(error, "Loading acid-pool bubble atlas"));
    }
  }

  nextInterval() { return -Math.log(1 - Math.random()) / this.rate; }

  spawn() {
    if (this.particles.length >= MAX_BUBBLES) return;
    const point = this.tree.sampleInterior();
    const sprite = this.layer.addChild(new PIXI.Sprite(this.frames[0]));
    sprite.anchor.set(0.5);
    sprite.position.set(point.x, point.y);
    sprite.rotation = Math.random() * Math.PI * 2;
    const size = this.config.bubbleMinSize + Math.random() * (this.config.bubbleMaxSize - this.config.bubbleMinSize);
    sprite.width = sprite.height = size;
    sprite.tint = Number.parseInt(this.config.bubbleColor.slice(1), 16);
    this.particles.push({sprite, age: 0, duration: 0.9 + Math.random() * 0.6});
  }

  animate(seconds) {
    if (!this.config.bubbles || !this.rate || !this.frames) return;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];
      particle.age += seconds;
      const progress = particle.age / particle.duration;
      if (progress >= 1) {
        particle.sprite.destroy();
        this.particles.splice(i, 1);
      } else {
        particle.sprite.texture = this.frames[Math.floor(progress * this.frames.length)];
        particle.sprite.alpha = Math.min(1, progress * 12) * Math.min(1, (1 - progress) * 6);
      }
    }
    this.remaining -= seconds;
    while (this.remaining <= 0) {
      this.spawn();
      this.remaining += this.nextInterval();
    }
  }

  clear() {
    for (const {sprite} of this.particles) sprite.destroy();
    this.particles.length = 0;
    this.remaining = this.rate ? this.nextInterval() : 0;
  }

  destroy() {
    this.destroyed = true;
    this.clear();
    this.layer.destroy();
  }
}
