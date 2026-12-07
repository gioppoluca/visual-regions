/** Persistent channel-aligned plates over independently evolving Perlin lava. */
export class LavaShader extends foundry.canvas.rendering.shaders.RegionShader {
  static get defaultUniforms() {
    return {...super.defaultUniforms, uTime:0, uGridSize:100, uFlowMap:PIXI.Texture.WHITE,
      uBounds:[0,0,1,1], uDistanceRange:400, uTravel:0,
      uMaterialMap:PIXI.Texture.WHITE, uMaterialBounds:[0,0,1,1], uMaterialSize:[1,1],
      uScale:0.65, uCrust:0.58, uTurbulence:0.4, uBoilSpeed:0.25,
      uGapVariation:0.85, uLiquidScale:0.7, uLiquidContrast:1.4,
      uBankWidth:0.18, uBankSlowdown:0.8, uEmission:1,
      uHot:[1,0.353,0.039], uHighlight:[1,0.863,0.4], uRock:[0.129,0.106,0.098],
      uRockTexture:PIXI.Texture.WHITE, uUseRockTexture:false, uTextureScale:2};
  }
  static _createVertexShader() {
    return `precision highp float;
      attribute vec2 aVertexPosition;
      uniform mat3 translationMatrix, projectionMatrix;
      varying vec2 vLavaPosition;
      void main() {
        vLavaPosition=aVertexPosition;
        gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0);
      }`;
  }
  static _createFragmentShader() {
    return `precision highp float;
      varying vec2 vLavaPosition;
      uniform vec4 tintAlpha, uBounds, uMaterialBounds;
      uniform sampler2D uFlowMap, uRockTexture;
      uniform highp sampler2D uMaterialMap;
      uniform vec2 uMaterialSize;
      uniform bool uUseRockTexture;
      uniform float uTime,uGridSize,uDistanceRange,uTravel,uScale,uCrust;
      uniform float uTurbulence,uBoilSpeed,uBankWidth,uBankSlowdown,uEmission,uTextureScale;
      uniform vec3 uHot,uHighlight,uRock;
      uniform float uGapVariation,uLiquidScale,uLiquidContrast;
      vec2 hash2(vec2 p) {
        return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);
      }
      float noise(vec2 p) {
        vec2 i=floor(p),f=fract(p),w=f*f*f*(f*(f*6.0-15.0)+10.0);
        vec2 a=hash2(i)*2.0-1.0,b=hash2(i+vec2(1,0))*2.0-1.0;
        vec2 c=hash2(i+vec2(0,1))*2.0-1.0,d=hash2(i+vec2(1))*2.0-1.0;
        // Gradient Perlin noise with a quintic interpolation curve.
        return clamp(0.5+mix(mix(dot(a,f),dot(b,f-vec2(1,0)),w.x),
          mix(dot(c,f-vec2(0,1)),dot(d,f-vec2(1)),w.x),w.y)*1.4,0.0,1.0);
      }
      float fbm(vec2 p) {
        return noise(p)*0.57+noise(p*2.03+7.1)*0.28+noise(p*4.07+13.8)*0.15;
      }
      vec4 field(vec2 p) {return texture2D(uFlowMap,(p*uGridSize-uBounds.xy)/uBounds.zw);}
      vec2 decodeCoordinates(vec2 pixel) {
        vec4 texel=texture2D(uMaterialMap,(pixel+0.5)/uMaterialSize);
        return vec2(dot(texel.rg,vec2(65280.0,255.0)),dot(texel.ba,vec2(65280.0,255.0)))/65535.0;
      }
      vec2 channelCoordinates(vec2 p) {
        // Interpolate decoded 16-bit coordinates, not the independently filtered bytes.
        vec2 pixel=(p*uGridSize-uBounds.xy)/uBounds.zw*uMaterialSize-0.5;
        vec2 i=floor(pixel),f=fract(pixel);
        vec2 value=mix(mix(decodeCoordinates(i),decodeCoordinates(i+vec2(1,0)),f.x),
          mix(decodeCoordinates(i+vec2(0,1)),decodeCoordinates(i+vec2(1)),f.x),f.y);
        return uMaterialBounds.xy+value*uMaterialBounds.zw;
      }
      vec3 material(vec2 coordinates,float bank) {
        // A single translated material domain: no phase resets, crossfades or animated sites.
        vec2 transported=coordinates-vec2(uTravel,0.0),q=transported/uScale;
        vec2 warp=vec2(fbm(q*0.73),fbm(q*0.81+8.2))-0.5;
        vec2 distorted=q+warp*uTurbulence*2.4;
        distorted+=(vec2(fbm(q*5.3),fbm(q*4.7+15.4))-0.5)*uGapVariation*0.16;
        vec2 cell=floor(distorted),f=fract(distorted);
        float first=8.0,second=8.0;
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) {
          vec2 g=vec2(float(x),float(y)),h=hash2(cell+g);
          vec2 position=0.1+0.8*h;
          float d=length(g+position-f);
          if(d<first) {second=first;first=d;} else {second=min(second,d);}
        }
        float gap=mix(0.02,0.23,1.0-uCrust);
        float variation=mix(0.25,2.3,fbm(q*2.7+31.8));
        gap*=mix(1.0,variation,uGapVariation);
        float molten=(1.0-smoothstep(gap,gap+0.035,second-first))*(1.0-bank*0.94);
        float detail=fbm(distorted*3.4);
        vec3 rock=uRock*(0.55+detail*0.9);
        if(uUseRockTexture)rock*=0.35+texture2D(uRockTexture,fract(transported/uTextureScale)).rgb*1.8;
        // The liquid evolves separately; it cannot alter a plate's identity or opacity.
        vec2 liquid=(coordinates-vec2(uTravel*(1.0-bank*uBankSlowdown),0.0))/uLiquidScale;
        float t=uTime*uBoilSpeed;
        vec2 liquidWarp=vec2(fbm(liquid*0.7+vec2(t*0.09,0.0)),fbm(liquid*0.8+vec2(11.8,-t*0.07)))-0.5;
        float heat=fbm(liquid+liquidWarp*1.8+vec2(t*0.12,-t*0.09));
        heat=clamp((heat-0.5)*uLiquidContrast*2.0+0.5,0.0,1.0);
        vec3 hot=mix(uHot,uHighlight,smoothstep(0.05,0.95,heat));
        hot*=0.35+uEmission*0.45;
        return mix(rock,hot,molten);
      }
      void main() {
        vec2 p=vLavaPosition/uGridSize;
        vec4 flowSample=field(p);
        float distance=flowSample.b/max(flowSample.a,0.001)*uDistanceRange/uGridSize;
        float bank=uBankWidth>0.0 ? 1.0-smoothstep(0.0,max(0.001,uBankWidth),distance) : 0.0;
        vec3 color=material(channelCoordinates(p),bank);
        gl_FragColor=vec4(clamp(color,0.0,1.0)*tintAlpha.rgb,tintAlpha.a);
      }`;
  }
}
