import { BaseVisual } from "../core/base-visual.js";
import { reportError } from "../common.js";
import { loadRuneFont } from "./runes/fonts.js";
import { insetRunePaths,measureRunePath,layoutRunes } from "./runes/perimeter.js";
import { RUNE_VERTEX,RUNE_FRAGMENT } from "./runes/rune-shader.js";

export class RunesVisual extends BaseVisual {
  static get animated(){return true;}
  createDisplayObject() {
    this.generation=(this.generation??0)+1;this.layoutKey=this.lineKey=null;this.time=0;this.travel=0;
    const root=new PIXI.Container();this.runes=root.addChild(new PIXI.Container());
    this.lines=this.runes.addChild(new PIXI.Graphics());
    const mask=root.addChild(new PIXI.Graphics());
    mask.beginFill(0xffffff);this.region.document.polygonTree.drawShape(mask);mask.endFill();this.runes.mask=mask;
    return root;
  }
  applyConfig() {
    super.applyConfig();this.updateUniforms();this.updateLines();
    const d=this.config,key=JSON.stringify([d.font,d.inset,d.runeSize,d.spacing,d.includeHoles,d.corners]);
    if(key===this.layoutKey)return;
    this.layoutKey=key;const generation=++this.generation;this.clearMesh();this.fontPack=this.paths=null;
    loadRuneFont(d.font).then(font=>{
      if(generation!==this.generation)return;
      const grid=canvas.grid.size/100,size=d.runeSize*grid,tree=this.region.document.polygonTree;
      this.fontPack=font;
      this.paths=insetRunePaths(tree,d.inset*grid,{includeHoles:d.includeHoles,corners:d.corners,radius:size}).map(measureRunePath);
      this.renderRunes();
    }).catch(error=>{if(generation===this.generation)reportError(error,"Loading perimeter runes");});
  }
  renderRunes() {
    if(!this.fontPack)return;
    const d=this.config,grid=canvas.grid.size/100,font=this.fontPack;
    const layout=layoutRunes(this.region.document.polygonTree,this.paths,font,d.runeSize*grid,d.spacing*grid,d.corners==="sharp",2048,this.travel);
    this.runeCount=layout.count;
    if(this.mesh) {
      const g=this.mesh.geometry;
      g.getBuffer("aVertexPosition").update(layout.positions);g.getBuffer("aTextureCoord").update(layout.uvs);
      g.getBuffer("aProgress").update(layout.progress);g.getIndex().update(layout.indices);
      return;
    }
    if(!layout.count)return;
    const geometry=new PIXI.Geometry().addAttribute("aVertexPosition",layout.positions,2)
      .addAttribute("aTextureCoord",layout.uvs,2).addAttribute("aProgress",layout.progress,1).addIndex(layout.indices);
    const a=font.data.atlas;
    this.material=new PIXI.MeshMaterial(PIXI.Texture.WHITE,{program:PIXI.Program.from(RUNE_VERTEX,RUNE_FRAGMENT),
      uniforms:{uAtlas:font.texture,uAtlasSize:[a.width,a.height],uDistanceRange:a.distanceRange,
        uRuneColor:[1,1,1],uGlow:1,uGlowWidth:0.6,uTime:this.time,uMode:0}});
    this.mesh=this.runes.addChild(new PIXI.Mesh(geometry,this.material));
    this.mesh.eventMode="none";this.updateUniforms();
  }
  updateLines() {
    const d=this.config,key=JSON.stringify([d.linesEnabled,d.lineDistance,d.lineWidth,d.inset,d.runeSize,d.includeHoles,d.corners,d.glow,d.glowWidth]);
    if(key===this.lineKey)return;
    this.lineKey=key;this.lines.clear();if(!d.linesEnabled)return;
    const grid=canvas.grid.size/100,tree=this.region.document.polygonTree,width=d.lineWidth*grid;
    for(const sign of [-1,1]) {
      const inset=(d.inset+sign*d.lineDistance)*grid;if(inset<0)continue;
      const paths=insetRunePaths(tree,inset,{includeHoles:d.includeHoles,corners:d.corners,radius:d.runeSize*grid});
      const strokes=d.glow>0?[[width+grid*(2+6*d.glowWidth),0.08*d.glow],[width+grid*(1+2*d.glowWidth),0.15*d.glow],[width,1]]:[[width,1]];
      for(const [size,alpha]of strokes) {
        this.lines.lineStyle({width:size,color:0xffffff,alpha,join:d.corners==="round"?PIXI.LINE_JOIN.ROUND:PIXI.LINE_JOIN.MITER});
        for(const path of paths) {
          if(!path.length)continue;
          this.lines.moveTo(path[0].x,path[0].y);
          for(const p of path.slice(1))this.lines.lineTo(p.x,p.y);
          this.lines.closePath();
        }
      }
    }
  }
  updateUniforms() {
    if(this.lines)this.lines.tint=Number.parseInt(this.config.color.slice(1),16);
    if(!this.material)return;
    const d=this.config;
    Object.assign(this.material.uniforms,{uRuneColor:[1,3,5].map(i=>Number.parseInt(d.color.slice(i,i+2),16)/255),
      uGlow:d.glow,uGlowWidth:d.glowWidth,uTime:this.time,uMode:{steady:0,pulse:1,chase:2}[d.animation]});
  }
  animate(deltaMS) {
    this.time+=Math.min(deltaMS,100)/1000*this.config.animationSpeed;
    if(this.material)this.material.uniforms.uTime=this.time;
    if(this.config.scrollEnabled&&this.config.scrollSpeed!==0) {
      this.travel+=Math.min(deltaMS,100)/1000*this.config.scrollSpeed*canvas.grid.size/100;
      this.renderRunes();
    }
  }
  clearMesh() {
    // Mesh releases its geometry; the per-instance material is ours, the atlas is shared.
    this.mesh?.destroy({children:true});this.material?.destroy();this.mesh=this.material=null;this.runeCount=0;
  }
  destroy() {
    this.generation=(this.generation??0)+1;this.clearMesh();super.destroy();this.layoutKey=this.lineKey=null;this.fontPack=this.paths=this.lines=null;
  }
}
