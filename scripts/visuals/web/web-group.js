import { loadSpriteAtlas } from "../../core/sprite-atlas.js";
import { WEB_ATLAS,reportError } from "../../common.js";
import { scatterWebs,buildWebGeometry } from "./geometry.js";
import { WEB_VERTEX,WEB_FRAGMENT } from "./web-shader.js";
export class WebGroup {
  constructor(root,region,layer){Object.assign(this,{root,region,layer});this.generation=0;this.time=0;}
  configure(d,time) {
    this.data=d;this.time=time;this.root.alpha=this.layer?d.upperOpacity:d.lowerOpacity;this.updateUniforms();
    const key=JSON.stringify([d.density,d.minSize,d.maxSize,d.seed,d.texture,d.atlasRows,this.root.alpha>0]);
    if(key===this.key)return;this.key=key;const generation=++this.generation;this.clear();
    const patches=scatterWebs(this.region.document.polygonTree,canvas.grid.size,d,this.layer);this.patchCount=patches.length;
    if(!patches.length)return;
    loadSpriteAtlas(d.texture||WEB_ATLAS,d.atlasRows).then(frames=>{
      if(generation!==this.generation)return;
      const base=frames[0].baseTexture,g=buildWebGeometry(patches);
      const geometry=new PIXI.Geometry().addAttribute("aVertexPosition",g.positions,2)
        .addAttribute("aLocal",g.locals,2).addAttribute("aVariant",g.variants,1).addAttribute("aPhase",g.phases,1).addIndex(g.indices);
      this.material=new PIXI.MeshMaterial(frames[0],{program:PIXI.Program.from(WEB_VERTEX,WEB_FRAGMENT),
        uniforms:{uAtlas:frames[0],uTexel:[1/base.width,1/base.height],uCellSize:[0.25,1/d.atlasRows],
          uSilkColor:[1,1,1],uSway:0,uTime:this.time}});
      this.mesh=this.root.addChild(new PIXI.Mesh(geometry,this.material));this.mesh.eventMode="none";this.updateUniforms();
    }).catch(error=>{if(generation===this.generation)reportError(error,"Loading web atlas");});
  }
  updateUniforms(){
    if(!this.material)return;const d=this.data;
    Object.assign(this.material.uniforms,{uTime:this.time,uSway:d.swayEnabled?d.swayStrength:0,
      uSilkColor:[1,3,5].map(i=>Number.parseInt(d.color.slice(i,i+2),16)/255)});
  }
  animate(time){this.time=time;if(this.material)this.material.uniforms.uTime=time;}
  clear(){this.mesh?.destroy({children:true});this.material?.destroy();this.mesh=this.material=null;this.patchCount=0;}
  destroy(){this.generation++;this.clear();this.key=null;}
}
