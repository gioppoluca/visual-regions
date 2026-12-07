import { SmokeVeilShader } from "./smoke-shaders.js";
import { SmokeBanks } from "./banks.js";
const rgb=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255);
export class SmokeLayer {
  constructor(region,layer,field,texture){
    Object.assign(this,{region,layer,field,texture});
    this.root=new PIXI.Container();this.content=this.root.addChild(new PIXI.Container());
    this.veil=this.content.addChild(new foundry.canvas.placeables.regions.RegionMesh(region,SmokeVeilShader));
    const bankRoot=this.content.addChild(new PIXI.Container()),mask=this.content.addChild(new PIXI.Graphics());
    mask.beginFill(0xffffff);region.document.polygonTree.drawShape(mask);mask.endFill();bankRoot.mask=mask;
    this.banks=new SmokeBanks(bankRoot,region.document.polygonTree,layer);
  }
  configure(d,time,travel){
    this.data=d;this.scale=(d.minSize+d.maxSize)/200;
    this.content.alpha=this.layer?d.upperOpacity:d.lowerOpacity;
    this.content.visible=d.density>0&&this.content.alpha>0;
    this.veil.visible=d.veilEnabled;const b=this.field.bounds;
    this.uniforms={uBoundary:this.texture,uBounds:[b.x,b.y,b.width,b.height],uDistanceRange:this.field.range,
      uGridSize:canvas.grid.size,uEdgeFade:d.edgeFade,uTime:time,uTurbulence:d.turbulence,uScale:this.scale,
      uDrift:this.drift(travel),uShadowColor:rgb(d.shadowColor),uLightColor:rgb(d.lightColor),
      uDensity:d.density,uLayer:this.layer+(d.seed%251)*2};
    Object.assign(this.veil.shader.uniforms,this.uniforms);this.banks.configure(d,this.uniforms);
  }
  drift(travel){return [travel.x,travel.y].map(v=>((v/this.scale)%256+256)%256);}
  animate(seconds,time,travel){
    this.uniforms.uTime=time;this.uniforms.uDrift=this.drift(travel);
    Object.assign(this.veil.shader.uniforms,this.uniforms);this.banks.updateUniforms();this.banks.animate(seconds);
  }
  destroy(){this.banks.destroy();}
}
