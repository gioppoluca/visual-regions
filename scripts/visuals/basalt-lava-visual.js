import { LavaCracksVisual } from "./lava-cracks-visual.js";
import { BasaltLavaShader } from "./lava-cracks/basalt-lava-shader.js";
export class BasaltLavaVisual extends LavaCracksVisual {
  static get shaderClass(){return BasaltLavaShader;}
  applyConfig(){
    super.applyConfig();
    Object.assign(this.container.shader.uniforms,{uCrustColor:[1,3,5].map(i=>parseInt(this.config.crustColor.slice(i,i+2),16)/255),uRelief:this.config.relief});
  }
}
