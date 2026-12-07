import { BaseVisual } from "../core/base-visual.js";
import { reportError } from "../common.js";
import { loadBlackTentacleAtlases } from "./black-tentacles/atlas.js";
import { scatterBlackTentacles,blackTentacleGeometry } from "./black-tentacles/geometry.js";
import { BLACK_TENTACLE_VERTEX,BLACK_TENTACLE_FRAGMENT,SUMMON_SMOKE_VERTEX,SUMMON_SMOKE_FRAGMENT } from "./black-tentacles/shaders.js";
const rgb=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255);
function geometry(data){
  return new PIXI.Geometry().addAttribute("aVertexPosition",data.positions,2).addAttribute("aCenter",data.centers,2)
    .addAttribute("aLocal",data.locals,2).addAttribute("aPhase",data.phases,1).addAttribute("aRate",data.rates,1)
    .addAttribute("aVariant",data.variants,1).addAttribute("aSize",data.sizes,1).addAttribute("aMirror",data.mirrors,1).addIndex(data.indices);
}
export class BlackTentaclesVisual extends BaseVisual {
  createDisplayObject(){
    this.generation=(this.generation??0)+1;this.layoutKey=null;this.time=0;this.meshes=[];this.materials=[];
    const root=new PIXI.Container();this.effect=root.addChild(new PIXI.Container());
    return root;
  }
  applyConfig(){
    super.applyConfig();this.updateUniforms();this.updateTicker();const d=this.config,key=JSON.stringify([d.density,d.minSize,d.maxSize,d.seed,d.edgeInset]);
    if(key===this.layoutKey)return;
    this.layoutKey=key;const generation=++this.generation;this.clearMeshes();
    const points=scatterBlackTentacles(this.region.document.polygonTree,canvas.grid.size,d);this.tentacleCount=points.length;
    if(!points.length){
      if(d.density>0&&this.region.document.polygonTree.area>0&&game.user?.isGM)ui.notifications.warn(game.i18n.localize("VISUAL_REGIONS.BlackTentacles.DoesNotFit"));
      return;
    }
    loadBlackTentacleAtlases().then(atlases=>{
      if(generation!==this.generation)return;
      const body=geometry(blackTentacleGeometry(points));
      const add=(g,vertex,fragment,uniforms)=>{
        const material=new PIXI.MeshMaterial(PIXI.Texture.WHITE,{program:PIXI.Program.from(vertex,fragment),uniforms});
        const mesh=this.effect.addChild(new PIXI.Mesh(g,material));mesh.eventMode="none";this.materials.push(material);this.meshes.push(mesh);return mesh;
      };
      const bodyUniforms={uAtlas0:atlases[0],uAtlas1:atlases[1],uAtlas2:atlases[2],uAtlas3:atlases[3],
        uAtlas4:atlases[4],uAtlas5:atlases[5],uAtlas6:atlases[6],uAtlas7:atlases[7],uTime:this.time,
        uTentacleColor:rgb(this.config.color),uMirrorEnabled:1};
      const smokeUniforms={uTime:this.time,uSmokeColor:rgb(this.config.smokeColor),uSmokeScale:1,uSmokeOpacity:1};
      this.smokeBack=add(body,SUMMON_SMOKE_VERTEX,SUMMON_SMOKE_FRAGMENT,smokeUniforms);
      this.mesh=add(body,BLACK_TENTACLE_VERTEX,BLACK_TENTACLE_FRAGMENT,bodyUniforms);
      this.updateUniforms();
    }).catch(error=>{if(generation===this.generation)reportError(error,"Loading summoned tentacles atlas");});
  }
  updateUniforms(){
    const d=this.config;
    for(const material of this.materials)Object.assign(material.uniforms,{uTime:this.time,uTentacleColor:rgb(d.color),uSmokeColor:rgb(d.smokeColor),
      uMirrorEnabled:d.randomMirror?1:0,
      uSmokeScale:d.smokeSize/100,uSmokeOpacity:d.smokeOpacity});
    if(this.smokeBack)this.smokeBack.visible=d.smokeEnabled&&d.smokeOpacity>0;
  }
  updateTicker(){
    const d=this.config,moving=d.density>0&&d.opacity>0&&d.speed>0;
    if(moving&&!this._ticker){this._ticker=()=>this.animate(canvas.app.ticker.deltaMS);canvas.app.ticker.add(this._ticker);}
    else if(!moving&&this._ticker){canvas.app.ticker.remove(this._ticker);this._ticker=null;}
  }
  animate(deltaMS){
    // Quarter-step individual playback rates repeat without a jump at this period.
    this.time=(this.time+Math.min(deltaMS,100)/1000*this.config.speed*Math.PI*2)%(Math.PI*16);
    for(const material of this.materials)material.uniforms.uTime=this.time;
  }
  clearMeshes(){
    for(const mesh of this.meshes)mesh.destroy({children:true});for(const material of this.materials)material.destroy();
    this.meshes=[];this.materials=[];this.mesh=this.smokeBack=null;this.tentacleCount=0;
  }
  destroy(){this.generation=(this.generation??0)+1;this.clearMeshes();super.destroy();this.effect=null;this.layoutKey=null;}
}
