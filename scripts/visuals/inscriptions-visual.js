import { BaseVisual } from "../core/base-visual.js";
import { reportError } from "../common.js";
import { loadRuneFont,loadRuneFallback } from "./runes/fonts.js";
import { runeMaterialUniforms } from "./runes/material.js";
import { RUNE_VERTEX,RUNE_FRAGMENT } from "./runes/rune-shader.js";
import { scatterInscriptions,textInscriptions } from "./inscriptions/layout.js";

export class InscriptionsVisual extends BaseVisual {
  createDisplayObject(){
    this.generation=(this.generation??0)+1;this.layoutKey=null;
    const root=new PIXI.Container();this.glyphRoot=root.addChild(new PIXI.Container());
    const mask=root.addChild(new PIXI.Graphics());mask.beginFill(0xffffff);this.region.document.polygonTree.drawShape(mask);mask.endFill();
    this.glyphRoot.mask=mask;return root;
  }
  applyConfig(){
    super.applyConfig();this.updateUniforms();const d=this.config;
    const key=JSON.stringify([d.font,d.mode,d.text,d.runeSize,d.spacing,d.lineSpacing,d.padding,d.rotation,d.density,d.seed,d.randomRotation]);
    if(key===this.layoutKey)return;
    this.layoutKey=key;const generation=++this.generation;this.clearMesh();this.fontPack=null;
    Promise.all([loadRuneFont(d.font),d.mode==="text"?loadRuneFallback():null]).then(([font,fallback])=>{
      if(generation!==this.generation)return;
      this.fontPack=fallback?{...font,fallback}:font;
      const layout=d.mode==="text"?textInscriptions(this.region.document.polygonTree,this.fontPack,d,canvas.grid.size)
        :scatterInscriptions(this.region.document.polygonTree,this.fontPack,d,canvas.grid.size);
      const warning=layout.unsupported.length?game.i18n.format("VISUAL_REGIONS.Runes.UnsupportedText",{characters:layout.unsupported.join(" ")})
        :layout.unfitted?game.i18n.localize("VISUAL_REGIONS.Inscriptions.DoesNotFit"):null;
      if(warning&&game.user?.isGM)ui.notifications.warn(warning);
      this.runeCount=layout.count;if(!layout.count)return;
      const geometry=new PIXI.Geometry().addAttribute("aVertexPosition",layout.positions,2).addAttribute("aTextureCoord",layout.uvs,2)
        .addAttribute("aProgress",new Float32Array(layout.count*4),1).addAttribute("aFallback",layout.fallbacks,1).addIndex(layout.indices);
      this.material=new PIXI.MeshMaterial(PIXI.Texture.WHITE,{program:PIXI.Program.from(RUNE_VERTEX,RUNE_FRAGMENT),
        uniforms:runeMaterialUniforms(this.fontPack,this.config,canvas.grid.size/100)});
      this.mesh=this.glyphRoot.addChild(new PIXI.Mesh(geometry,this.material));this.mesh.eventMode="none";
    }).catch(error=>{if(generation===this.generation)reportError(error,"Loading runic inscriptions");});
  }
  updateUniforms(){if(this.material&&this.fontPack)Object.assign(this.material.uniforms,runeMaterialUniforms(this.fontPack,this.config,canvas.grid.size/100));}
  clearMesh(){this.mesh?.destroy({children:true});this.material?.destroy();this.mesh=this.material=null;this.runeCount=0;}
  destroy(){this.generation=(this.generation??0)+1;this.clearMesh();super.destroy();this.glyphRoot=this.fontPack=null;this.layoutKey=null;}
}
