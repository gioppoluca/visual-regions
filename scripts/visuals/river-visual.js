import { BaseVisual } from "../core/base-visual.js";
import { buildFlowGeometry,createFlowField,FLOW_QUALITY } from "../core/flow-geometry.js";
import { straightFlowFrame } from "../core/flow-coordinates.js";
import { drawFlowDebug } from "../core/flow-debug.js";
import { reportError,RIVER_BED_TEXTURE } from "../common.js";
import { loadRiverSurfaceTexture } from "./river/surface-texture.js";
import { RiverShader } from "./river/river-shader.js";
import { buildRiverObstacles } from "./river/obstacle-field.js";
import { RiverDriftGroup } from "./river/drift-group.js";
import { RIVER_DRIFT_GROUPS } from "./river/drift-groups.js";
const rgb=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255);

export class RiverVisual extends BaseVisual {
  static get animated(){return true;}
  get particlesAboveTokens(){return this.config.surfaceAboveTokens||this.config.particlesAboveTokens;}
  createDisplayObject() {
    this.geometry=null;this.qualityKey=null;this.flowKey=null;this.travel=0;
    this.surface=new foundry.canvas.placeables.regions.RegionMesh(this.region,RiverShader);
    return this.surface;
  }
  createParticleDisplayObject() {
    const root=new PIXI.Container();
    this.groups=Object.fromEntries(RIVER_DRIFT_GROUPS.map(g=>[g.id,new RiverDriftGroup(root,this.region.document.polygonTree,canvas.grid.size,g)]));
    this.debug=root.addChild(new PIXI.Graphics());return root;
  }
  applyConfig() {
    super.applyConfig();const d=this.config,u=this.surface.shader.uniforms;
    if(d.mappingQuality!==this.qualityKey) {
      this.qualityKey=d.mappingQuality;const q=FLOW_QUALITY[d.mappingQuality];
      this.geometry=buildFlowGeometry(this.region.document.polygonTree,canvas.grid.size,q.resolution,q.samples);this.flowKey=null;
      this.obstacleTexture?.destroy(true);this.obstacleTexture=null;
      const obstacles=buildRiverObstacles(this.geometry);
      if(obstacles){
        this.obstacleTexture=PIXI.Texture.fromBuffer(obstacles.data,obstacles.width,obstacles.height);
        Object.assign(this.obstacleTexture.baseTexture,{alphaMode:PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA,scaleMode:PIXI.SCALE_MODES.LINEAR,mipmap:PIXI.MIPMAP_MODES.OFF});
      }
      Object.assign(u,{uObstacleMap:this.obstacleTexture??PIXI.Texture.WHITE,uHasObstacles:Boolean(obstacles),uObstacleRange:obstacles?.range??canvas.grid.size*2});
    }
    this.surface.tint=0xffffff;
    Object.assign(u,{uGridSize:canvas.grid.size,uFlowSign:d.reverseFlow?-1:1,uFlowPhase:this.flowPhase(),uFlowDistance:d.flowDistance,uBankSlowdown:d.bankSlowdown,uChannelInfluence:this.geometry.rectangle&&d.inlet!=="custom"?0:d.channelInfluence,
      uWaterColor:rgb(d.color),uFoamColor:rgb(d.foamColor),uRippleScale:d.rippleScale,uRippleStrength:d.rippleStrength,
      uCurrentStrength:d.currentStrength,uClarity:d.clarity,uDistortion:d.distortion,uBankWidth:d.bankWidth,
      uBedTextureScale:d.bedTextureScale,uFoamAmount:d.foamEnabled?d.foamAmount:0,
      uObstacleWidth:d.obstacleWidth,uObstacleStrength:d.obstacleRipplesEnabled?d.obstacleStrength:0});
    const key=JSON.stringify([d.inlet,d.inletX,d.inletY]);
    if(key!==this.flowKey) {
      this.flowKey=key;this.field=createFlowField(this.geometry,d.inlet,{x:d.inletX,y:d.inletY},{interiorSource:d.inlet==="custom"});
      this.frame=straightFlowFrame(this.field);
      this.flowTexture?.destroy(true);this.flowTexture=PIXI.Texture.fromBuffer(this.field.data,this.field.width,this.field.height);
      this.flowTexture.baseTexture.scaleMode=PIXI.SCALE_MODES.LINEAR;
      this.flowTexture.baseTexture.alphaMode=PIXI.ALPHA_MODES.NO_PREMULTIPLIED_ALPHA;this.flowTexture.baseTexture.mipmap=PIXI.MIPMAP_MODES.OFF;
      const b=this.field.bounds;
      Object.assign(u,{uFlowMap:this.flowTexture,uFlowSize:[this.field.width,this.field.height],uBounds:[b.x,b.y,b.width,b.height],uDistanceRange:this.field.distanceRange,
        uStraightAxis:this.frame.axis});
    }
    this.updateSurfaceTexture();this.updateBedTexture();for(const group of Object.values(this.groups))group.configure(d,this.field,this.frame);
    drawFlowDebug(this.debug,this.field,{enabled:d.debugFlow,reverse:d.reverseFlow,gridSize:canvas.grid.size});
  }
  // Jumps are rational hundredths, so all normal-map layers repeat after 100 cycles.
  flowPhase(){return ((this.travel/this.config.flowDistance)%100+100)%100;}
  updateSurfaceTexture() {
    if(this.surfaceRequested)return;this.surfaceRequested=true;
    const generation=this.surfaceGeneration=(this.surfaceGeneration??0)+1,u=this.surface.shader.uniforms;
    loadRiverSurfaceTexture().then(texture=>{
      if(generation!==this.surfaceGeneration)return;
      u.uNormalMap=texture;u.uSurfaceReady=true;
    }).catch(error=>{
      if(generation!==this.surfaceGeneration)return;
      this.surfaceRequested=false;reportError(error,"Loading river surface normal map");
    });
  }
  updateBedTexture() {
    const key=this.config.bedTextureEnabled?this.config.bedTexture||RIVER_BED_TEXTURE:"";
    if(key===this.bedKey)return;this.bedKey=key;
    const generation=this.bedGeneration=(this.bedGeneration??0)+1,u=this.surface.shader.uniforms;
    u.uUseBedTexture=false;u.uBedTexture=PIXI.Texture.WHITE;if(!key)return;
    PIXI.Assets.load(key).then(texture=>{
      if(generation!==this.bedGeneration||key!==this.bedKey)return;
      u.uBedTexture=texture;u.uUseBedTexture=true;
    }).catch(error=>reportError(error,"Loading riverbed texture"));
  }
  animate(deltaMS) {
    const seconds=Math.min(deltaMS,100)/1000;
    this.travel+=seconds*this.config.flowSpeed*(this.config.reverseFlow?-1:1);
    this.surface.shader.uniforms.uFlowPhase=this.flowPhase();for(const group of Object.values(this.groups))group.animate(seconds);
  }
  destroy() {
    this.bedGeneration=(this.bedGeneration??0)+1;this.bedKey=null;
    this.surfaceGeneration=(this.surfaceGeneration??0)+1;this.surfaceRequested=false;
    for(const group of Object.values(this.groups??{}))group.destroy();this.groups=null;super.destroy();
    this.flowTexture?.destroy(true);this.flowTexture=null;
    this.obstacleTexture?.destroy(true);this.obstacleTexture=null;
    this.geometry=this.field=null;this.flowKey=null;
  }
}
