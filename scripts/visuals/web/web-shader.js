export const WEB_VERTEX=`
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
export const WEB_FRAGMENT=`
precision highp float;
varying vec2 vLocal;
varying float vVariant,vPhase;
uniform sampler2D uAtlas;
uniform vec2 uTexel,uCellSize;
uniform vec3 uSilkColor;
uniform vec4 uColor;
uniform float uTime,uSway;
void main(){
  vec2 local=vLocal;
  float pin=max(0.0,(1.0-local.x*local.x)*(1.0-local.y*local.y))
    *(1.0-smoothstep(0.45,0.85,length(local)));
  float phase=uTime+vPhase;
  local+=vec2(sin(phase+local.y*1.1),sin(phase*0.83+local.x*0.9+1.7))*pin*uSway*0.025;
  vec2 origin=vec2(mod(floor(vVariant+0.5),4.0),floor((vVariant+0.5)/4.0))*uCellSize;
  vec2 uv=clamp(origin+(local*0.5+0.5)*uCellSize,origin+uTexel*0.5,origin+uCellSize-uTexel*0.5);
  vec4 silk=texture2D(uAtlas,uv);
  // Remove near-transparent background speckle while retaining antialiased silk.
  float edge=1.0-smoothstep(0.87,1.0,max(abs(vLocal.x),abs(vLocal.y)));
  float alpha=max(0.0,silk.a-0.012)/0.988*edge;
  vec3 straight=silk.rgb/max(silk.a,0.004);
  float detail=clamp(dot(straight,vec3(0.2126,0.7152,0.0722))*1.45,0.35,1.0);
  alpha*=uColor.a;
  gl_FragColor=vec4(uSilkColor*detail*alpha,alpha);
}`;
