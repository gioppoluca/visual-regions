import { BaseVisual } from "../core/base-visual.js";
import { isDeveloperMode } from "../settings.js";
import { reportError } from "../common.js";
import { buildFlowGeometry,createFlowField } from "./lava/flow-geometry.js";
import { LavaShader } from "./lava/lava-shader.js";
import { LavaSparks } from "./lava/sparks.js";
import { createMaterialCoordinates } from "./lava/material-coordinates.js";
const rgb=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255);

export class LavaVisual extends BaseVisual {
  static get animated(){return true;}
  get particlesAboveTokens(){return this.config.surfaceAboveTokens||this.config.particlesAboveTokens;}
  createDisplayObject() {
    this.geometry=buildFlowGeometry(this.region.document.polygonTree,canvas.grid.size);
    this.elapsed=0;this.travel=0;this.flowKey=null;
    this.surface=new foundry.canvas.placeables.regions.RegionMesh(this.region,LavaShader);
    return this.surface;
  }
  createParticleDisplayObject() {
    const root=new PIXI.Container();
    this.sparks=new LavaSparks(root,this.region.document.polygonTree,canvas.grid.size);
    this.debug=root.addChild(new PIXI.Graphics());
    return root;
  }
  applyConfig() {
    super.applyConfig();
    const d=this.config,u=this.surface.shader.uniforms;
    this.surface.tint=0xffffff;
    Object.assign(u,{uGridSize:canvas.grid.size,uTravel:this.travel,
      uScale:d.crustScale,uCrust:d.crustCoverage,uTurbulence:d.turbulence,uBoilSpeed:d.boilSpeed,
      uGapVariation:d.gapVariation,uLiquidScale:d.liquidScale,uLiquidContrast:d.liquidContrast,
      uBankWidth:d.bankWidth,uBankSlowdown:d.bankSlowdown,uEmission:d.emission,
      uHot:rgb(d.color),uHighlight:rgb(d.highlightColor),uRock:rgb(d.crustColor),uTextureScale:d.textureScale});
    const key=JSON.stringify([d.inlet,d.inletX,d.inletY]);
    if(key!==this.flowKey) {
      this.flowKey=key;
      this.field=createFlowField(this.geometry,d.inlet,{x:d.inletX,y:d.inletY});
      const coordinates=createMaterialCoordinates(this.field);
      for(const [key,data] of [["flowTexture",this.field.data],["materialTexture",coordinates.data]]) {
        this[key]?.destroy(true);
        this[key]=PIXI.Texture.fromBuffer(data,this.field.width,this.field.height);
        this[key].baseTexture.scaleMode=key==="materialTexture"?PIXI.SCALE_MODES.NEAREST:PIXI.SCALE_MODES.LINEAR;
        this[key].baseTexture.alphaMode=PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA;
        this[key].baseTexture.mipmap=PIXI.MIPMAP_MODES.OFF;
      }
      u.uFlowMap=this.flowTexture;
      u.uMaterialMap=this.materialTexture;u.uMaterialBounds=coordinates.bounds;
      u.uMaterialSize=[this.field.width,this.field.height];
      const b=this.field.bounds;u.uBounds=[b.x,b.y,b.width,b.height];u.uDistanceRange=this.field.distanceRange;
    }
    this.updateRockTexture();this.sparks.configure(d);this.drawDebug();
  }
  updateRockTexture() {
    const key=this.config.rockTextureEnabled?this.config.rockTexture:"";
    if(key===this.rockKey)return;
    this.rockKey=key;
    const generation=this.rockGeneration=(this.rockGeneration??0)+1;
    const u=this.surface.shader.uniforms;u.uUseRockTexture=false;u.uRockTexture=PIXI.Texture.WHITE;
    if(!key)return;
    PIXI.Assets.load(key).then(texture=>{
      if(generation!==this.rockGeneration||key!==this.rockKey)return;
      u.uRockTexture=texture;u.uUseRockTexture=true;
    }).catch(error=>reportError(error,"Loading lava crust texture"));
  }
  drawDebug() {
    const g=this.debug;g.clear();
    if(!this.config.debugFlow||!isDeveloperMode()||!game.user?.isGM)return;
    const {nodes,roots}=this.field;
    g.lineStyle(2,0x00e5ff,0.95);
    nodes.forEach((n,i)=>{if(!n.removed)for(const next of n.edges)if(next>i){g.moveTo(n.x,n.y);g.lineTo(nodes[next].x,nodes[next].y);}});
    const spacing=Math.max(1,Math.round(canvas.grid.size*0.55/this.field.cell));
    const {width,height,mask,vx,vy,point}=this.field,sign=this.config.reverseFlow?-1:1;
    g.lineStyle(2,0xfff064,0.95);
    for(let y=spacing;y<height;y+=spacing)for(let x=spacing;x<width;x+=spacing){
      const i=y*width+x;if(!mask[i]||Math.hypot(vx[i],vy[i])<0.1)continue;
      const p=point(i),dx=vx[i]*sign,dy=vy[i]*sign,length=canvas.grid.size*0.2;
      const ex=p.x+dx*length,ey=p.y+dy*length;
      g.moveTo(p.x,p.y);g.lineTo(ex,ey);
      g.moveTo(ex-dx*5-dy*3,ey-dy*5+dx*3);g.lineTo(ex,ey);g.lineTo(ex-dx*5+dy*3,ey-dy*5-dx*3);
    }
    g.lineStyle(0);for(const i of roots){g.beginFill(0x46ff79);g.drawCircle(nodes[i].x,nodes[i].y,5);g.endFill();}
  }
  animate(deltaMS) {
    const seconds=Math.min(deltaMS,100)/1000;
    this.elapsed+=seconds;this.surface.shader.uniforms.uTime=this.elapsed;
    this.travel+=seconds*this.config.flowSpeed*(this.config.reverseFlow?-1:1);
    this.surface.shader.uniforms.uTravel=this.travel;
    this.sparks.animate(seconds);
  }
  destroy() {
    this.rockGeneration=(this.rockGeneration??0)+1;this.rockKey=null;
    this.sparks?.destroy();this.sparks=null;
    super.destroy();
    this.flowTexture?.destroy(true);this.flowTexture=null;this.geometry=this.field=null;this.flowKey=null;
    this.materialTexture?.destroy(true);this.materialTexture=null;
  }
}
