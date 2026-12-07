import { BaseVisual } from "../core/base-visual.js";
import { reportError } from "../common.js";
import { loadThornsAtlas } from "./thorns/atlas.js";
import { scatterThorns,buildThornGeometry } from "./thorns/geometry.js";
import { THORNS_VERTEX,THORNS_FRAGMENT } from "./thorns/thorns-shader.js";

export class ThornsVisual extends BaseVisual {
  get naturalColors(){return false;}
  createDisplayObject() {
    this.generation=(this.generation??0)+1;this.layoutKey=null;this.windTime=0;
    const root=new PIXI.Container();this.shadows=root.addChild(new PIXI.Container());this.branches=root.addChild(new PIXI.Container());
    return root;
  }
  applyConfig() {
    super.applyConfig();this.updateUniforms();this.updateWindTicker();const d=this.config;
    const key=JSON.stringify([d.density,d.minSize,d.maxSize,d.seed,d.texture,d.atlasRows]);
    if(key===this.layoutKey)return;
    this.layoutKey=key;const generation=++this.generation;this.clearMesh();
    const patches=scatterThorns(this.region.document.polygonTree,canvas.grid.size,d);this.patchCount=patches.length;
    if(!patches.length)return;
    loadThornsAtlas(d.texture,d.atlasRows).then(atlas=>{
      if(generation!==this.generation)return;
      const data=buildThornGeometry(patches,atlas.rows);
      const geometry=new PIXI.Geometry().addAttribute("aVertexPosition",data.positions,2)
        .addAttribute("aTextureCoord",data.uvs,2).addAttribute("aAxis",data.axes,2)
        .addAttribute("aColorIndex",data.colorIndices,1).addAttribute("aLocal",data.locals,2)
        .addAttribute("aPhase",data.phases,1).addIndex(data.indices);
      this.material=new PIXI.MeshMaterial(PIXI.Texture.WHITE,{program:PIXI.Program.from(THORNS_VERTEX,THORNS_FRAGMENT),
        uniforms:{uAtlas:atlas.texture,uHeight:atlas.heightTexture,uTexel:[1/atlas.width,1/atlas.height],
          uBarkColors:new Float32Array(9),uLight:[0,0,1],uRelief:0,
          uCellSize:[0.25,1/atlas.rows],uWindStrength:0,uWindTime:this.windTime,uNaturalColors:this.naturalColors?1:0,
          uShadow:0,uShadowOpacity:0}});
      this.mesh=this.branches.addChild(new PIXI.Mesh(geometry,this.material));this.mesh.eventMode="none";this.updateUniforms();
    }).catch(error=>{if(generation===this.generation)reportError(error,"Loading thorns atlas");});
  }
  updateUniforms() {
    if(!this.material)return;
    const d=this.config,angle=d.lightAngle*Math.PI/180,length=Math.hypot(1,1.2);
    Object.assign(this.material.uniforms,{uBarkColors:new Float32Array([d.color,d.color2,d.color3].flatMap(hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255))),
      uWindStrength:d.windEnabled?d.windStrength:0,uWindTime:this.windTime,
      uRelief:d.relief,uLight:[Math.cos(angle)/length,Math.sin(angle)/length,1.2/length]});
    if(d.shadowEnabled&&!this.shadowMesh){
      this.shadowMaterial=new PIXI.MeshMaterial(PIXI.Texture.WHITE,{program:PIXI.Program.from(THORNS_VERTEX,THORNS_FRAGMENT),uniforms:{...this.material.uniforms}});
      this.shadowMesh=this.shadows.addChild(new PIXI.Mesh(this.mesh.geometry,this.shadowMaterial));this.shadowMesh.eventMode="none";
    }
    if(this.shadowMesh){
      this.shadowMesh.visible=d.shadowEnabled;
      const distance=d.shadowDistance*canvas.grid.size/100;
      this.shadowMesh.position.set(-Math.cos(angle)*distance,-Math.sin(angle)*distance);
      Object.assign(this.shadowMaterial.uniforms,this.material.uniforms,{uShadow:1,uShadowOpacity:d.shadowOpacity});
    }
  }
  updateWindTicker() {
    const d=this.config,moving=d.density>0&&d.windEnabled&&d.windStrength>0&&d.windSpeed>0;
    if(moving&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
    else if(!moving&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
  }
  animate(deltaMS) {
    // Both sine frequencies repeat after 100 main cycles; keep GPU phase precise.
    this.windTime=(this.windTime+Math.min(deltaMS,100)/1000*this.config.windSpeed*Math.PI*2)%(Math.PI*200);
    if(this.material)this.material.uniforms.uWindTime=this.windTime;
    if(this.shadowMaterial)this.shadowMaterial.uniforms.uWindTime=this.windTime;
  }
  clearMesh(){this.shadowMesh?.destroy({children:true});this.shadowMaterial?.destroy();this.shadowMesh=this.shadowMaterial=null;
    this.mesh?.destroy({children:true});this.material?.destroy();this.mesh=this.material=null;this.patchCount=0;}
  destroy(){this.generation=(this.generation??0)+1;this.clearMesh();super.destroy();this.branches=this.shadows=null;this.layoutKey=null;}
}
