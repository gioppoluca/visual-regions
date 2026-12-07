const INSTANCE_INPUTS=`
in vec2 aVertexPosition,aCenter,aLocal;
in float aPhase,aRate,aVariant,aSize;
uniform mat3 translationMatrix,projectionMatrix;
uniform float uTime;`;
export const BLACK_TENTACLE_VERTEX=`#version 300 es
precision highp float;
${INSTANCE_INPUTS}
in float aMirror;
uniform float uMirrorEnabled;
out vec2 vUv;
flat out int vPack;
void main(){
  float cycle=fract((uTime*aRate+aPhase)/6.28318530718),frame=floor(cycle*96.0);
  vec2 cell=vec2(mod(frame,10.0),floor(frame/10.0)),uv=aLocal;
  if(uMirrorEnabled>.5&&aMirror<0.0)uv.x=1.0-uv.x;
  vUv=(cell+(vec2(1.0)+uv*382.0)/384.0)/10.0;
  vPack=int(aVariant);
  gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0);
}`;
export const BLACK_TENTACLE_FRAGMENT=`#version 300 es
precision highp float;
uniform sampler2D uAtlas0,uAtlas1,uAtlas2,uAtlas3,uAtlas4,uAtlas5,uAtlas6,uAtlas7;
uniform vec3 uTentacleColor;
uniform vec4 uColor;
in vec2 vUv;
flat in int vPack;
out vec4 fragColor;
void main(){
  vec2 tex;
  if(vPack==0)tex=texture(uAtlas0,vUv).rg;
  else if(vPack==1)tex=texture(uAtlas1,vUv).rg;
  else if(vPack==2)tex=texture(uAtlas2,vUv).rg;
  else if(vPack==3)tex=texture(uAtlas3,vUv).rg;
  else if(vPack==4)tex=texture(uAtlas4,vUv).rg;
  else if(vPack==5)tex=texture(uAtlas5,vUv).rg;
  else if(vPack==6)tex=texture(uAtlas6,vUv).rg;
  else tex=texture(uAtlas7,vUv).rg;
  float alpha=tex.g*uColor.a,shade=tex.r/max(tex.g,0.003);
  // Reduce only the baked ground shadow; opaque skin retains its original opacity.
  alpha*=mix(0.28,1.0,smoothstep(0.005,0.025,shade));
  if(alpha<0.003)discard;
  vec3 color=mix(uTentacleColor*0.12,min(vec3(1.0),uTentacleColor*1.5+0.22),pow(shade,1.2));
  // The actual ground shadow is baked black; preserve its neutrality while tinting the body.
  color*=smoothstep(0.02,0.12,shade);
  fragColor=vec4(color*alpha,alpha);
}`;
export const SUMMON_SMOKE_VERTEX=`#version 300 es
precision highp float;
${INSTANCE_INPUTS}
uniform float uSmokeScale;
out vec2 vLocal;
flat out float vPhase;
void main(){
  vLocal=(aLocal-.5)*2.0;vPhase=aPhase;
  vec2 position=aCenter+(aLocal-.5)*aSize*uSmokeScale;
  gl_Position=vec4((projectionMatrix*translationMatrix*vec3(position,1.0)).xy,0.0,1.0);
}`;
export const SUMMON_SMOKE_FRAGMENT=`#version 300 es
precision highp float;
uniform vec3 uSmokeColor;
uniform vec4 uColor;
uniform float uTime,uSmokeOpacity;
in vec2 vLocal;
flat in float vPhase;
out vec4 fragColor;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float n=0.0,a=0.57;for(int i=0;i<4;i++){n+=a*noise(p);p=mat2(1.6,-1.2,1.2,1.6)*p+3.1;a*=0.5;}return n;}
void main(){
  float t=uTime*0.5+vPhase;
  vec2 drift=vec2(cos(t),sin(t))*0.6;
  float cloud=fbm(vLocal*3.2+drift+vPhase),detail=fbm(vLocal*5.7-drift);
  float radius=length(vLocal*vec2(1.0,1.12));
  float back=(1.0-smoothstep(0.38,0.98,radius+(cloud-.5)*.24))*(0.6+0.4*detail);
  float alpha=back*uSmokeOpacity*uColor.a;
  vec3 color=uSmokeColor*(0.55+0.9*cloud)+vec3(0.025)*pow(cloud,3.0);
  fragColor=vec4(color*alpha,alpha);
}`;
