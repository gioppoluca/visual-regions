/** Connected path rendering of the supplied dsXfDn reciprocal-distance filament. */
export class LightningShader extends foundry.canvas.rendering.shaders.RegionShader {
 static get defaultUniforms(){return {...super.defaultUniforms,uGridSize:100,uColor:[.2,.3,.8],uIntensity:2,uWidth:.012,uGlow:.12,uFlicker:.7,uPaths:PIXI.Texture.WHITE,uStates:new Float32Array(32),uPathBounds:new Float32Array(32)};}
 static _createVertexShader(){return `#version 300 es
precision highp float;
in vec2 aVertexPosition;
uniform mat3 translationMatrix,projectionMatrix;
out vec2 vPosition;
void main(){vPosition=aVertexPosition;gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1)).xy,0,1);}`;}
 static _createFragmentShader(){return `#version 300 es
precision highp float;
in vec2 vPosition;
uniform vec4 tintAlpha;
uniform vec3 uColor;
uniform float uGridSize,uIntensity,uWidth,uGlow,uFlicker;
uniform sampler2D uPaths;
uniform vec4 uStates[8],uPathBounds[8];
out vec4 fragColor;
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
void main(){
 vec3 light=vec3(0);float opacity=0.0,radius=max(uGlow,uWidth*2.0);
 for(int i=0;i<8;i++){
  if(uStates[i].x<1.0||uStates[i].y<=0.0)continue;
  if(any(lessThan(vPosition,uPathBounds[i].xy))||any(greaterThan(vPosition,uPathBounds[i].zw)))continue;
  float distance=1e20;
  for(int j=0;j<63;j++){
   if(float(j)>=uStates[i].x)break;vec4 segment=texelFetch(uPaths,ivec2(j,i),0);vec2 edge=segment.zw-segment.xy;
   float t=clamp(dot(vPosition-segment.xy,edge)/max(dot(edge,edge),.000001),0.0,1.0);
   distance=min(distance,length(vPosition-segment.xy-edge*t)/uGridSize);
  }
  if(distance>=radius)continue;
  float fade=(1.0-smoothstep(radius*.5,radius,distance))*uStates[i].y;
  float flicker=mix(1.0,.15+.85*hash11(floor(uStates[i].z*30.0)+uStates[i].w),uFlicker);
  vec3 col=uColor*uIntensity*flicker*uWidth/max(distance,.001);
  float a=clamp(max(col.r,max(col.g,col.b)),0.0,1.0)*fade;
  light+=clamp(col,vec3(0),vec3(1))*a;opacity=1.0-(1.0-opacity)*(1.0-a);
 }
 fragColor=vec4(min(light,vec3(opacity))*tintAlpha.rgb,opacity*tintAlpha.a);
}`;}
}
