export const SPIKES_VERTEX=`
precision highp float;
attribute vec2 aVertexPosition,aLocal;
attribute float aVariant,aPhase;
uniform mat3 translationMatrix,projectionMatrix;
varying vec2 vLocal;
varying float vVariant,vPhase;
void main(){
  vLocal=aLocal;vVariant=aVariant;vPhase=aPhase;
  gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0);
}`;
export const SPIKES_FRAGMENT=`
precision highp float;
varying vec2 vLocal;
varying float vVariant,vPhase;
uniform sampler2D uAtlas;
uniform vec2 uTexel;
uniform float uRows,uPhase,uStagger,uAnimate;
uniform vec3 uTiming;
uniform vec4 uColor;
vec4 cell(vec2 uv,float column,float row){
  vec2 low=vec2(column/4.0,row/uRows)+uTexel*0.5;
  vec2 high=vec2((column+1.0)/4.0,(row+1.0)/uRows)-uTexel*0.5;
  return texture2D(uAtlas,clamp((vec2(column,row)+uv)*vec2(0.25,1.0/uRows),low,high));
}
void main(){
  float phase=fract(uPhase+vPhase*uStagger),height=1.0;
  if(uAnimate>0.5){
    if(phase<uTiming.x)height=smoothstep(0.0,uTiming.x,phase);
    else if(phase<uTiming.y)height=1.0;
    else height=1.0-smoothstep(uTiming.y,uTiming.z,phase);
  }
  float variant=floor(vVariant+0.5),column=mod(variant,2.0)*2.0,row=floor(variant/2.0);
  vec4 ground=cell(vLocal,column,row),tip=vec4(0.0);
  // The socket never moves. Growing cross-section suggests a rising tapered point.
  vec2 tipUV=(vLocal-0.5)/max(height,0.001)+0.5;
  if(height>0.001&&all(greaterThanEqual(tipUV,vec2(0.0)))&&all(lessThanEqual(tipUV,vec2(1.0)))){
    tip=cell(tipUV,column+1.0,row);
    tip.rgb*=mix(0.45,1.0,height);
  }
  gl_FragColor=(tip+ground*(1.0-tip.a))*uColor;
}`;
