/** Top-down height-field material derived from fenix (2022), CC BY-NC-SA 3.0. */
export class TentaclesShader extends foundry.canvas.rendering.shaders.RegionShader {
 static get defaultUniforms(){return {...super.defaultUniforms,uTrail:PIXI.Texture.WHITE,uDomain:PIXI.Texture.WHITE,uBounds:[0,0,1,1],uTexel:[1,1],uCell:1,uGridSize:100,uColors:new Float32Array(12),uRelief:1.5,uGloss:.35,uShadow:.2,uFeather:.2,uThreshold:.04};}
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
uniform sampler2D uTrail,uDomain;
uniform vec2 uTexel;
uniform vec3 uColors[4];
uniform float uCell,uGridSize,uRelief,uGloss,uShadow,uFeather,uThreshold;
out vec4 fragColor;
float heightAt(vec2 uv){vec4 c=texture(uTrail,uv);return 1.0-exp(-max(max(c.r,c.g),max(c.b,c.a))*1.5);}
void main(){
 vec2 uv=(vPosition-uBounds.xy)/uBounds.zw;vec4 boundary=texture(uDomain,uv);if(boundary.r<.5){fragColor=vec4(0);return;}
 vec4 channels=texture(uTrail,uv);float density=max(max(channels.r,channels.g),max(channels.b,channels.a));
 float body=smoothstep(uThreshold,uThreshold+.045,density),h=1.0-exp(-density*1.5);
 float shadow=0.0;
 if(uShadow>0.0){for(int i=1;i<=8;i++){float dist=float(i)*.055;vec2 offset=normalize(vec2(-.6,-.8))*dist*uGridSize/uBounds.zw;float terrain=heightAt(uv+offset)*uRelief*.1;shadow=max(shadow,smoothstep(.005,.03,terrain-h*uRelief*.1-dist*.8));}}
 float shadowAlpha=shadow*uShadow;
 if(body<.001&&shadowAlpha<.001){fragColor=vec4(0);return;}
 float left=heightAt(uv-vec2(uTexel.x,0)),right=heightAt(uv+vec2(uTexel.x,0)),top=heightAt(uv-vec2(0,uTexel.y)),bottom=heightAt(uv+vec2(0,uTexel.y));
 vec3 normal=normalize(vec3(-(right-left)*uRelief*uGridSize/(2.0*uCell),-(bottom-top)*uRelief*uGridSize/(2.0*uCell),1));
 vec3 light=normalize(vec3(-.6,-.8,1)),halfway=normalize(light+vec3(0,0,1));
 float diffuse=.3+.7*max(0.0,dot(normal,light));
 vec4 weights=max(vec4(0),channels-density+.01);vec3 color=(weights.r*uColors[0]+weights.g*uColors[1]+weights.b*uColors[2]+weights.a*uColors[3])/max(dot(weights,vec4(1)),.00001);
 color=color*diffuse*(1.0-shadow*.5)+vec3(pow(max(dot(normal,halfway),0.0),28.0)*uGloss*.65);
 float feather=smoothstep(0.0,max(uFeather*uGridSize,uCell*1.5),boundary.a*64.0*uCell);
 float alpha=(body+(1.0-body)*shadowAlpha)*feather;
 fragColor=vec4(clamp(color,vec3(0),vec3(1))*body*feather*tintAlpha.rgb,alpha*tintAlpha.a);
}`;}
}
