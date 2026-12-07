/** Native Region material with premultiplied output and mandatory soft boundaries. */
export class GreaseShader extends foundry.canvas.rendering.shaders.RegionShader {
  static get defaultUniforms(){return {...super.defaultUniforms,uBoundary:PIXI.Texture.WHITE,uBounds:[0,0,1,1],
    uGridSize:100,uDistanceRange:600,uFeather:0.65,uCoverage:0.72,uRelief:0.5,uSeed:1,uScale:1.6,uGloss:0.6,uTime:0,uIridescence:0,uBase:[0.29,0.25,0.15],uHighlight:[0.84,0.78,0.56]};}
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
uniform vec3 uBase,uHighlight;
uniform float uScale,uGloss,uTime,uIridescence;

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
  vec2 p=vPosition/uGridSize,q=p/uScale;
  vec2 warped=q+(vec2(fbm(q*0.9),fbm(q*0.9+vec2(37,71)))-0.5)*1.8;
  float thickness=fbm(warped*1.5);
  // Coverage stays fixed. Only the shallow surface relief slowly flexes.
  float coverage=smoothstep(1.0-uCoverage-0.1,1.0-uCoverage+0.12,thickness)*smoothstep(0.0,0.06,uCoverage);
  vec2 orbit=vec2(sin(uTime),cos(uTime));
  float folds=fbm(warped*3.4+orbit*0.18);
  float height=thickness*0.8+folds*0.25;
  vec3 normal=surfaceNormal(height,p),light=normalize(vec3(-0.65,-0.75,1.0));
  float diffuse=0.55+0.55*max(dot(normal,light),0.0);
  float spec=pow(max(dot(normal,normalize(light+vec3(0,0,1))),0.0),mix(9.0,100.0,uGloss))*uGloss;
  vec3 color=uBase*diffuse+uHighlight*spec*0.9;
  if(uIridescence>0.0){
    vec3 spectrum=0.5+0.5*cos(6.2831853*(thickness*3.5+dot(normal.xy,vec2(0.7,0.3)))+vec3(0,2.1,4.2));
    color=mix(color,color*0.6+spectrum*0.4,uIridescence*(0.2+spec*0.5));
  }
  float alpha=coverage*mix(0.25,0.85,smoothstep(0.25,0.75,thickness))*feather(p);
  fragColor=vec4(clamp(color,0.0,1.0)*alpha*tintAlpha.rgb,alpha*tintAlpha.a);
}`;}
}
