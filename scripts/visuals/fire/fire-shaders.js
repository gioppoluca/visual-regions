const MATERIAL=`
uniform sampler2D uBoundary;
uniform vec4 uBounds;
uniform vec3 uLow,uBody,uCore;
uniform float uGridSize,uDistanceRange,uFeather,uOverflow,uIntensity;
float envelope(vec2 p){
 vec4 b=SAMPLE(uBoundary,clamp((p-uBounds.xy)/uBounds.zw,vec2(0),vec2(1)));
 float distance=(dot(b.rg,vec2(65280.0,255.0))/65535.0*2.0-1.0)*uDistanceRange/uGridSize;
 return smoothstep(-uOverflow*(1.0-b.b),uFeather,distance);
}
vec3 palette(float heat){return mix(mix(uLow,uBody,smoothstep(.05,.5,heat)),uCore,smoothstep(.55,.97,heat));}
`;
export const FLAME_VERTEX=`precision highp float;
attribute vec2 aVertexPosition,aTextureCoord,aNextUv;
attribute float aMix;
uniform mat3 translationMatrix,projectionMatrix;
varying vec2 vPosition,vUv,vNextUv;
varying float vMix;
void main(){vPosition=aVertexPosition;vUv=aTextureCoord;vNextUv=aNextUv;vMix=aMix;gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1)).xy,0,1);}`;
export const FLAME_FRAGMENT=`precision highp float;
#define SAMPLE texture2D
uniform sampler2D uAtlas;
uniform vec4 uColor;
varying vec2 vPosition,vUv,vNextUv;
varying float vMix;
${MATERIAL}
void main(){
 vec4 a=texture2D(uAtlas,vUv),b=texture2D(uAtlas,vNextUv);
 float heat=mix(a.r/max(a.a,.001),b.r/max(b.a,.001),vMix);
 float alpha=mix(a.a,b.a,vMix)*envelope(vPosition)*uColor.a*min(uIntensity,1.0);
 vec3 color=palette(heat)*(.8+.2*uIntensity);
 gl_FragColor=vec4(clamp(color,0.0,1.0)*alpha,alpha);
}`;
export class FireGroundShader extends foundry.canvas.rendering.shaders.RegionShader {
 static get defaultUniforms(){return {...super.defaultUniforms,uBoundary:PIXI.Texture.WHITE,uBounds:[0,0,1,1],
  uGridSize:100,uDistanceRange:600,uFeather:.6,uOverflow:0,uIntensity:.85,uLow:[.85,.17,0],uBody:[1,.49,.04],uCore:[1,.95,.63],
  uTime:0,uCoverage:.65,uScale:1,uOffset:[0,0]};}
 static _createVertexShader(){return `#version 300 es
precision highp float;
in vec2 aVertexPosition;
uniform mat3 translationMatrix,projectionMatrix;
out vec2 vPosition;
void main(){vPosition=aVertexPosition;gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1)).xy,0,1);}`;}
 static _createFragmentShader(){return `#version 300 es
precision highp float;
#define SAMPLE texture
in vec2 vPosition;
uniform vec4 tintAlpha;
uniform float uTime,uCoverage,uScale;
uniform vec2 uOffset;
out vec4 fragColor;
${MATERIAL}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),w=f*f*f*(f*(f*6.0-15.0)+10.0);return mix(mix(hash(i),hash(i+vec2(1,0)),w.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),w.x),w.y);}
float fbm(vec2 p){return noise(p)*.57+noise(p*2.03+13.7)*.29+noise(p*4.11-7.3)*.14;}
void main(){
 vec2 p=vPosition/uGridSize/uScale+uOffset,orbit=vec2(sin(uTime),cos(uTime));
 float cluster=fbm(p*.8);
 vec2 warped=p+(vec2(fbm(p*1.6+orbit*.4),fbm(p*1.6+vec2(31,71)-orbit*.4))-.5)*.8;
 float tongues=fbm(warped*4.0+orbit*.6);
 float coverage=smoothstep(1.0-uCoverage-.13,1.0-uCoverage+.12,cluster)*smoothstep(0.0,.04,uCoverage);
 float heat=clamp(tongues*.9+cluster*.25,0.0,1.0);
 float alpha=coverage*(.2+.65*smoothstep(.25,.8,heat))*envelope(vPosition)*min(uIntensity,1.0);
 fragColor=vec4(clamp(palette(heat)*(.8+.2*uIntensity),0.0,1.0)*alpha*tintAlpha.rgb,alpha*tintAlpha.a);
}`;}
}
