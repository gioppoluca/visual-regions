/** Two staggered, locally advected normal-map layers; no raster channel coordinates. */
export class RiverShader extends foundry.canvas.rendering.shaders.RegionShader {
  static get defaultUniforms() {
    return {...super.defaultUniforms,uFlowPhase:0,uGridSize:100,
      uBounds:[0,0,1,1],uFlowSize:[1,1],uDistanceRange:400,uFlowMap:PIXI.Texture.WHITE,
      uStraightAxis:[1,0],uChannelInfluence:1,uFlowDistance:0.65,uBankSlowdown:0.45,uFlowSign:1,
      uNormalMap:PIXI.Texture.WHITE,uSurfaceReady:false,uObstacleMap:PIXI.Texture.WHITE,uHasObstacles:false,
      uObstacleRange:200,uObstacleWidth:0.6,uObstacleStrength:0.5,
      uWaterColor:[0.157,0.463,0.541],uFoamColor:[0.851,0.953,0.922],
      uRippleScale:2,uRippleStrength:0.35,uCurrentStrength:0.7,uClarity:0.6,uDistortion:0.4,uBankWidth:0.25,
      uBedTexture:PIXI.Texture.WHITE,uUseBedTexture:false,uBedTextureScale:3,uFoamAmount:0.6};
  }
  static _createVertexShader() {
    return `#version 300 es
      precision highp float;
      in vec2 aVertexPosition;
      uniform mat3 translationMatrix,projectionMatrix;
      out vec2 vRiverPosition;
      void main(){
        vRiverPosition=aVertexPosition;
        gl_Position=vec4((projectionMatrix*translationMatrix*vec3(aVertexPosition,1.0)).xy,0.0,1.0);
      }`;
  }
  static _createFragmentShader() {
    return `#version 300 es
      precision highp float;
      in vec2 vRiverPosition;
      uniform vec4 tintAlpha,uBounds;
      uniform sampler2D uFlowMap,uBedTexture,uNormalMap,uObstacleMap;
      uniform vec2 uStraightAxis,uFlowSize;
      uniform float uChannelInfluence,uFlowPhase,uGridSize,uDistanceRange,uFlowDistance,uBankSlowdown,uFlowSign;
      uniform vec3 uWaterColor,uFoamColor;
      uniform float uRippleScale,uRippleStrength,uCurrentStrength,uClarity,uDistortion,uBankWidth,uBedTextureScale,uFoamAmount;
      uniform bool uUseBedTexture,uSurfaceReady;
      uniform bool uHasObstacles;
      uniform float uObstacleRange,uObstacleWidth,uObstacleStrength;
      out vec4 fragColor;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p),w=f*f*f*(f*(f*6.0-15.0)+10.0);
        return mix(mix(hash(i),hash(i+vec2(1,0)),w.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),w.x),w.y);
      }
      // Smooth vector field in scene coordinates, including lateral-bank speed loss.
      vec3 flowAt(vec2 p){
        vec2 halfTexel=0.5/uFlowSize;
        vec2 uv=clamp((p*uGridSize-uBounds.xy)/uBounds.zw,halfTexel,1.0-halfTexel);
        vec4 data=texture(uFlowMap,uv);
        vec2 axis=data.rg*2.0-1.0;
        if(data.a<0.01||length(axis)<0.01)axis=uStraightAxis;
        axis=mix(uStraightAxis,normalize(axis),uChannelInfluence);
        axis=length(axis)>0.001?normalize(axis):uStraightAxis;
        float distance=data.b/max(data.a,0.001)*uDistanceRange/uGridSize;
        float bank=uBankWidth>0.0?1.0-smoothstep(0.0,uBankWidth,distance):0.0;
        if(data.a<0.01)bank=0.0;
        return vec3(axis*(1.0-bank*uBankSlowdown),bank);
      }
      vec2 normalSlope(vec3 encoded){
        vec3 n=encoded*2.0-1.0;
        return -n.xy/max(n.z,0.2);
      }
      void surfacePhase(vec2 p,vec2 velocity,float clock,float offset,out vec2 sampleValue,out float weight){
        float time=clock+offset,phase=fract(time);
        weight=1.0-abs(phase*2.0-1.0);
        float distance=phase*uFlowDistance;
        // Midpoint backtrace follows bends over a bounded travel distance.
        vec2 midpoint=p-velocity*distance*0.5;
        vec2 source=p-flowAt(midpoint).xy*distance;
        vec2 uv=source/uRippleScale,jump=floor(time)*vec2(0.37,0.61);
        vec3 primary=texture(uNormalMap,uv+jump).rgb;
        vec3 fine=texture(uNormalMap,uv*2.03+vec2(5.2,1.3)+jump).rgb;
        sampleValue=normalSlope(primary)+normalSlope(fine)*0.32;
      }
      vec3 bed(vec2 uv){
        vec2 f=fract(uv),w=0.5+0.5*cos(6.2831853*f);
        vec3 a=texture(uBedTexture,f).rgb,b=texture(uBedTexture,fract(f+vec2(0.5,0))).rgb;
        vec3 c=texture(uBedTexture,fract(f+vec2(0,0.5))).rgb,d=texture(uBedTexture,fract(f+vec2(0.5))).rgb;
        return mix(mix(a,b,w.x),mix(c,d,w.x),w.y);
      }
      void main(){
        vec2 p=vRiverPosition/uGridSize;
        vec3 flow=flowAt(p);float bank=flow.z;
        vec2 slope=vec2(0.0);
        if(uSurfaceReady){
          float localClock=uFlowPhase+noise(p*0.55)*0.7+noise(p*0.21+13.7)*0.3;
          vec2 a,b;float wa,wb;
          surfacePhase(p,flow.xy,localClock,0.0,a,wa);
          surfacePhase(p,flow.xy,localClock,0.5,b,wb);
          vec2 combined=a*wa+b*wb;
          // Preserve normal energy through the crossfade to reduce cyclic breathing.
          slope=combined*inversesqrt(max(wa*wa+wb*wb,0.5));
          vec2 axis=length(flow.xy)>0.001?normalize(flow.xy):uStraightAxis,side=vec2(-axis.y,axis.x);
          slope=axis*dot(slope,axis)*(1.0+uCurrentStrength*0.3)+side*dot(slope,side)*(1.0-uCurrentStrength*0.5);
          slope*=uRippleStrength*1.8;
        }
        float obstacleFoam=0.0;
        if(uHasObstacles){
          vec4 obstacle=texture(uObstacleMap,clamp((vRiverPosition-uBounds.xy)/uBounds.zw,vec2(0),vec2(1)));
          float distance=obstacle.r*uObstacleRange/uGridSize;
          vec2 n=obstacle.gb*2.0-1.0;n=length(n)>0.01?normalize(n):vec2(1,0);
          vec2 current=flow.xy*(length(flow.xy)>0.001?uFlowSign/length(flow.xy):0.0);
          float exposure=0.3+0.7*max(-dot(n,current),0.0);
          float zone=(1.0-smoothstep(0.0,uObstacleWidth,distance))*obstacle.a;
          float clock=uFlowPhase*6.2831853;
          float phase=distance/max(uObstacleWidth*0.35,0.01)*6.2831853-clock*0.5;
          float broken=0.35+0.65*noise(p*13.0+vec2(cos(clock*0.1),sin(clock*0.1))*0.3);
          float crest=pow(0.5+0.5*cos(phase),10.0);
          slope+=n*sin(phase)*zone*exposure*broken*uObstacleStrength*0.5;
          float fringe=exp(-distance/max(uObstacleWidth*0.2,0.01));
          obstacleFoam=zone*exposure*broken*(fringe*1.8+crest*0.35)*uFoamAmount;
        }
        vec3 normal=normalize(vec3(-slope,1.0)),light=normalize(vec3(-0.4,-0.5,1.0));
        float diffuse=clamp(1.0+(dot(normal,light)-light.z)*0.55,0.65,1.2);
        float glint=pow(max(0.0,dot(normal,normalize(light+vec3(0,0,1)))),72.0);
        vec3 color=uWaterColor;
        if(uUseBedTexture){
          vec3 bottom=bed(p/uBedTextureScale+slope*uDistortion*0.08);
          color=mix(color,bottom*mix(vec3(1),uWaterColor,0.65),uClarity*0.75);
        }
        color*=diffuse*(1.0-bank*0.1);
        color+=uFoamColor*glint*uRippleStrength*0.45;
        color=mix(color,uFoamColor,clamp(obstacleFoam,0.0,1.0));
        // Real source-over transparency reveals the live map, not just a sampled bed.
        float materialAlpha=mix(1.0-uClarity*0.8,1.0,clamp(obstacleFoam,0.0,1.0)*0.9);
        fragColor=vec4(clamp(color,0.0,1.0)*tintAlpha.rgb*materialAlpha,tintAlpha.a*materialAlpha);
      }`;
  }
}
