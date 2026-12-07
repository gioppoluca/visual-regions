import { BaseVisual } from "../core/base-visual.js";
import { PondShader } from "./pond/pond-shader.js";
import { FishGroup } from "./pond/fish-group.js";
import { InsectsGroup } from "./pond/insects-group.js";
import { PlantsGroup } from "./pond/plants-group.js";
import { ShoreGroup } from "./pond/shore-group.js";
import { TyphaGroup } from "./pond/typha-group.js";
import { WaveletsGroup } from "./pond/wavelets-group.js";
import { WaterRingsGroup } from "./pond/water-rings-group.js";
import { reportError } from "../common.js";

export class PondVisual extends BaseVisual {
  static get animated() { return true; }
  // Upper decorations must stay above the water even when it is above tokens.
  get particlesAboveTokens() { return this.config.surfaceAboveTokens || this.config.particlesAboveTokens; }

  createDisplayObject() {
    const container = new PIXI.Container();
    this.groups = {};
    this.groups.fish = new FishGroup(container,this.region.document.polygonTree,canvas.grid.size,"fish");
    this.surface = container.addChild(new foundry.canvas.placeables.regions.RegionMesh(this.region,PondShader));
    this.elapsed = 0;
    return container;
  }
  createParticleDisplayObject() {
    const container = new PIXI.Container();
    const tree = this.region.document.polygonTree, size = canvas.grid.size;
    this.groups.wavelets = new WaveletsGroup(container,tree,size,"wavelets");
    this.groups.waterRings = new WaterRingsGroup(container,tree,size,"waterRings");
    this.groups.shore = new ShoreGroup(container,tree,size,"shore");
    this.groups.plants = new PlantsGroup(container,tree,size,"plants");
    this.groups.typha = new TyphaGroup(container,tree,size,"typha");
    this.groups.insects = new InsectsGroup(container,tree,size,"insects");
    return container;
  }
  applyConfig() {
    super.applyConfig();
    // Water transparency should reveal fish without making shore stones translucent.
    this.container.alpha = this.particlesContainer.alpha = 1;
    this.surface.alpha = this.config.opacity;
    this.surface.tint = Number.parseInt(this.config.color.slice(1),16);
    this.surface.shader.uniforms.uGridSize = canvas.grid.size;
    this.surface.shader.uniforms.uSpeed = this.config.waterSpeed;
    this.surface.shader.uniforms.uTextureScale = this.config.waterTextureScale;
    this.surface.shader.uniforms.uDistortion = this.config.waterDistortion;
    this.surface.shader.uniforms.uCaustics = this.config.causticsEnabled ? this.config.causticsStrength : 0;
    this.updateWaterTexture();
    for (const group of Object.values(this.groups)) group.configure(this.config);
  }
  updateWaterTexture() {
    const key=this.config.waterTextureEnabled ? this.config.waterTexture : "";
    if (key===this.waterTextureKey) return;
    this.waterTextureKey=key;
    const generation=this.waterTextureGeneration=(this.waterTextureGeneration ?? 0)+1;
    this.surface.shader.uniforms.uUseWaterTexture=false;
    this.surface.shader.uniforms.uWaterTexture=PIXI.Texture.WHITE;
    if (!key) return;
    PIXI.Assets.load(key).then(texture=>{
      if (generation!==this.waterTextureGeneration || key!==this.waterTextureKey) return;
      this.surface.shader.uniforms.uWaterTexture=texture;
      this.surface.shader.uniforms.uUseWaterTexture=true;
    }).catch(error=>reportError(error,"Loading pond background texture"));
  }
  animate(deltaMS) {
    const seconds = Math.min(deltaMS,100)/1000;
    this.elapsed += seconds;
    this.surface.shader.uniforms.uTime = this.elapsed;
    for (const group of Object.values(this.groups)) group.animate(seconds);
  }
  destroy() {
    for (const group of Object.values(this.groups ?? {})) group.destroy();
    this.groups = {};
    this.waterTextureGeneration=(this.waterTextureGeneration ?? 0)+1;
    this.waterTextureKey=null;
    super.destroy();
  }
}
