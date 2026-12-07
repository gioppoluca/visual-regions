import { FrostVisual } from "./frost-visual.js";
import { CrystalFrostShader } from "./frost/crystal-frost-shader.js";
export class CrystalFrostVisual extends FrostVisual {
  static get shaderClass(){return CrystalFrostShader;}
}
