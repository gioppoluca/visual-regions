import { BaseVisual } from "../core/base-visual.js";
import { loadSpriteAtlas } from "../core/sprite-atlas.js";
import { SPIKES_ATLAS,reportError } from "../common.js";
import { placeSpikes,buildSpikeGeometry } from "./spikes/lattice.js";
import { SPIKES_VERTEX,SPIKES_FRAGMENT } from "./spikes/spikes-shader.js";

export class SpikesVisual extends BaseVisual {
  createDisplayObject(){this.generation=(this.generation??0)+1;this.layoutKey=null;this.phase=0;return new PIXI.Container();}
  applyConfig() {
    super.applyConfig();this.updateUniforms();this.updateTicker();const d=this.config;
    const key=JSON.stringify([d.spacing,d.size,d.seed,d.texture,d.atlasRows]);
    if(key===this.layoutKey)return;
    this.layoutKey=key;const generation=++this.generation;this.clearMesh();
    const layout=placeSpikes(this.region.document.polygonTree,canvas.grid.size,d);
    this.effectiveSpacing=layout.spacing;this.spikeCount=layout.points.length;if(!this.spikeCount)return;
    loadSpriteAtlas(d.texture||SPIKES_ATLAS,d.atlasRows).then(frames=>{
      if(generation!==this.generation)return;
      const base=frames[0].baseTexture,data=buildSpikeGeometry(layout.points);
      const geometry=new PIXI.Geometry().addAttribute("aVertexPosition",data.positions,2)
        .addAttribute("aLocal",data.locals,2).addAttribute("aVariant",data.variants,1)
        .addAttribute("aPhase",data.phases,1).addIndex(data.indices);
      this.material=new PIXI.MeshMaterial(frames[0],{program:PIXI.Program.from(SPIKES_VERTEX,SPIKES_FRAGMENT),
        uniforms:{uAtlas:frames[0],uRows:d.atlasRows,uTexel:[1/base.width,1/base.height],
          uPhase:this.phase,uStagger:0,uAnimate:0,uTiming:[0.2,0.6,0.8]}});
      this.mesh=this.container.addChild(new PIXI.Mesh(geometry,this.material));this.mesh.eventMode="none";this.updateUniforms();
    }).catch(error=>{if(generation===this.generation)reportError(error,"Loading spikes atlas");});
  }
  updateUniforms() {
    if(!this.material)return;
    const d=this.config,total=d.riseTime+d.holdTime+d.fallTime+d.restTime;
    Object.assign(this.material.uniforms,{uPhase:this.phase,uStagger:d.staggered?1:0,uAnimate:d.animated?1:0,
      uTiming:[d.riseTime/total,(d.riseTime+d.holdTime)/total,(d.riseTime+d.holdTime+d.fallTime)/total]});
  }
  updateTicker() {
    if(this.config.animated&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
    else if(!this.config.animated&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
  }
  animate(deltaMS) {
    const d=this.config,total=d.riseTime+d.holdTime+d.fallTime+d.restTime;
    this.phase=(this.phase+Math.min(deltaMS,100)/1000/total)%1;
    if(this.material)this.material.uniforms.uPhase=this.phase;
  }
  clearMesh(){this.mesh?.destroy({children:true});this.material?.destroy();this.mesh=this.material=null;this.spikeCount=0;}
  destroy(){this.generation=(this.generation??0)+1;this.clearMesh();super.destroy();this.layoutKey=null;}
}
