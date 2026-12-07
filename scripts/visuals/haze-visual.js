import { BaseVisual } from "../core/base-visual.js";
import { buildRegionDistanceField } from "../core/region-distance-field.js";
import { HazeShader } from "./haze/haze-shader.js";
export class HazeVisual extends BaseVisual {
  get particlesAboveTokens(){return true;}
  createDisplayObject(){
    this.time=0;this.travel={x:0,y:0};this.field=buildRegionDistanceField(this.region.document.polygonTree,canvas.grid.size);
    this.boundaryTexture=PIXI.Texture.fromBuffer(this.field.data,this.field.width,this.field.height);
    Object.assign(this.boundaryTexture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.OFF});
    return new foundry.canvas.placeables.regions.RegionMesh(this.region,HazeShader);
  }
  createParticleDisplayObject(){return new foundry.canvas.placeables.regions.RegionMesh(this.region,HazeShader);}
  applyConfig(){
    super.applyConfig();this.surfaceRoot.setOrder(false);const d=this.config,b=this.field.bounds;
    const hash=Math.imul(d.seed^(d.seed>>>16),0x45d9f3b),offset=[hash&255,(hash>>>8)&255];
    for(const [index,mesh]of [this.container,this.particlesContainer].entries()){
      mesh.tint=0xffffff;mesh.alpha=d.opacity*(index?d.upperOpacity:d.lowerOpacity);mesh.visible=d.density>0&&mesh.alpha>0;
      Object.assign(mesh.shader.uniforms,{uBoundary:this.boundaryTexture,uBounds:[b.x,b.y,b.width,b.height],
        uDistanceRange:this.field.range,uGridSize:canvas.grid.size,uEdgeFade:d.edgeFade,uScale:d.scale,
        uTime:this.time,uDrift:this.drift(),uOffset:[offset[0]+index*71,offset[1]+index*29],
        uHazeColor:[1,3,5].map(i=>Number.parseInt(d.color.slice(i,i+2),16)/255),uDensity:d.density,uVariation:d.variation});
    }
    const moving=d.opacity>0&&d.density>0&&(d.lowerOpacity>0||d.upperOpacity>0)&&d.variation>0&&(d.speed>0||d.evolution>0);
    if(moving&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
    else if(!moving&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
  }
  drift(){return [this.travel.x,this.travel.y].map(v=>((v/this.config.scale)%256+256)%256);}
  animate(deltaMS){
    const d=this.config,seconds=Math.min(deltaMS,100)/1000,angle=d.direction*Math.PI/180;
    this.travel.x+=Math.cos(angle)*seconds*d.speed;this.travel.y+=Math.sin(angle)*seconds*d.speed;
    this.time=(this.time+seconds*d.evolution*Math.PI*2)%(Math.PI*200);
    for(const mesh of [this.container,this.particlesContainer])Object.assign(mesh.shader.uniforms,{uTime:this.time,uDrift:this.drift()});
  }
  destroy(){super.destroy();this.boundaryTexture?.destroy(true);this.boundaryTexture=null;this.field=null;}
}
