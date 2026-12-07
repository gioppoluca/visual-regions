export const THORNS_VERTEX=`#version 300 es
precision highp float;
precision highp int;
in vec2 aVertexPosition;
in vec2 aTextureCoord;
in vec2 aAxis;
in float aColorIndex;
in vec2 aLocal;
in float aPhase;
uniform vec2 uCellSize;
uniform mat3 translationMatrix;
uniform mat3 projectionMatrix;
out vec2 vUv;
out vec2 vAxis;
out vec2 vLocal;
flat out vec2 vCellCenter;
flat out int vColorIndex;
flat out float vPhase;
void main(){
  vUv=aTextureCoord;vAxis=aAxis;vLocal=aLocal;
  vCellCenter=aTextureCoord-aLocal*uCellSize*0.5;vColorIndex=int(aColorIndex);vPhase=aPhase;
  gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0);
}`;
export const THORNS_FRAGMENT=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uAtlas;
uniform sampler2D uHeight;
uniform vec2 uTexel;
uniform vec3 uBarkColors[3];
uniform vec2 uCellSize;
uniform float uWindStrength;
uniform float uWindTime;
uniform vec3 uLight;
uniform float uRelief;
uniform float uNaturalColors;
uniform float uShadow,uShadowOpacity;
uniform vec4 uColor;
in vec2 vUv;
in vec2 vAxis;
in vec2 vLocal;
flat in vec2 vCellCenter;
flat in int vColorIndex;
flat in float vPhase;
out vec4 fragColor;
void main(){
  vec2 uv=vUv;
  if(uWindStrength>0.0){
    float weight=smoothstep(0.1,0.9,length(vLocal));
    float time=uWindTime+vPhase;
    vec2 sway=vec2(sin(time+vLocal.y*0.7),sin(time*0.83+vLocal.x*0.9+1.7));
    uv+=uCellSize*(uWindStrength*0.008)*weight*sway;
    uv=clamp(uv,vCellCenter-uCellSize*0.5+uTexel*0.5,vCellCenter+uCellSize*0.5-uTexel*0.5);
  }
  vec4 bark=texture(uAtlas,uv);
  if(bark.a<0.004)discard;
  if(uShadow>0.5){fragColor=vec4(0.0,0.0,0.0,bark.a*uShadowOpacity*uColor.a);return;}
  vec3 straight=bark.rgb/max(bark.a,0.004);
  float luma=dot(straight,vec3(0.2126,0.7152,0.0722));
  float lighting=1.0;
  if(uRelief>0.0){
    float l=texture(uHeight,uv-vec2(uTexel.x,0.0)).r;
    float r=texture(uHeight,uv+vec2(uTexel.x,0.0)).r;
    float t=texture(uHeight,uv-vec2(0.0,uTexel.y)).r;
    float b=texture(uHeight,uv+vec2(0.0,uTexel.y)).r;
    vec2 slope=mat2(vAxis.x,vAxis.y,-vAxis.y,vAxis.x)*vec2(l-r,t-b)*uRelief*6.0;
    vec3 normal=normalize(vec3(slope,1.0));
    lighting=0.42+0.78*max(dot(normal,uLight),0.0);
  }
  vec3 color=clamp(uBarkColors[vColorIndex]*(0.5+1.2*luma)*lighting,0.0,1.0);
  float leaf=smoothstep(0.75,0.98,straight.g/max(straight.r,0.001))*smoothstep(0.01,0.05,straight.g-straight.b);
  color=mix(color,clamp(straight*lighting,0.0,1.0),leaf*uNaturalColors);
  float alpha=bark.a*uColor.a;
  fragColor=vec4(color*alpha,alpha);
}`;
