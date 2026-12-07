/** Zippy Zaps by SnoopethDuckDuck, https://www.shadertoy.com/view/XXyGzh
 * Adapted for native Foundry v14 Region meshes. CC BY-NC-SA 3.0.
 * See LICENSES/chaos-zippy-zaps.txt for provenance and adaptation notes.
 */
export class ChaosShader extends foundry.canvas.rendering.shaders.RegionShader {
 static get defaultUniforms(){return {...super.defaultUniforms,uBoundary:PIXI.Texture.WHITE,uBounds:[0,0,1,1],uRegionBounds:[0,0,1,1],
  uGridSize:100,uDistanceRange:600,uFeather:.5,uScale:1,uRotation:0,uFastTime:0,uSlowTime:0,
  uDistortion:1,uDetail:1,uIterations:18,uIntensity:1,uHue:0,uSaturation:1,uBackgroundOpacity:0};}
 static _createVertexShader(){return `#version 300 es
precision highp float;
in vec2 aVertexPosition;
uniform mat3 translationMatrix,projectionMatrix;
out vec2 vPosition;
void main(){vPosition=aVertexPosition;gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1)).xy,0,1);}`;}
 static _createFragmentShader(){return `#version 300 es
precision highp float;
in vec2 vPosition;
uniform vec4 tintAlpha,uBounds,uRegionBounds;
uniform sampler2D uBoundary;
uniform float uGridSize,uDistanceRange,uFeather,uScale,uRotation,uFastTime,uSlowTime,uDistortion,uDetail,uIntensity,uHue,uSaturation,uBackgroundOpacity;
uniform int uIterations;
out vec4 fragColor;
vec2 stableTanh(vec2 p){return tanh(clamp(p,vec2(-20),vec2(20)));}
float safeSigned(float v){return abs(v)<.00001?(v<0.0?-.00001:.00001):v;}
vec3 hueRotate(vec3 color){
 // Rotation about the neutral RGB axis preserves gray and has identity at zero.
 vec3 axis=normalize(vec3(1));float c=cos(uHue),s=sin(uHue);
 return color*c+cross(axis,color)*s+axis*dot(axis,color)*(1.0-c);
}
void main(){
 vec4 boundary=texture(uBoundary,clamp((vPosition-uBounds.xy)/uBounds.zw,vec2(0),vec2(1)));
 if(boundary.b<.5){fragColor=vec4(0);return;}
 float distance=dot(boundary.rg,vec2(65280.0,255.0))/65535.0*uDistanceRange/uGridSize;
 float feather=smoothstep(0.0,uFeather,distance);
 if(feather<=0.0){fragColor=vec4(0);return;}
 vec2 p=(vPosition-(uRegionBounds.xy+uRegionBounds.zw*.5))/uRegionBounds.w;
 p.y=-p.y;float c=cos(uRotation),s=sin(uRotation);
 vec2 u=mat2(c,-s,s,c)*p*(.4/uScale);
 vec4 z=vec4(1,2,3,0),energy=z;float a=.5;
 // Original body-before-increment accumulation order; explicitly initialized counter.
 for(int n=1;n<=18;n++){
  if(n>uIterations)break;float i=float(n),t=uFastTime+i;
  a+=.03;vec2 v=cos(t-7.0*u*pow(a,i))-5.0*u;
  u=u*mat2(cos(vec4(i+uSlowTime+.02*i)-z.wxzw*11.0));
  u+=stableTanh(40.0*dot(u,u)*cos(100.0*uDetail*u.yx+t))*(uDistortion/200.0)
     +.2*a*u+cos(4.0*exp(-dot(energy,energy)/100.0)+t)/300.0;
  vec2 arc=sin(1.5*u/safeSigned(.5-dot(u,u))-9.0*u.yx+t);
  float denominator=max(length((1.0+i*dot(v,v))*arc),.00001);
  energy+=(1.0+cos(z+t))/denominator;
 }
 vec3 raw=25.6/(min(energy.rgb,vec3(13))+164.0/max(energy.rgb,vec3(.00001)))-dot(u,u)/250.0;
 if(any(isnan(raw))||any(isinf(raw))){fragColor=vec4(0);return;}
 raw=clamp(raw,0.0,1.0);
 float coverage=smoothstep(.12,.75,dot(raw,vec3(.2126,.7152,.0722)));
 vec3 color=hueRotate(raw);float gray=dot(color,vec3(.2126,.7152,.0722));
 color=clamp(mix(vec3(gray),color,uSaturation)*uIntensity,0.0,1.0);
 float alpha=feather*mix(uBackgroundOpacity,1.0,coverage);
 fragColor=vec4(color*alpha*tintAlpha.rgb,alpha*tintAlpha.a);
}`;}
}
