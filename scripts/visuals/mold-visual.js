import { BaseVisual } from "../core/base-visual.js";
import { reportError } from "../common.js";
import { buildRegionDistanceField } from "../core/region-distance-field.js";
import { loadMoldAtlas } from "./mold/atlas.js";
import { MoldShader } from "./mold/mold-shader.js";
const rgb=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255);
export class MoldVisual extends BaseVisual {
  createDisplayObject(){
    this.generation=(this.generation??0)+1;this.atlasReady=false;const generation=this.generation;
    this.field=buildRegionDistanceField(this.region.document.polygonTree,canvas.grid.size);
    this.boundaryTexture=PIXI.Texture.fromBuffer(this.field.data,this.field.width,this.field.height);
    Object.assign(this.boundaryTexture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.OFF});
    const mesh=new foundry.canvas.placeables.regions.RegionMesh(this.region,MoldShader);
    loadMoldAtlas().then(texture=>{
      if(generation!==this.generation)return;
      mesh.shader.uniforms.uAtlas=texture;this.atlasReady=true;this.applyConfig();
    }).catch(error=>{if(generation===this.generation)reportError(error,"Loading mold atlas");});
    return mesh;
  }
  applyConfig(){
    super.applyConfig();this.surfaceRoot.setOrder(false);this.container.tint=0xffffff;
    const d=this.config,b=this.field.bounds;
    this.container.visible=this.atlasReady&&d.coverage>0&&d.opacity>0;
    Object.assign(this.container.shader.uniforms,{uBoundary:this.boundaryTexture,uBounds:[b.x,b.y,b.width,b.height],
      uGridSize:canvas.grid.size,uDistanceRange:this.field.range,uFeather:Math.max(d.feather,this.field.cell*2/canvas.grid.size),
      uCoverage:d.coverage,uSize:d.colonySize,uDetail:d.detail,uRelief:d.relief,uSeed:d.seed,
      uCenter:rgb(d.centerColor),uMargin:rgb(d.marginColor),uFilament:rgb(d.filamentColor)});
  }
  destroy(){this.generation=(this.generation??0)+1;super.destroy();this.boundaryTexture?.destroy(true);this.boundaryTexture=null;this.field=null;this.atlasReady=false;}
}
