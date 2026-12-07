/** Bounded two-phase flow advection in scene space, matching River transport. */
export class LavaShader extends foundry.canvas.rendering.shaders.RegionShader {
  static get defaultUniforms(){return {...super.defaultUniforms,uGridSize:100,uBounds:[0,0,1,1],uFlowSize:[1,1],
    uFlowMap:PIXI.Texture.WHITE,uStraightAxis:[1,0],uChannelInfluence:1,uDistanceRange:400,uBankSlowdown:.8,uBankWidth:.18,
    uFlowPhase:0,uFlowDistance:.65,uTime:0,uLiquidScale:.7,uLiquidContrast:1.4,uTurbulence:.4,uEmission:1,uHot:[1,.35,.04],uHighlight:[1,.86,.4]};}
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
uniform sampler2D uFlowMap;
uniform vec2 uFlowSize,uStraightAxis;
uniform float uGridSize,uChannelInfluence,uDistanceRange,uBankSlowdown,uBankWidth,uFlowPhase,uFlowDistance,uTime,uLiquidScale,uLiquidContrast,uTurbulence,uEmission;
uniform vec3 uHot,uHighlight;
out vec4 fragColor;
float hash(vec2 p){return fract(sin(dot(mod(p,256.0),vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),w=f*f*f*(f*(f*6.0-15.0)+10.0);return mix(mix(hash(i),hash(i+vec2(1,0)),w.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),w.x),w.y);}
float fbm(vec2 p){return noise(p)*.57+noise(p*2.0+13.0)*.29+noise(p*4.0-7.0)*.14;}
vec3 flowAt(vec2 p){
  vec2 texel=.5/uFlowSize;vec4 data=texture(uFlowMap,clamp((p*uGridSize-uBounds.xy)/uBounds.zw,texel,1.0-texel));
  vec2 axis=data.rg*2.0-1.0;if(data.a<.01||length(axis)<.01)axis=uStraightAxis;
  axis=mix(uStraightAxis,normalize(axis),uChannelInfluence);axis=length(axis)>.001?normalize(axis):uStraightAxis;
  float distance=data.b/max(data.a,.001)*uDistanceRange/uGridSize;
  float bank=uBankWidth>0.0?1.0-smoothstep(0.0,uBankWidth,distance):0.0;
  return vec3(axis*max(.15,1.0-bank*uBankSlowdown),bank);
}
float phaseSample(vec2 p,vec2 velocity,float clock,float offset){
  float time=clock+offset,phase=fract(time);vec2 midpoint=p-velocity*phase*uFlowDistance*.5;
  vec2 source=p-flowAt(midpoint).xy*phase*uFlowDistance;
  vec2 q=source/uLiquidScale+floor(time)*vec2(64,128);
  vec2 orbit=vec2(sin(uTime),cos(uTime));
  q+=(vec2(fbm(q+orbit*.15),fbm(q+vec2(31,71)-orbit*.15))-.5)*uTurbulence;
  return fbm(q*2.0);
}
void main(){
  vec2 p=vPosition/uGridSize;vec3 flow=flowAt(p);
  float w=1.0-abs(fract(uFlowPhase)*2.0-1.0);
  float value=mix(phaseSample(p,flow.xy,uFlowPhase,.5),phaseSample(p,flow.xy,uFlowPhase,0.0),w);
  value=clamp((value-.5)*uLiquidContrast+.5,0.0,1.0);
  vec3 color=mix(uHot,uHighlight,smoothstep(.15,.85,value));
  color*=mix(.45,1.0,smoothstep(0.0,1.0,1.0-flow.z*.65));
  color*=.7+uEmission*.3;
  fragColor=vec4(clamp(color,0.0,1.0)*tintAlpha.rgb,tintAlpha.a);
}`;}
}
