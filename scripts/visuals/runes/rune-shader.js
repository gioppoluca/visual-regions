export const RUNE_VERTEX=`#version 300 es
precision highp float;
in vec2 aVertexPosition;
in vec2 aTextureCoord;
in float aProgress;
in float aFallback;
uniform mat3 translationMatrix;
uniform mat3 projectionMatrix;
out vec2 vUv;
out vec2 vPosition;
out float vProgress;
flat out int vFallback;
void main(){
  vUv=aTextureCoord;vPosition=aVertexPosition;vProgress=aProgress;vFallback=int(aFallback);
  gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0);
}`;
export const RUNE_FRAGMENT=`#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform sampler2D uFallbackAtlas;
uniform vec2 uFallbackAtlasSize;
uniform float uFallbackDistanceRange;
uniform vec2 uAtlasSize;
uniform float uDistanceRange;
uniform vec3 uRuneColor;
uniform vec4 uColor;
uniform float uGlow;
uniform float uGlowWidth;
uniform float uTime;
uniform float uMode;
uniform float uEtched,uEtchDepth,uBevelWidth,uRuneSize,uAtlasEm,uFallbackEm;
uniform vec2 uLight;
in vec2 vUv;
in vec2 vPosition;
in float vProgress;
flat in int vFallback;
out vec4 fragColor;
float median3(vec3 v){return max(min(v.r,v.g),min(max(v.r,v.g),v.b));}
void main(){
  vec4 sampleValue=vFallback==1?texture(uFallbackAtlas,vUv):texture(uAtlas,vUv);
  vec2 screenSize=vec2(1.0)/max(fwidth(vUv),vec2(0.000001));
  vec2 atlasSize=vFallback==1?uFallbackAtlasSize:uAtlasSize;
  float distanceRange=vFallback==1?uFallbackDistanceRange:uDistanceRange;
  float range=max(0.5*dot(vec2(distanceRange)/atlasSize,screenSize),1.0);
  float core=clamp(range*(median3(sampleValue.rgb)-0.5)+0.5,0.0,1.0);
  float intensity=1.0;
  if(uMode>0.5&&uMode<1.5)intensity=0.75+0.25*sin(uTime*6.2831853);
  if(uMode>1.5)intensity=0.35+0.65*pow(0.5+0.5*cos((vProgress-uTime)*6.2831853),8.0);
  float halo=pow(clamp(sampleValue.a*2.0,0.0,1.0),mix(8.0,1.5,uGlowWidth))*uGlow*0.35;
  if(uEtched>0.5){
    float em=vFallback==1?uFallbackEm:uAtlasEm;
    float distance=(sampleValue.a-0.5)*distanceRange*uRuneSize/em;
    vec2 dx=dFdx(vPosition),dy=dFdy(vPosition);float det=dx.x*dy.y-dx.y*dy.x;
    vec2 grad=vec2(dFdx(distance)*dy.y-dFdy(distance)*dx.y,dx.x*dFdy(distance)-dy.x*dFdx(distance))
      /max(abs(det),0.000001)*sign(det);
    float facing=dot(grad/max(length(grad),0.0001),uLight);
    float bevel=1.0-smoothstep(0.0,uBevelWidth,max(distance,0.0));
    float depth=clamp(uEtchDepth/3.0,0.0,1.0);
    // Translucent dark floor plus a light-facing inner bevel reads as an incision.
    float dark=core*(0.25+depth*0.45+bevel*max(-facing,0.0)*depth*0.2);
    float highlight=core*bevel*max(facing,0.0)*depth*0.7;
    float grooveAlpha=dark+highlight*(1.0-dark);
    vec3 floorColor=mix(uRuneColor*0.16,vec3(0.012),depth*0.5);
    vec3 color=floorColor*dark*(1.0-highlight)+vec3(0.92,0.90,0.84)*highlight;
    // Keep the halo and add colored emission inside the groove, without flattening its bevel.
    float emission=clamp(core*uGlow*0.4+(1.0-core)*halo,0.0,1.0);
    float alpha=clamp((grooveAlpha+(1.0-grooveAlpha)*emission)*intensity,0.0,1.0);
    color=min(vec3(1.0),color+uRuneColor*emission*(0.6+0.4*bevel*max(facing,0.0)));
    fragColor=vec4(min(color*intensity,vec3(alpha)),alpha)*uColor.a;return;
  }
  float alpha=clamp((core+(1.0-core)*halo)*intensity,0.0,1.0);
  vec3 color=mix(uRuneColor,min(vec3(1.0),uRuneColor*0.7+0.3),core*0.5);
  fragColor=vec4(color*alpha,alpha)*uColor.a;
}`;
