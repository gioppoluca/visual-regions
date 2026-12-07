/** Native RegionMesh material for gentle, scene-anchored water ripples. */
export class PondShader extends foundry.canvas.rendering.shaders.RegionShader {
  static get defaultUniforms() {
    return {...super.defaultUniforms, uTime: 0, uGridSize: 100, uSpeed: 0.35,
      uWaterTexture: PIXI.Texture.WHITE, uUseWaterTexture: false,
      uTextureScale: 4, uDistortion: 0.35, uCaustics: 0.35};
  }
  static _createVertexShader() {
    return `
      precision highp float;
      attribute vec2 aVertexPosition;
      uniform mat3 translationMatrix;
      uniform mat3 projectionMatrix;
      varying vec2 vPondPosition;
      void main() {
        vPondPosition = aVertexPosition;
        gl_Position = vec4((projectionMatrix * translationMatrix * vec3(aVertexPosition,1.0)).xy,0.0,1.0);
      }
    `;
  }
  static _createFragmentShader() {
    return `
      precision highp float;
      varying vec2 vPondPosition;
      uniform vec4 tintAlpha;
      uniform float uTime;
      uniform float uGridSize;
      uniform float uSpeed;
      uniform sampler2D uWaterTexture;
      uniform bool uUseWaterTexture;
      uniform float uTextureScale;
      uniform float uDistortion;
      uniform float uCaustics;
      // Local standing-wave interference changes shape rather than scrolling as a sheet.
      vec2 slope(vec2 p,float t) {
        vec2 q=p+0.14*vec2(sin(p.y*1.7+t*0.43),cos(p.x*1.5-t*0.37));
        vec2 n=vec2(1.0,0.31)*cos(dot(q,vec2(2.7,0.837)))*sin(t*0.71+0.2);
        n+=vec2(-0.37,0.93)*cos(dot(q,vec2(-1.813,4.557))+1.8)*sin(t*0.53+1.3)*0.8;
        n+=vec2(0.74,-0.67)*cos(dot(q,vec2(5.624,-5.092))+3.2)*sin(t*0.89+2.7)*0.6;
        n+=vec2(-0.91,-0.41)*cos(dot(q,vec2(-10.192,-4.592))+0.7)*sin(t*0.67+4.1)*0.4;
        return n*0.28;
      }
      // Approximate light concentration from the same local refraction field.
      float caustic(vec2 p,float t,vec2 gradient) {
        float epsilon=0.035;
        vec2 dx=(slope(p+vec2(epsilon,0.0),t)-gradient)/epsilon;
        vec2 dy=(slope(p+vec2(0.0,epsilon),t)-gradient)/epsilon;
        float depth=0.75;
        float determinant=(1.0+depth*dx.x)*(1.0+depth*dy.y)-depth*depth*dx.y*dy.x;
        return exp(-abs(determinant)*7.0);
      }
      // Periodic four-way blend also hides mismatched edges in custom source images.
      vec3 tile(vec2 uv) {
        vec2 f=fract(uv),w=0.5+0.5*cos(6.2831853*f);
        vec3 a=texture2D(uWaterTexture,f).rgb;
        vec3 b=texture2D(uWaterTexture,fract(f+vec2(0.5,0.0))).rgb;
        vec3 c=texture2D(uWaterTexture,fract(f+vec2(0.0,0.5))).rgb;
        vec3 d=texture2D(uWaterTexture,fract(f+vec2(0.5))).rgb;
        return mix(mix(a,b,w.x),mix(c,d,w.x),w.y);
      }
      void main() {
        vec2 p=vPondPosition/uGridSize;
        float t=uTime*uSpeed;
        vec2 gradient=slope(p,t);
        vec3 normal=normalize(vec3(-gradient*0.42,1.0));
        vec3 light=normalize(vec3(-0.35,-0.25,1.0));
        float lighting=0.80+0.20*max(0.0,dot(normal,light));
        float specular=pow(max(0.0,dot(normal,normalize(light+vec3(0.0,0.0,1.0)))),70.0);
        vec3 bed=vec3(0.92);
        if(uUseWaterTexture) bed=tile(p/uTextureScale+gradient*uDistortion*0.09);
        vec3 color=tintAlpha.rgb*bed*lighting*1.15;
        color+=vec3(0.055,0.075,0.085)*specular*tintAlpha.a;
        if(uCaustics>0.0) {
          float rays=caustic(p,t,gradient);
          color+=tintAlpha.rgb*rays*uCaustics*0.55;
        }
        gl_FragColor=vec4(min(color,vec3(tintAlpha.a)),tintAlpha.a);
      }
    `;
  }
}
