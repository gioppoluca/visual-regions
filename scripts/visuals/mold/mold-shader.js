/** Native Region material with premultiplied output and mandatory soft boundaries. */
export class MoldShader extends foundry.canvas.rendering.shaders.RegionShader {
  static get defaultUniforms(){return {...super.defaultUniforms,uBoundary:PIXI.Texture.WHITE,uBounds:[0,0,1,1],
    uGridSize:100,uDistanceRange:600,uFeather:0.65,uCoverage:0.72,uRelief:0.5,uSeed:1,uAtlas:PIXI.Texture.WHITE,uSize:1.25,uDetail:0.75,uCenter:[0.38,0.4,0.27],uMargin:[0.66,0.7,0.51],uFilament:[0.88,0.85,0.74]};}
  static _createVertexShader(){return `#version 300 es
precision highp float;
in vec2 aVertexPosition;
uniform mat3 translationMatrix,projectionMatrix;
out vec2 vPosition;
void main(){vPosition=aVertexPosition;gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1)).xy,0,1);}`;}
  static _createFragmentShader(){return `#version 300 es
precision highp float;
precision highp int;
in vec2 vPosition;
uniform vec4 tintAlpha,uBounds;
uniform sampler2D uBoundary;
uniform float uGridSize,uDistanceRange,uFeather,uCoverage,uRelief;
uniform uint uSeed;
out vec4 fragColor;
uniform sampler2D uAtlas;
uniform float uSize,uDetail;
uniform vec3 uCenter,uMargin,uFilament;

uint scramble(uint n){n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;return n^(n>>16);}
float hash(ivec2 p){return float(scramble(uint(p.x)*0x9e3779b9u^uint(p.y)*0x85ebca6bu^uSeed))/4294967295.0;}
float noise(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p),w=f*f*f*(f*(f*6.0-15.0)+10.0);return mix(mix(hash(i),hash(i+ivec2(1,0)),w.x),mix(hash(i+ivec2(0,1)),hash(i+ivec2(1)),w.x),w.y);}
float fbm(vec2 p){return noise(p)*0.57+noise(p*2.03+13.7)*0.29+noise(p*4.11-7.3)*0.14;}
float feather(vec2 p){
  vec4 b=texture(uBoundary,clamp((vPosition-uBounds.xy)/uBounds.zw,vec2(0),vec2(1)));
  float distance=dot(b.rg,vec2(65280.0,255.0))/65535.0*uDistanceRange/uGridSize;
  return smoothstep(0.0,uFeather*mix(0.85,1.15,noise(p*2.0)),distance)*step(0.5,b.b);
}
// Convert screen derivatives into scene-space slopes, stable under pan/zoom.
vec3 surfaceNormal(float height,vec2 p){
  vec2 dx=dFdx(p),dy=dFdy(p);float det=dx.x*dy.y-dx.y*dy.x;
  vec2 grad=vec2(dFdx(height)*dy.y-dFdy(height)*dx.y,dx.x*dFdy(height)-dy.x*dFdx(height))/max(abs(det),0.000001)*sign(det);
  return normalize(vec3(-clamp(grad,vec2(-8),vec2(8))*uRelief*0.22,1));
}

void main(){
  vec2 p=vPosition/uGridSize,q=p/uSize*1.3;ivec2 cell=ivec2(floor(q));
  vec2 qdx=dFdx(q),qdy=dFdy(q);
  vec4 material=vec4(0);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 id=cell+ivec2(x,y);
    if(hash(id+ivec2(19,73))>=uCoverage)continue;
    float h=hash(id),a=h*6.2831853;
    vec2 center=vec2(id)+0.15+0.7*vec2(hash(id+ivec2(7,31)),hash(id+ivec2(51,9)));
    mat2 rotation=mat2(cos(a),-sin(a),sin(a),cos(a));
    float size=1.25+hash(id+ivec2(13,71))*0.3;
    vec2 local=rotation*(q-center)/size+0.5;
    if(any(lessThan(local,vec2(0)))||any(greaterThan(local,vec2(1))))continue;
    float frame=floor(hash(id+ivec2(11,53))*7.9999);
    vec2 atlasCell=vec2(mod(frame,4.0),floor(frame/4.0));
    vec4 sampleData=textureGrad(uAtlas,(atlasCell+clamp(local,vec2(0.002),vec2(0.998)))/vec2(4,2),rotation*qdx/size/vec2(4,2),rotation*qdy/size/vec2(4,2));
    material=max(material,sampleData);
  }
  float body=material.r,hyphae=material.g*uDetail,grain=material.b*uDetail;
  vec3 color=mix(uMargin,uCenter,smoothstep(0.05,0.65,body));
  color=mix(color,uFilament,clamp(hyphae+grain*0.5,0.0,1.0));
  float height=body*0.35+grain*0.1+hyphae*0.05;
  vec3 normal=surfaceNormal(height,p);
  color*=0.5+0.65*max(dot(normal,normalize(vec3(-0.65,-0.75,1.0))),0.0);
  float alpha=max(smoothstep(0.0,0.13,body)*material.a,hyphae*0.8)*feather(p);
  fragColor=vec4(clamp(color,0.0,1.0)*alpha*tintAlpha.rgb,alpha*tintAlpha.a);
}`;}
}
