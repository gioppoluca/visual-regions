import { LavaCracksShader } from "./lava-cracks-shader.js";
/** Complete dark rock islands over recessed animated lava; no floor texture is replaced outside the Region. */
export class BasaltLavaShader extends LavaCracksShader {
  static get defaultUniforms(){return {...super.defaultUniforms,uCrustColor:[0.208,0.2,0.224],uRelief:1};}
  static _createMaterialFragment(){return `
uniform vec3 uCrustColor;
uniform float uRelief;
void main(){
  vec2 p=vPosition/uGridSize;vec3 crack=fracture(p);float distance=crack.x;
  float halfWidth=uCrackWidth*0.5*mix(0.75,1.4,noise(p*2.3+vec2(8,19)));
  distance=max(0.0,distance+(noise(p*24.7)-0.5)*uCrackWidth*uIrregularity*0.18);
  float aa=max(fwidth(distance)*0.65,0.0001);
  float opening=1.0-smoothstep(halfWidth-aa,halfWidth+aa,distance);
  float innerWidth=halfWidth*(1.0-uDepth*0.75);
  float wallHeight=smoothstep(innerWidth,halfWidth+0.0001,distance);
  float side=dot(crack.yz,uLight);
  vec3 lava=molten(p);
  vec3 wall=uCrustColor*(0.16+wallHeight*0.6)*(0.8+0.2*side);
  wall+=lava*uGlow*0.65*pow(1.0-wallHeight,2.0);
  float floorMask=1.0-smoothstep(innerWidth-aa,innerWidth+aa,distance);
  vec3 interior=mix(wall,lava,floorMask);
  // Rounded chipped rims and fine rock grain remain fixed while the lava boils.
  float rimWidth=max(0.025,uCellSize*0.1);
  float bevel=1.0-smoothstep(halfWidth,halfWidth+rimWidth,distance);
  float grain=fbm(p*24.0),rock=fbm(p*7.0);
  float height=rock*0.065+grain*0.018+(1.0-bevel)*0.06;
  vec2 dx=dFdx(p),dy=dFdy(p);float det=dx.x*dy.y-dx.y*dy.x;
  vec2 gradient=vec2(dFdx(height)*dy.y-dFdy(height)*dx.y,dx.x*dFdy(height)-dy.x*dFdx(height))
    /max(abs(det),0.000001)*sign(det);
  vec3 normal=normalize(vec3(-clamp(gradient,vec2(-6),vec2(6))*uRelief,1));
  vec3 light=normalize(vec3(uLight,1.2));
  float lighting=0.38+0.72*max(dot(normal,light),0.0);
  vec3 crust=uCrustColor*(0.45+rock*0.85+grain*0.35)*lighting;
  crust*=1.0-uDepth*bevel*0.45;
  crust+=lava*uGlow*exp(-max(distance-halfWidth,0.0)/max(rimWidth*0.3,0.001))*0.28;
  // Small stable hairline fissures pick up a little subsurface heat.
  float micro=pow(1.0-abs(noise(p*37.0)*2.0-1.0),24.0)*bevel;
  crust+=lava*micro*uGlow*0.12;
  vec3 color=mix(crust,interior,opening);
  fragColor=vec4(clamp(color,0.0,1.0)*tintAlpha.rgb,tintAlpha.a);
}`;}
}
