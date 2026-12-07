import { CRUST_ROWS } from "./crust-shapes.js";
import { CrustTransport } from "./transport.js";
import { loadSpriteAtlas } from "../../core/sprite-atlas.js";
import { reportError,LAVA_CRUST_ATLAS } from "../../common.js";
const VERTEX=`precision highp float;
attribute vec2 aVertexPosition,aTextureCoord,aAxis,aOrigin;
uniform mat3 translationMatrix,projectionMatrix;
varying vec2 vUv,vAxis,vOrigin;
void main(){vUv=aTextureCoord;vAxis=aAxis;vOrigin=aOrigin;gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1)).xy,0,1);}`;
const FRAGMENT=`precision highp float;
uniform sampler2D uAtlas;
uniform vec2 uTexel,uCellSize;
uniform vec3 uRock,uLight;
uniform float uBump,uBevel;
uniform vec4 uColor;
varying vec2 vUv,vAxis,vOrigin;
vec4 sampleAt(vec2 uv){vec4 d=texture2D(uAtlas,clamp(uv,vOrigin+uTexel*.5,vOrigin+uCellSize-uTexel*.5));return vec4(d.rgb/max(d.a,.001),d.a);}
void main(){
 vec4 d=sampleAt(vUv),l=sampleAt(vUv-vec2(uTexel.x,0)),r=sampleAt(vUv+vec2(uTexel.x,0)),t=sampleAt(vUv-vec2(0,uTexel.y)),b=sampleAt(vUv+vec2(0,uTexel.y));
 vec2 slope=vec2(l.r-r.r,t.r-b.r)*uBump*5.0+vec2(l.a-r.a,t.a-b.a)*uBevel*3.0;
 slope=mat2(vAxis.x,vAxis.y,-vAxis.y,vAxis.x)*slope;
 vec3 n=normalize(vec3(slope,1));float light=.4+.75*max(dot(n,uLight),0.0);
 vec3 color=uRock*(.45+d.r*1.1)*light;
 float alpha=d.a*uColor.a;gl_FragColor=vec4(clamp(color,0.0,1.0)*alpha,alpha);
}`;
/** One batch of textured sprite quads; CPU hulls include all visible atlas pixels. */
export class LavaCrusts {
  constructor(parent,tree,gridSize){this.root=parent.addChild(new PIXI.Container());this.transport=new CrustTransport(tree,gridSize);this.generation=0;}
  configure(data,field,frame){
    this.data=data;this.transport.configure(data,field,frame);
    const key=data.platesEnabled?LAVA_CRUST_ATLAS:"";
    if(key!==this.key){
      this.key=key;const generation=++this.generation;this.clearMesh();
      if(key)loadSpriteAtlas(LAVA_CRUST_ATLAS,CRUST_ROWS).then(frames=>{
        if(generation!==this.generation)return;
        this.frames=frames;const texture=frames[0],base=texture.baseTexture;
        this.positions=new Float32Array(180*8);this.uvs=new Float32Array(180*8);this.axes=new Float32Array(180*8);this.origins=new Float32Array(180*8);
        const indices=new Uint16Array(180*6);for(let i=0;i<180;i++)indices.set([0,1,2,0,2,3].map(n=>n+i*4),i*6);
        this.geometry=new PIXI.Geometry().addAttribute("aVertexPosition",this.positions,2).addAttribute("aTextureCoord",this.uvs,2).addAttribute("aAxis",this.axes,2).addAttribute("aOrigin",this.origins,2).addIndex(indices);
        this.material=new PIXI.MeshMaterial(texture,{program:PIXI.Program.from(VERTEX,FRAGMENT),uniforms:{uAtlas:texture,uTexel:[1/base.width,1/base.height],uCellSize:[.25,1/CRUST_ROWS],uRock:[.2,.2,.2],uBump:.65,uBevel:.7,uLight:[0,0,1]}});
        // Sample the complete base atlas rather than the first frame's transformed UVs.
        this.material.uniforms.uAtlas=new PIXI.Texture(base);
        this.mesh=this.root.addChild(new PIXI.Mesh(this.geometry,this.material));this.update();
      }).catch(error=>{if(generation===this.generation)reportError(error,"Loading lava crust atlas");});
    }
    this.update();
  }
  update(){
    if(!this.mesh)return;const d=this.data,a=d.lightAngle*Math.PI/180,n=Math.hypot(1,.85);
    Object.assign(this.material.uniforms,{uRock:[1,3,5].map(i=>parseInt(d.crustColor.slice(i,i+2),16)/255),uBump:d.bumpStrength,uBevel:d.bevelStrength,uLight:[Math.cos(a)/n,Math.sin(a)/n,.85/n]});
    this.positions.fill(0);
    for(const [i,p]of this.transport.plates.entries()){
      const c=Math.cos(p.angle),s=Math.sin(p.angle),size=p.radius*2,frame=this.frames[p.variant%this.frames.length],base=frame.baseTexture;
      const x=frame.frame.x/base.width,y=frame.frame.y/base.height,w=frame.frame.width/base.width,h=frame.frame.height/base.height;
      for(const [j,[qx,qy]]of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].entries()){
        const offset=i*8+j*2;this.positions.set([p.x+(qx*c-qy*s)*size,p.y+(qx*s+qy*c)*size],offset);
        this.uvs.set([x+(qx+.5)*w,y+(qy+.5)*h],offset);this.axes.set([c,s],offset);this.origins.set([x,y],offset);
      }
    }
    for(const name of ["aVertexPosition","aTextureCoord","aAxis","aOrigin"])this.geometry.getBuffer(name).update();
    this.mesh.size=this.transport.plates.length*6;
    this.mesh.visible=d.platesEnabled&&this.transport.plates.length>0;
  }
  animate(seconds){this.transport.animate(seconds);this.update();}
  clearMesh(){this.mesh?.destroy();this.material?.uniforms.uAtlas?.destroy(false);this.material?.destroy();this.mesh=this.material=this.geometry=null;}
  destroy(){++this.generation;this.clearMesh();this.transport.plates=[];this.root.destroy({children:true});}
}
