/** Procedural dendrites, ridged ice and mandatory final boundary feathering. */
export class FrostShader extends foundry.canvas.rendering.shaders.RegionShader {
  static get defaultUniforms(){return {...super.defaultUniforms,uBoundary:PIXI.Texture.WHITE,uBounds:[0,0,1,1],
    uGridSize:100,uDistanceRange:600,uFeather:0.6,uMinFeather:0.25,uCrystalSize:0.45,uAmount:0.75,uDetail:0.6,
    uFilmOpacity:0.12,uFilmColor:[0.6,0.78,0.95],uFrostColor:[0.85,0.94,1],uEdgeColor:[0.55,0.85,1],
    uRelief:0.6,uLight:[-0.45,-0.45,0.77],uEmission:0.35,uSparkles:0.3,uTime:0,uSeed:1};}
  static _createVertexShader(){return `#version 300 es
precision highp float;
in vec2 aVertexPosition;
uniform mat3 translationMatrix,projectionMatrix;
out vec2 vPosition;
void main(){vPosition=aVertexPosition;gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1)).xy,0,1);}`;}
  static _createCrystalFunction(){return `float dendrites(vec2 q,float aa){
  ivec2 cell=ivec2(floor(q));vec2 f=fract(q);float result=0.0;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    ivec2 id=cell+ivec2(x,y);float h=hash(id),angle=h*6.2831853;
    vec2 center=vec2(x,y)+0.2+0.6*vec2(hash(id+ivec2(7,31)),hash(id+ivec2(51,9)));
    vec2 p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*(f-center)/(1.1+hash(id+ivec2(13,71))*0.4);
    if(abs(p.x)>0.4+aa||abs(p.y)>0.65+aa)continue;
    p.x-=sin(p.y*4.0+h*5.0)*0.035;
    p+=vec2(noise(p*8.0+vec2(h*79.0,23)),noise(p*8.0+vec2(51,h*37.0)))*0.035-0.0175;
    float trunk=segment(p,vec2(0,-0.5),vec2(0,0.5));
    float value=1.0-smoothstep(0.009-aa,0.009+aa,trunk);
    float slope=mix(0.45,0.85,hash(id+ivec2(5,43)));
    float row=clamp(floor((p.y-abs(p.x)*slope+0.5)/0.105+0.5),0.0,8.0);
    float root=-0.5+row*0.105+(hash(id+ivec2(int(row),31))-0.5)*0.04;
    float width=0.29*sqrt(max(0.05,1.0-(root+0.5)*0.95))*mix(0.65,1.2,hash(id+ivec2(51,int(row))));
    vec2 a=vec2(0,root),b=vec2(width,root+width*slope),s=vec2(abs(p.x),p.y);
    float branch=segment(s,a,b);
    float thickness=mix(0.006,0.002,clamp(abs(p.x)/width,0.0,1.0));
    value=max(value,(1.0-smoothstep(thickness-aa,thickness+aa,branch))*0.82);
    if(uDetail>0.0){
      vec2 axis=normalize(b-a),side=vec2(-axis.y,axis.x);float along=dot(s-a,axis);
      float leaf=clamp(floor(along/0.055+0.5),1.0,5.0)*0.055;
      vec2 start=a+axis*leaf;
      float barb=min(segment(s,start,start+axis*0.04+side*0.055),segment(s,start,start+axis*0.04-side*0.055));
      float gate=1.0-smoothstep(length(b-a)-0.02,length(b-a)+0.02,leaf);
      value=max(value,(1.0-smoothstep(0.0025-aa,0.0025+aa,barb))*gate*uDetail*0.6);
    }
    result=max(result,value);
  }
  return result;
}`;}
  static _createFragmentShader(){return `#version 300 es
precision highp float;
precision highp int;
in vec2 vPosition;
uniform vec4 tintAlpha,uBounds;
uniform sampler2D uBoundary;
uniform float uGridSize,uDistanceRange,uFeather,uMinFeather,uCrystalSize,uAmount,uDetail,uFilmOpacity,uRelief,uEmission,uSparkles,uTime;
uniform uint uSeed;
uniform vec3 uFilmColor,uFrostColor,uEdgeColor,uLight;
out vec4 fragColor;
uint scramble(uint n){n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;return n^(n>>16);}
float hash(ivec2 p){return float(scramble(uint(p.x)*0x9e3779b9u^uint(p.y)*0x85ebca6bu^uSeed))/4294967295.0;}
float noise(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p),w=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+ivec2(1,0)),w.x),mix(hash(i+ivec2(0,1)),hash(i+ivec2(1)),w.x),w.y);}
float fbm(vec2 p){return noise(p)*0.57+noise(p*2.02+13.7)*0.29+noise(p*4.11-7.3)*0.14;}
// Adapted ridged-noise idea from Frost Overlay (MIT, gennai); see LICENSES.
float ridged(vec2 p){float sum=0.0,amp=0.5;for(int i=0;i<4;i++){float n=1.0-abs(noise(p)*2.0-1.0);sum+=n*n*amp;p*=2.13;amp*=0.5;}return sum/0.9375;}
float segment(vec2 p,vec2 a,vec2 b){vec2 ab=b-a;return length(p-a-ab*clamp(dot(p-a,ab)/dot(ab,ab),0.0,1.0));}
${this._createCrystalFunction()}
void main(){
  if(uAmount<=0.0){fragColor=vec4(0);return;}
  vec4 boundary=texture(uBoundary,clamp((vPosition-uBounds.xy)/uBounds.zw,vec2(0),vec2(1)));
  if(boundary.b<0.5){fragColor=vec4(0);return;}
  float distance=dot(boundary.rg,vec2(65280.0,255.0))/65535.0*uDistanceRange/uGridSize;
  vec2 p=vPosition/uGridSize,q=p/uCrystalSize;
  float width=max(uMinFeather,uFeather*mix(0.8,1.2,noise(p*2.0)));
  float feather=smoothstep(0.0,width,distance);
  float amount=uAmount*smoothstep(0.0,width*0.65,distance);
  float aa=max(length(fwidth(q))*0.6,0.0007);
  vec2 warp=(vec2(fbm(q*0.7),fbm(q*0.7+vec2(31,17)))-0.5)*0.12;
  float fern=dendrites(q+warp,aa),ridge=ridged(q*vec2(3.2,1.3)+warp);
  float field=ridge*0.6+fbm(q*0.35)*0.4,edge=1.0-amount;
  float cov=smoothstep(edge-0.07,edge+0.17,field)*smoothstep(0.0,0.06,amount);
  float fine=smoothstep(0.74,0.93,ridge)*uDetail*0.35;
  float crystal=max(fern,fine),height=crystal*cov;
  vec3 color=mix(uFilmColor,uFrostColor,clamp(0.1+crystal*0.85,0.0,1.0));
  if(uRelief>0.0){
    vec2 dx=dFdx(p),dy=dFdy(p);float det=dx.x*dy.y-dx.y*dy.x;
    vec2 grad=vec2(dFdx(height)*dy.y-dFdy(height)*dx.y,dx.x*dFdy(height)-dy.x*dFdx(height))/max(abs(det),0.000001)*sign(det);
    vec3 normal=normalize(vec3(-clamp(grad,vec2(-8),vec2(8))*uRelief*0.12,1));
    float light=0.55+0.6*max(dot(normal,uLight),0.0);
    float spec=pow(max(dot(normal,normalize(uLight+vec3(0,0,1))),0.0),40.0)*0.15*crystal;
    color=color*light+uFrostColor*spec;
  }
  float front=exp(-pow((field-edge)/0.08,2.0))*(1.0-amount*0.6);
  ivec2 grainCell=ivec2(floor(q*18.0));vec2 g=fract(q*18.0),center=0.15+0.7*vec2(hash(grainCell+ivec2(71,3)),hash(grainCell+ivec2(11,59)));
  float radius=0.08,grainAA=max(length(fwidth(q*18.0))*0.5,0.01);
  float grain=(1.0-smoothstep(radius-grainAA,radius+grainAA,length(g-center)))*step(0.96,hash(grainCell));
  float twinkle=0.15+0.85*pow(0.5+0.5*sin(uTime+hash(grainCell+ivec2(41,17))*6.2831853),8.0);
  color+=uEdgeColor*uEmission*(front*0.28+0.15*crystal)+uFrostColor*grain*twinkle*uSparkles;
  // Every contribution, including emission and glints, uses this final envelope.
  float alpha=cov*max(uFilmOpacity,crystal*0.92)*feather;
  fragColor=vec4(clamp(color,0.0,1.0)*alpha*tintAlpha.rgb,alpha*tintAlpha.a);
}`;}
}
