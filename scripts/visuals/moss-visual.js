import { BaseVisual } from "../core/base-visual.js";
import { reportError } from "../common.js";
import { loadMossAtlas } from "./moss/atlas.js";
import { scatterMoss,buildMossGeometry } from "./moss/geometry.js";
import { MOSS_VERTEX,MOSS_FRAGMENT } from "./moss/moss-shader.js";
export class MossVisual extends BaseVisual {
  createDisplayObject(){this.generation=(this.generation??0)+1;this.layoutKey=null;return new PIXI.Container();}
  applyConfig(){
    super.applyConfig();this.updateUniforms();const d=this.config;
    const key=JSON.stringify([d.density,d.minSize,d.maxSize,d.seed,d.continuity,d.texture,d.maskTexture,d.atlasRows]);
    if(key===this.layoutKey)return;this.layoutKey=key;const generation=++this.generation;this.clearMesh();
    const patches=scatterMoss(this.region.document.polygonTree,canvas.grid.size,d);this.patchCount=patches.length;
    if(!patches.length)return;
    loadMossAtlas(d.texture,d.maskTexture,d.atlasRows).then(atlas=>{
      if(generation!==this.generation)return;
      const g=buildMossGeometry(patches,atlas.rows);
      const geometry=new PIXI.Geometry().addAttribute("aVertexPosition",g.positions,2)
        .addAttribute("aTextureCoord",g.uvs,2).addAttribute("aAxis",g.axes,2)
        .addAttribute("aLocal",g.locals,2).addAttribute("aOrigin",g.origins,2).addIndex(g.indices);
      this.material=new PIXI.MeshMaterial(atlas.texture,{program:PIXI.Program.from(MOSS_VERTEX,MOSS_FRAGMENT),
        uniforms:{uAtlas:atlas.texture,uMask:atlas.mask,uHeight:atlas.heightTexture,
          uTexel:[1/atlas.width,1/atlas.height],uCellSize:[0.25,1/atlas.rows],
          uPalette:new Float32Array(9),uColorize:0,uRelief:0,uLight:[0,0,1]}});
      this.mesh=this.container.addChild(new PIXI.Mesh(geometry,this.material));this.mesh.eventMode="none";this.updateUniforms();
    }).catch(error=>{if(generation===this.generation)reportError(error,"Loading moss atlas");});
  }
  updateUniforms(){
    if(!this.material)return;const d=this.config,angle=d.lightAngle*Math.PI/180,length=Math.hypot(1,1.2);
    Object.assign(this.material.uniforms,{uPalette:new Float32Array([d.color1,d.color2,d.color3].flatMap(hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255))),
      uColorize:d.colorMode==="palette"?d.colorizeStrength:0,uRelief:d.relief,
      uLight:[Math.cos(angle)/length,Math.sin(angle)/length,1.2/length]});
  }
  clearMesh(){this.mesh?.destroy({children:true});this.material?.destroy();this.mesh=this.material=null;this.patchCount=0;}
  destroy(){this.generation=(this.generation??0)+1;this.clearMesh();super.destroy();this.layoutKey=null;}
}
