import { BaseVisual } from "../core/base-visual.js";
import { drawFlowDebug } from "../core/flow-debug.js";
import { buildFlowGeometry,createFlowField,FLOW_QUALITY } from "../core/flow-geometry.js";
import { straightFlowFrame } from "../core/flow-coordinates.js";
import { LavaShader } from "./lava/lava-shader.js";
import { LavaSparks } from "./lava/sparks.js";
import { LavaCrusts } from "./lava/crusts.js";
const rgb=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255);
export class LavaVisual extends BaseVisual {
  static get animated(){return true;}
  get particlesAboveTokens(){return this.config.surfaceAboveTokens||this.config.particlesAboveTokens;}
  createDisplayObject(){
    this.geometry=null;this.qualityKey=this.flowKey=null;this.elapsed=this.travel=0;
    const root=new PIXI.Container();this.surface=root.addChild(new foundry.canvas.placeables.regions.RegionMesh(this.region,LavaShader));
    this.crusts=new LavaCrusts(root,this.region.document.polygonTree,canvas.grid.size);return root;
  }
  createParticleDisplayObject(){
    const root=new PIXI.Container();this.sparks=new LavaSparks(root,this.region.document.polygonTree,canvas.grid.size);
    this.debug=root.addChild(new PIXI.Graphics());return root;
  }
  flowPhase(){return ((this.travel/this.config.flowDistance)%4+4)%4;}
  applyConfig(){
    super.applyConfig();const d=this.config,u=this.surface.shader.uniforms;
    if(d.mappingQuality!==this.qualityKey){
      this.qualityKey=d.mappingQuality;const q=FLOW_QUALITY[d.mappingQuality];
      this.geometry=buildFlowGeometry(this.region.document.polygonTree,canvas.grid.size,q.resolution,q.samples);this.flowKey=null;
    }
    this.surface.tint=0xffffff;
    Object.assign(u,{uGridSize:canvas.grid.size,uFlowPhase:this.flowPhase(),uFlowDistance:d.flowDistance,uTime:this.elapsed,
      uChannelInfluence:this.geometry.rectangle&&d.inlet!=="custom"?0:d.channelInfluence,
      uTurbulence:d.turbulence,uLiquidScale:d.liquidScale,uLiquidContrast:d.liquidContrast,
      uBankWidth:d.bankWidth,uBankSlowdown:d.bankSlowdown,uEmission:d.emission,uHot:rgb(d.color),uHighlight:rgb(d.highlightColor)});
    const key=JSON.stringify([d.inlet,d.inletX,d.inletY]);
    if(key!==this.flowKey){
      this.flowKey=key;this.field=createFlowField(this.geometry,d.inlet,{x:d.inletX,y:d.inletY},{interiorSource:d.inlet==="custom"});this.frame=straightFlowFrame(this.field);
      this.flowTexture?.destroy(true);this.flowTexture=PIXI.Texture.fromBuffer(this.field.data,this.field.width,this.field.height);
      Object.assign(this.flowTexture.baseTexture,{scaleMode:PIXI.SCALE_MODES.LINEAR,alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,mipmap:PIXI.MIPMAP_MODES.OFF});
      const b=this.field.bounds;Object.assign(u,{uFlowMap:this.flowTexture,uFlowSize:[this.field.width,this.field.height],uBounds:[b.x,b.y,b.width,b.height],uDistanceRange:this.field.distanceRange,uStraightAxis:this.frame.axis});
    }
    this.crusts.configure(d,this.field,this.frame);this.sparks.configure(d);
    drawFlowDebug(this.debug,this.field,{enabled:d.debugFlow,reverse:d.reverseFlow,gridSize:canvas.grid.size});
  }
  animate(deltaMS){
    const seconds=Math.min(deltaMS,100)/1000;this.elapsed=(this.elapsed+seconds*this.config.boilSpeed)%(Math.PI*2);
    this.travel+=seconds*this.config.flowSpeed*(this.config.reverseFlow?-1:1);
    Object.assign(this.surface.shader.uniforms,{uTime:this.elapsed,uFlowPhase:this.flowPhase()});
    this.crusts.animate(seconds);this.sparks.animate(seconds);
  }
  destroy(){
    this.crusts?.destroy();this.crusts=null;this.sparks?.destroy();this.sparks=null;super.destroy();
    this.flowTexture?.destroy(true);this.flowTexture=null;this.geometry=this.field=null;this.flowKey=null;
  }
}
