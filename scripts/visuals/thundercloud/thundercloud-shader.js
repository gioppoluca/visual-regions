/** thundercloud by mahalis (3dcXWS), CC BY-NC 4.0, adapted to an extruded Region.
 * Gradient noise: Inigo Quilez, MIT (2013). See LICENSES/thundercloud.txt.
 */
export class ThundercloudShader extends foundry.canvas.rendering.shaders.RegionShader {
 static get defaultUniforms(){return {...super.defaultUniforms,uBoundary:PIXI.Texture.WHITE,uBounds:[0,0,1,1],uCenter:[0,0],
  uGridSize:100,uDistanceRange:600,uFeather:.6,uScale:2,uDepth:1.5,uDensity:1,uRoughness:1.5,uTime:0,
  uCloudColor:[.6,.8,1],uShadowColor:[.12,.15,.2],uFlashColor:[.7,.4,1],uFlashIntensity:4,uFlashRadius:.6,
  uFlashes:new Float32Array(32),uSteps:20,uShadowSteps:4};}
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
uniform vec2 uCenter;
uniform float uGridSize,uDistanceRange,uFeather,uScale,uDepth,uDensity,uRoughness,uTime,uFlashIntensity,uFlashRadius;
uniform vec3 uCloudColor,uShadowColor,uFlashColor;
uniform vec4 uFlashes[8];
uniform int uSteps,uShadowSteps;
out vec4 fragColor;
// Inigo Quilez, MIT, Copyright 2013. See the included notice.
vec3 gradientHash(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.0+2.0*fract(sin(p)*43758.5453123);}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);
 return mix(mix(mix(dot(gradientHash(i),f),dot(gradientHash(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(gradientHash(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(gradientHash(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
 mix(mix(dot(gradientHash(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(gradientHash(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(gradientHash(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(gradientHash(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);
}
float regionFade(vec2 world){
 vec2 uv=(world-uBounds.xy)/uBounds.zw;if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))return 0.0;
 vec4 b=texture(uBoundary,uv);if(b.b<.5)return 0.0;
 float distance=dot(b.rg,vec2(65280.0,255.0))/65535.0*uDistanceRange/uGridSize;
 return smoothstep(0.0,uFeather,distance);
}
float density(vec3 p){
 float vertical=1.0-pow(p.z/(uDepth*.5),2.0);if(vertical<=0.0)return 0.0;
 float mask=regionFade(uCenter+p.xy*uGridSize*uScale);if(mask<=0.0)return 0.0;
 vec3 samplePosition=p*2.0;
 float n=noise(samplePosition+uTime*vec3(0,.2,0));
 n+=noise(samplePosition*1.99+uTime*vec3(.05,-.37,.02))*.51;n/=1.51;
 // Noise varies the column height too: an extruded polygon must not look like a flat slab.
 float cap=max(.25,1.0-max(0.0,n+.2)*uRoughness*.8);
 vertical=1.0-pow(p.z/(uDepth*.5*cap),2.0);
 return clamp(vertical-max(0.0,n*uRoughness),0.0,1.0)*mask*uDensity;
}
float shadow(vec3 p,vec3 direction,float limit){
 float amount=0.0,stepLength=min(.65,limit)/float(uShadowSteps);
 for(int j=0;j<10;j++){if(j>=uShadowSteps)break;p+=direction*stepLength;if(abs(p.z)>=uDepth*.5)break;amount+=clamp(density(p)*3.0,0.0,1.0)*stepLength;}
 return exp(-amount*3.0);
}
void main(){
 float edge=regionFade(vPosition);if(edge<=0.0||uDensity<=0.0){fragColor=vec4(0);return;}
 vec2 xy=(vPosition-uCenter)/(uGridSize*uScale);
 float stepLength=uDepth/float(uSteps),transmittance=1.0;vec3 light=vec3(0),toLight=normalize(vec3(-.6,-.5,1));
 for(int i=0;i<30;i++){
  if(i>=uSteps)break;
  vec3 p=vec3(xy,uDepth*.5-(float(i)+.5)*stepLength);
  float localDensity=density(p)*4.0;if(localDensity<=.001)continue;
  float stepDensity=1.0-exp(-localDensity*stepLength),sun=shadow(p,toLight,.65);
  vec3 illumination=uShadowColor*.25+uCloudColor*sun;
  float total=0.0,strongest=0.0;vec3 dominant=vec3(0,0,1);float dominantDistance=1.0;
  for(int j=0;j<8;j++){
   if(uFlashes[j].w<=0.0)continue;vec3 delta=uFlashes[j].xyz-p;float distance2=dot(delta,delta);
   float attenuation=min(1.0,uFlashRadius*uFlashRadius/(distance2+.0001))*uFlashes[j].w;
   total+=attenuation;if(attenuation>strongest){strongest=attenuation;dominant=delta*inversesqrt(max(distance2,.000001));dominantDistance=sqrt(distance2);}
  }
  if(strongest>0.0)illumination+=uFlashColor*uFlashIntensity*min(total,8.0)*shadow(p,dominant,dominantDistance);
  light+=illumination*(stepDensity*transmittance);transmittance*=1.0-stepDensity;
  if(transmittance<.01)break;
 }
 float alpha=(1.0-transmittance)*edge;
 vec3 color=clamp(light/max(1.0-transmittance,.0001),vec3(0),vec3(1));
 fragColor=vec4(color*alpha*tintAlpha.rgb,alpha*tintAlpha.a);
}`;}
}
/** Cheap native final composite retains exact Region clipping at full canvas resolution. */
export class ThundercloudDisplayShader extends foundry.canvas.rendering.shaders.RegionShader {
 static get defaultUniforms(){return {...super.defaultUniforms,uCloudMap:PIXI.Texture.WHITE,uRegionBounds:[0,0,1,1]};}
 static _createVertexShader(){return ThundercloudShader._createVertexShader();}
 static _createFragmentShader(){return `#version 300 es
precision highp float;
in vec2 vPosition;
uniform sampler2D uCloudMap;
uniform vec4 uRegionBounds,tintAlpha;
out vec4 fragColor;
void main(){vec4 cloud=texture(uCloudMap,(vPosition-uRegionBounds.xy)/uRegionBounds.zw);fragColor=vec4(cloud.rgb*tintAlpha.rgb,cloud.a*tintAlpha.a);}`;}
}
