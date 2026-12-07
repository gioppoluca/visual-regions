/** Slime-trail simulation adapted from fenix (2022), CC BY-NC-SA 3.0. See LICENSES/tentacles.txt. */
export const PASS_VERTEX=`#version 300 es
precision highp float;
in vec2 aVertexPosition;
void main(){gl_Position=vec4(aVertexPosition,0,1);}`;
export const COPY_FRAGMENT=`#version 300 es
precision highp float;
uniform sampler2D uInitial;
out vec4 fragColor;
void main(){fragColor=texelFetch(uInitial,ivec2(gl_FragCoord.xy),0);}`;
export const AGENT_FRAGMENT=`#version 300 es
precision highp float;
uniform sampler2D uAgents,uTrail,uDomain;
uniform int uCount,uGroups,uAgentSide;
uniform vec2 uWorldSize;
uniform float uStep,uCell,uSensor,uTurn,uAttraction,uSpin,uVariation,uTime,uSeed;
out vec4 fragColor;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float randomTurn(float id,float epoch){vec2 p=fract(vec2(id*.754877666,epoch*.569840296)+uSeed*.137);return fract(dot(p,vec2(23.17,71.79))*dot(p+vec2(.31,.67),vec2(19.37,5.13)));}
float explorationNoise(float id,float time){float epoch=floor(time),t=fract(time);return mix(randomTurn(id,epoch),randomTurn(id,epoch+1.0),t*t*(3.0-2.0*t));}
bool validCell(ivec2 p){ivec2 size=textureSize(uDomain,0);return all(greaterThanEqual(p,ivec2(0)))&&all(lessThan(p,size))&&texelFetch(uDomain,p,0).r>.5;}
bool valid(vec2 p){return all(greaterThanEqual(p,vec2(0)))&&all(lessThan(p,vec2(1)))&&validCell(ivec2(p*vec2(textureSize(uDomain,0))));}
bool safeMove(vec2 a,vec2 b){
 if(!valid(b))return false;vec2 size=vec2(textureSize(uDomain,0));ivec2 start=ivec2(a*size),end=ivec2(b*size);
 return start.x==end.x||start.y==end.y||(validCell(ivec2(start.x,end.y))&&validCell(ivec2(end.x,start.y)));
}
float probe(vec2 p,vec2 direction,float range,vec4 weights){
 vec2 target=p+direction*range/uWorldSize;if(!valid(target))return 0.0;
 vec2 size=vec2(textureSize(uDomain,0)),origin=p*size,delta=(target-p)*size;ivec2 cell=ivec2(floor(origin)),end=ivec2(floor(target*size)),step=ivec2(sign(delta));
 vec2 stride=vec2(abs(delta.x)>.000001?1.0/abs(delta.x):1e20,abs(delta.y)>.000001?1.0/abs(delta.y):1e20);
 vec2 edge=vec2(cell)+vec2(step.x>0?1.0:0.0,step.y>0?1.0:0.0);
 vec2 next=vec2(abs(delta.x)>.000001?(edge.x-origin.x)/delta.x:1e20,abs(delta.y)>.000001?(edge.y-origin.y)/delta.y:1e20);
 for(int i=0;i<128;i++){
  if(!validCell(cell))return 0.0;if(all(equal(cell,end)))return dot(weights,texture(uTrail,target));
  if(abs(next.x-next.y)<.000001){if(!validCell(cell+ivec2(step.x,0))||!validCell(cell+ivec2(0,step.y)))return 0.0;cell+=step;next+=stride;}
  else if(next.x<next.y){cell.x+=step.x;next.x+=stride.x;}else{cell.y+=step.y;next.y+=stride.y;}
 }
 return 0.0;
}
void main(){
 ivec2 at=ivec2(gl_FragCoord.xy);int id=at.y*uAgentSide+at.x;if(id>=uCount){fragColor=vec4(0);return;}
 vec4 state=texelFetch(uAgents,at,0);vec2 p=state.xy,v=state.zw;
 vec4 weights=vec4(-1);weights[id%uGroups]=1.0;
 vec2 left=rot(uTurn)*v,right=rot(-uTurn)*v;
 float f=probe(p,v,uSensor,weights);
 float l=probe(p,left,uSensor,weights);
 float r=probe(p,right,uSensor,weights);
 // Independent smooth exploration pulses prevent permanent self-reinforcing orbits.
 float drift=explorationNoise(float(id)+.37,uTime*.7)*2.0-1.0;
 float scout=smoothstep(1.0-uVariation,1.1-uVariation,explorationNoise(float(id)+71.0,uTime*.23));
 if(f<l||f<r){float best=max(l,r);float amount=clamp(.3*uAttraction*abs(best)/max(abs(f)+abs(best),.00001),0.0,1.0);v=mix(v,l>r?left:right,amount*(1.0-scout*.9));}
 v=rot(uSpin+uVariation*.2*drift)*v;v=length(v)>.00001?normalize(v):vec2(1,0);
 float travel=min(uStep,32.0*.45*uCell);int steps=max(1,int(ceil(travel/(.45*uCell))));float stepSize=travel/float(steps);
 for(int i=0;i<32;i++){
  if(i>=steps)break;vec2 next=p+v*stepSize/uWorldSize;
  if(!safeMove(p,next)){
   vec2 n=texture(uDomain,p).gb*2.0-1.0;if(length(n)>.1)v=reflect(v,normalize(n));else v=-v;
   next=p+v*stepSize/uWorldSize;
   if(!safeMove(p,next)){v=-v;next=p+v*stepSize/uWorldSize;}
   if(!safeMove(p,next)){v=vec2(-v.y,v.x);next=p;}
  }
  p=next;
 }
 fragColor=vec4(p,normalize(v));
}`;
export const DIFFUSE_FRAGMENT=`#version 300 es
precision highp float;
uniform sampler2D uTrail,uDomain;
uniform ivec2 uSize;
uniform float uPersistence,uDiffusion;
out vec4 fragColor;
bool valid(ivec2 p){return all(greaterThanEqual(p,ivec2(0)))&&all(lessThan(p,uSize))&&texelFetch(uDomain,p,0).r>.5;}
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);if(!valid(p)){fragColor=vec4(0);return;}
 vec4 center=texelFetch(uTrail,p,0),sum=vec4(0);float weight=0.0;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  ivec2 q=p+ivec2(x,y);if(!valid(q))continue;
  if(x!=0&&y!=0&&(!valid(p+ivec2(x,0))||!valid(p+ivec2(0,y))))continue;
  float w=x==0&&y==0?4.0:1.0;sum+=texelFetch(uTrail,q,0)*w;weight+=w;
 }
 fragColor=min(mix(center,sum/max(weight,1.0),uDiffusion)*uPersistence,vec4(8));
}`;
export const DEPOSIT_VERTEX=`#version 300 es
precision highp float;
in vec2 aVertexPosition;
in float aAgent;
uniform sampler2D uAgents,uDomain;
uniform int uAgentSide;
uniform vec2 uWorldSize;
uniform float uRadius,uCell;
out vec2 vLocal;
flat out int vAgent;
void main(){
 int id=int(aAgent);vec2 p=texelFetch(uAgents,ivec2(id%uAgentSide,id/uAgentSide),0).xy;
 float clearance=texture(uDomain,p).a*64.0*uCell;
 float radius=min(uRadius,clearance*.65);vLocal=aVertexPosition;vAgent=id;
 vec2 uv=p+aVertexPosition*radius/uWorldSize;gl_Position=vec4(uv*2.0-1.0,0,1);
}`;
export const DEPOSIT_FRAGMENT=`#version 300 es
precision highp float;
in vec2 vLocal;
flat in int vAgent;
uniform int uGroups;
out vec4 fragColor;
void main(){float amount=max(0.0,1.0-dot(vLocal,vLocal))*.025;vec4 channel=vec4(0);channel[vAgent%uGroups]=amount;fragColor=channel;}`;
