export const RUNE_VERTEX=`#version 300 es
precision highp float;
in vec2 aVertexPosition;
in vec2 aTextureCoord;
in float aProgress;
uniform mat3 translationMatrix;
uniform mat3 projectionMatrix;
out vec2 vUv;
out float vProgress;
void main(){
  vUv=aTextureCoord;vProgress=aProgress;
  gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0);
}`;
export const RUNE_FRAGMENT=`#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform vec2 uAtlasSize;
uniform float uDistanceRange;
uniform vec3 uRuneColor;
uniform vec4 uColor;
uniform float uGlow;
uniform float uGlowWidth;
uniform float uTime;
uniform float uMode;
in vec2 vUv;
in float vProgress;
out vec4 fragColor;
float median3(vec3 v){return max(min(v.r,v.g),min(max(v.r,v.g),v.b));}
void main(){
  vec4 sampleValue=texture(uAtlas,vUv);
  vec2 screenSize=vec2(1.0)/max(fwidth(vUv),vec2(0.000001));
  float range=max(0.5*dot(vec2(uDistanceRange)/uAtlasSize,screenSize),1.0);
  float core=clamp(range*(median3(sampleValue.rgb)-0.5)+0.5,0.0,1.0);
  float halo=pow(clamp(sampleValue.a*2.0,0.0,1.0),mix(8.0,1.5,uGlowWidth))*uGlow*0.35;
  float intensity=1.0;
  if(uMode>0.5&&uMode<1.5)intensity=0.75+0.25*sin(uTime*6.2831853);
  if(uMode>1.5)intensity=0.35+0.65*pow(0.5+0.5*cos((vProgress-uTime)*6.2831853),8.0);
  float alpha=clamp((core+(1.0-core)*halo)*intensity,0.0,1.0);
  vec3 color=mix(uRuneColor,min(vec3(1.0),uRuneColor*0.7+0.3),core*0.5);
  fragColor=vec4(color*alpha,alpha)*uColor.a;
}`;
