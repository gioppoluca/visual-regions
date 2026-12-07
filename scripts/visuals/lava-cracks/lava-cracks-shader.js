/** Static warped Voronoi fractures; only the recessed molten material animates. */
export class LavaCracksShader extends foundry.canvas.rendering.shaders.RegionShader {
  static get defaultUniforms(){
    return {...super.defaultUniforms,uGridSize:100,uCellSize:1.3,uCrackWidth:0.09,uIrregularity:0.7,
      uSeed:1,uDepth:0.65,uLight:[-0.707,-0.707],uColdColor:[0.55,0.11,0.03],
      uHotColor:[1,0.82,0.29],uTime:0,uTurbulence:0.7,uGlow:0.8};
  }
  static _createVertexShader(){
    return `#version 300 es
precision highp float;
in vec2 aVertexPosition;
uniform mat3 translationMatrix,projectionMatrix;
out vec2 vPosition;
void main(){
  vPosition=aVertexPosition;
  gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0);
}`;
  }
  static _createMaterialFragment(){return `void main(){
  vec2 p=vPosition/uGridSize;vec3 crack=fracture(p);float distance=crack.x;
  float halfWidth=uCrackWidth*0.5*mix(0.65,1.3,noise(p*2.3+vec2(8,19)))
    *mix(0.82,1.18,noise(p*23.7));
  distance=max(0.0,distance+(noise(p*31.7+vec2(3,9))-0.5)*uCrackWidth*uIrregularity*0.12);
  float aa=max(fwidth(distance)*0.65,0.0001);
  float rimWidth=min(halfWidth*0.3,0.025);
  if(distance>halfWidth+rimWidth+aa){fragColor=vec4(0);return;}
  float opening=1.0-smoothstep(halfWidth-aa,halfWidth+aa,distance);
  float rim=(1.0-smoothstep(halfWidth,halfWidth+rimWidth+aa,distance))*(1.0-opening)*0.45;
  float alpha=opening+rim;
  float innerWidth=halfWidth*(1.0-uDepth*0.7);
  float wallHeight=smoothstep(innerWidth,halfWidth+0.0001,distance);
  float side=dot(crack.yz,uLight);
  vec3 lava=molten(p);
  vec3 wall=mix(vec3(0.055,0.018,0.012),vec3(0.25,0.20,0.16),wallHeight)*(0.65+0.45*side);
  wall*=0.65+0.65*fbm(p*27.0);
  wall+=lava*uGlow*0.45*pow(1.0-wallHeight,2.0);
  float floorMask=1.0-smoothstep(innerWidth-aa,innerWidth+aa,distance);
  vec3 interior=mix(wall,lava,floorMask);
  vec3 lip=vec3(0.16,0.145,0.12)*(0.65+0.45*side);
  vec3 premult=interior*opening+lip*rim;
  fragColor=vec4(clamp(premult,0.0,1.0)*tintAlpha.rgb,alpha*tintAlpha.a);
}`;}
  static _createFragmentShader(){
    return `#version 300 es
precision highp float;
precision highp int;
in vec2 vPosition;
uniform vec4 tintAlpha;
uniform float uGridSize,uCellSize,uCrackWidth,uIrregularity,uDepth,uTime,uTurbulence,uGlow;
uniform uint uSeed;
uniform vec2 uLight;
uniform vec3 uColdColor,uHotColor;
out vec4 fragColor;
uint scramble(uint n){n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;return n^(n>>16);}
float hash(ivec2 p){return float(scramble(uint(p.x)*0x9e3779b9u^uint(p.y)*0x85ebca6bu^uSeed))/4294967295.0;}
vec2 site(ivec2 p){return vec2(0.18)+0.64*vec2(hash(p),hash(p+ivec2(183,79)));}
float noise(vec2 p){
  ivec2 i=ivec2(floor(p));vec2 f=fract(p),w=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+ivec2(1,0)),w.x),mix(hash(i+ivec2(0,1)),hash(i+ivec2(1)),w.x),w.y);
}
float fbm(vec2 p){return noise(p)*0.57+noise(p*2.03+vec2(13.7,7.1))*0.29+noise(p*4.11-vec2(4.3,9.2))*0.14;}
vec3 fracture(vec2 p){
  vec2 q=p/uCellSize;
  q+=uIrregularity*(vec2(fbm(q*0.81),fbm(q*0.81+vec2(31.7,18.3)))-0.5)*0.9;
  q+=uIrregularity*(vec2(noise(q*4.3+vec2(5,11)),noise(q*4.3-vec2(8,3)))-0.5)*0.1;
  ivec2 cell=ivec2(floor(q)),nearest=cell;vec2 relative=fract(q),closest=vec2(0);float best=1e10;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 offset=ivec2(x,y);vec2 r=vec2(offset)+site(cell+offset)-relative;float d=dot(r,r);
    if(d<best){best=d;closest=r;nearest=cell+offset;}
  }
  float edge=1e10;vec2 normal=vec2(1,0);
  // Distances to bisectors, rather than F2-F1, keep widths consistent near junctions.
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
    ivec2 neighbor=nearest+ivec2(x,y);if(all(equal(neighbor,nearest)))continue;
    vec2 r=vec2(neighbor-cell)+site(neighbor)-relative,delta=r-closest;
    vec2 n=normalize(delta);float d=dot((closest+r)*0.5,n);
    if(d<edge){edge=d;normal=n;}
  }
  return vec3(max(edge,0.0)*uCellSize,normal);
}
vec3 molten(vec2 p){
  vec2 orbit=vec2(cos(uTime),sin(uTime));
  vec2 drift=vec2(sin(uTime*0.73+1.1),cos(uTime*0.73))*0.4;
  vec2 q=p*3.2+orbit*0.55;
  q+=(vec2(fbm(q*0.7+drift),fbm(q*0.7+vec2(17,9)-drift))-0.5)*uTurbulence*2.2;
  float heat=smoothstep(0.2,0.83,fbm(q));
  return mix(uColdColor,uHotColor,heat)*(0.96+0.04*sin(uTime*0.73+p.x*0.7+p.y*0.5));
}
${this._createMaterialFragment()}`;
  }
}
