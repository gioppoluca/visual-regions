/** A low-contrast continuous atmosphere; no image banks or ground sampling. */
export class HazeShader extends foundry.canvas.rendering.shaders.RegionShader {
  static get defaultUniforms(){
    return {...super.defaultUniforms,uBoundary:PIXI.Texture.WHITE,uBounds:[0,0,1,1],uDistanceRange:600,
      uGridSize:100,uEdgeFade:0.75,uTime:0,uScale:4,uDrift:[0,0],uOffset:[0,0],
      uHazeColor:[0.72,0.76,0.76],uDensity:0.7,uVariation:0.45};
  }
  static _createVertexShader(){return `#version 300 es
precision highp float;
in vec2 aVertexPosition;
uniform mat3 translationMatrix,projectionMatrix;
out vec2 vPosition;
void main(){vPosition=aVertexPosition;gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1)).xy,0,1);}`;}
  static _createFragmentShader(){return `#version 300 es
precision highp float;
in vec2 vPosition;
uniform vec4 tintAlpha,uBounds;
uniform sampler2D uBoundary;
uniform vec3 uHazeColor;
uniform vec2 uDrift,uOffset;
uniform float uDistanceRange,uGridSize,uEdgeFade,uTime,uScale,uDensity,uVariation;
out vec4 fragColor;
float hash(vec2 p){p=mod(p,256.0);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p),w=f*f*f*(f*(f*6.0-15.0)+10.0);
  return mix(mix(hash(i),hash(i+vec2(1,0)),w.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),w.x),w.y);
}
void main(){
  vec4 data=texture(uBoundary,clamp((vPosition-uBounds.xy)/uBounds.zw,vec2(0),vec2(1)));
  if(data.b<0.5){fragColor=vec4(0);return;}
  float distance=dot(data.rg,vec2(65280.0,255.0))/65535.0*uDistanceRange/uGridSize;
  float fade=uEdgeFade>0.0?smoothstep(0.0,uEdgeFade,distance):1.0;
  float concentration=1.0;
  if(uVariation>0.0){
    vec2 p=vPosition/uGridSize/uScale-uDrift+uOffset;
    vec2 orbit=vec2(sin(uTime+uOffset.x),cos(uTime*0.83+uOffset.y));
    p+=(vec2(noise(p+orbit),noise(p+vec2(71,13)-orbit))-0.5)*0.4;
    float n=noise(p+orbit*0.2)*0.7+noise(p*2.0+orbit*0.3)*0.3;
    concentration=mix(1.0,0.6+0.8*n,uVariation);
  }
  float alpha=(1.0-exp(-uDensity*0.45*concentration))*fade;
  fragColor=vec4(uHazeColor*alpha*tintAlpha.rgb,alpha*tintAlpha.a);
}`;}
}
