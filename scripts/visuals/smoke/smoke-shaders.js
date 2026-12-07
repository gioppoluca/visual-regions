const COMMON=`
uniform sampler2D uBoundary;
uniform vec4 uBounds;
uniform float uDistanceRange,uGridSize,uEdgeFade,uTime,uTurbulence,uScale;
uniform vec2 uDrift;
uniform vec3 uShadowColor,uLightColor;
float hash(vec2 p){p=mod(p,256.0);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),w=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),w.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),w.x),w.y);}
float fbm(vec2 p){return noise(p)*0.57+noise(p*2.0)*0.29+noise(p*4.0)*0.14;}
float boundary(vec2 p){
  vec4 d=texture(uBoundary,clamp((p-uBounds.xy)/uBounds.zw,vec2(0),vec2(1)));
  if(d.b<0.5)return 0.0;
  float distance=dot(d.rg,vec2(65280.0,255.0))/65535.0*uDistanceRange/uGridSize;
  return uEdgeFade>0.0?smoothstep(0.0,uEdgeFade,distance):1.0;
}`;
export class SmokeVeilShader extends foundry.canvas.rendering.shaders.RegionShader {
  static get defaultUniforms(){return {...super.defaultUniforms,uBoundary:PIXI.Texture.WHITE,uBounds:[0,0,1,1],
    uDistanceRange:600,uGridSize:100,uEdgeFade:0.5,uTime:0,uTurbulence:0.7,uScale:2.75,
    uDrift:[0,0],uShadowColor:[0.26,0.26,0.26],uLightColor:[0.75,0.75,0.73],uDensity:2,uLayer:0};}
  static _createVertexShader(){return `#version 300 es
precision highp float;
in vec2 aVertexPosition;
uniform mat3 translationMatrix,projectionMatrix;
out vec2 vPosition;
void main(){vPosition=aVertexPosition;gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1)).xy,0,1);}`;}
  static _createFragmentShader(){return `#version 300 es
precision highp float;
in vec2 vPosition;
uniform vec4 tintAlpha;
uniform float uDensity,uLayer;
out vec4 fragColor;
${COMMON}
void main(){
  float fade=boundary(vPosition);if(fade<=0.0){fragColor=vec4(0);return;}
  vec2 p=vPosition/uGridSize/uScale-uDrift+vec2(37.0,19.0)*uLayer;
  vec2 orbit=vec2(sin(uTime+uLayer),cos(uTime*0.83+1.7));
  p+=(vec2(fbm(p*2.0+orbit),fbm(p*2.0+vec2(71,13)-orbit))-0.5)*uTurbulence;
  float n=fbm(p+orbit*0.23);
  float alpha=(1.0-exp(-n*n*uDensity*0.8))*fade;
  vec3 color=mix(uShadowColor,uLightColor,smoothstep(0.15,0.85,n));
  fragColor=vec4(color*alpha*tintAlpha.rgb,alpha*tintAlpha.a);
}`;}
}
export const SMOKE_BANK_VERTEX=`#version 300 es
precision highp float;
in vec2 aVertexPosition,aLocal;
in float aVariant,aOpacity;
uniform mat3 translationMatrix,projectionMatrix;
out vec2 vPosition,vLocal;
out float vVariant,vOpacity;
void main(){vPosition=aVertexPosition;vLocal=aLocal;vVariant=aVariant;vOpacity=aOpacity;gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1)).xy,0,1);}`;
export const SMOKE_BANK_FRAGMENT=`#version 300 es
precision highp float;
in vec2 vPosition,vLocal;
in float vVariant,vOpacity;
uniform sampler2D uAtlas;
uniform vec2 uTexel,uCellSize;
uniform vec4 uColor;
out vec4 fragColor;
${COMMON}
void main(){
  float fade=boundary(vPosition);if(fade<=0.0||vOpacity<=0.0){fragColor=vec4(0);return;}
  vec2 local=vLocal;
  float phase=uTime+vVariant*2.399963;
  vec2 orbit=vec2(sin(phase),cos(phase*0.83));
  local+=(vec2(fbm(local*2.0+orbit),fbm(local*2.0+vec2(31,71)-orbit))-0.5)*uTurbulence*0.22;
  vec2 origin=vec2(mod(floor(vVariant+0.5),4.0),floor((vVariant+0.5)/4.0))*uCellSize;
  vec2 uv=clamp(origin+(local*0.5+0.5)*uCellSize,origin+uTexel*0.5,origin+uCellSize-uTexel*0.5);
  vec4 sampleValue=texture(uAtlas,uv);
  float edge=1.0-smoothstep(0.6,0.97,max(abs(vLocal.x),abs(vLocal.y)));
  float alpha=max(0.0,sampleValue.a-0.01)/0.99*edge*fade*vOpacity*0.8*uColor.a;
  float shade=dot(sampleValue.rgb/max(sampleValue.a,0.004),vec3(0.333333));
  vec3 color=mix(uShadowColor,uLightColor,smoothstep(0.1,0.95,shade));
  fragColor=vec4(color*alpha,alpha);
}`;
