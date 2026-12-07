export const MOSS_VERTEX=`
precision highp float;
attribute vec2 aVertexPosition,aTextureCoord,aAxis,aLocal,aOrigin;
uniform mat3 translationMatrix,projectionMatrix;
varying vec2 vUv,vAxis,vLocal,vOrigin;
void main(){
  vUv=aTextureCoord;vAxis=aAxis;vLocal=aLocal;vOrigin=aOrigin;
  gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0);
}`;
export const MOSS_FRAGMENT=`
precision highp float;
uniform sampler2D uAtlas,uMask,uHeight;
uniform vec2 uTexel,uCellSize;
uniform vec3 uPalette[3],uLight;
uniform float uColorize,uRelief;
uniform vec4 uColor;
varying vec2 vUv,vAxis,vLocal,vOrigin;
vec2 bounded(vec2 uv){return clamp(uv,vOrigin+uTexel*0.5,vOrigin+uCellSize-uTexel*0.5);}
void main(){
  vec4 moss=texture2D(uAtlas,bounded(vUv));
  float edge=1.0-smoothstep(0.86,1.0,max(abs(vLocal.x),abs(vLocal.y)));
  float alpha=max(0.0,moss.a-0.012)/0.988*edge;
  if(alpha<0.003)discard;
  vec3 original=moss.rgb/max(moss.a,0.004),color=original;
  if(uColorize>0.0){
    vec3 weights=texture2D(uMask,bounded(vUv)).rgb;
    float amount=dot(weights,vec3(1));
    if(amount>0.001){
      vec3 target=(uPalette[0]*weights.r+uPalette[1]*weights.g+uPalette[2]*weights.b)/amount;
      float luma=dot(original,vec3(0.2126,0.7152,0.0722));
      color=mix(original,target*(0.35+1.4*luma),uColorize*min(amount,1.0));
    }
  }
  if(uRelief>0.0){
    float l=texture2D(uHeight,bounded(vUv-vec2(uTexel.x,0))).r,r=texture2D(uHeight,bounded(vUv+vec2(uTexel.x,0))).r;
    float t=texture2D(uHeight,bounded(vUv-vec2(0,uTexel.y))).r,b=texture2D(uHeight,bounded(vUv+vec2(0,uTexel.y))).r;
    vec2 slope=mat2(vAxis.x,vAxis.y,-vAxis.y,vAxis.x)*vec2(l-r,t-b)*uRelief*12.0;
    color*=0.5+0.65*max(dot(normalize(vec3(slope,1.0)),uLight),0.0);
  }
  alpha*=uColor.a;
  gl_FragColor=vec4(clamp(color,0.0,1.0)*alpha,alpha);
}`;
