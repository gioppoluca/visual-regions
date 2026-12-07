/** Shared stable channel coordinates for flow-driven Region shaders. */
export const FLOW_COORDINATES_GLSL = `
      vec2 decodeCoordinates(vec2 pixel) {
        vec4 texel=texture2D(uMaterialMap,(pixel+0.5)/uMaterialSize);
        return vec2(dot(texel.rg,vec2(65280.0,255.0)),dot(texel.ba,vec2(65280.0,255.0)))/65535.0;
      }
      vec4 cubicWeights(float f) {
        float f2=f*f,f3=f2*f;
        return vec4((1.0-f)*(1.0-f)*(1.0-f),3.0*f3-6.0*f2+4.0,
          -3.0*f3+3.0*f2+3.0*f+1.0,f3)/6.0;
      }
      vec2 coordinateRow(vec2 i,vec4 w) {
        return decodeCoordinates(i-vec2(1,0))*w.x+decodeCoordinates(i)*w.y
          +decodeCoordinates(i+vec2(1,0))*w.z+decodeCoordinates(i+vec2(2,0))*w.w;
      }
      vec2 channelCoordinates(vec2 p) {
        // Uniform transport bypasses the raster completely and preserves plate shapes.
        vec2 local=p-uStraightOrigin;
        vec2 straight=vec2(dot(local,uStraightAxis),dot(local,vec2(-uStraightAxis.y,uStraightAxis.x)));
        if(uChannelInfluence<0.0001)return straight;
        // Cubic B-spline reconstruction has continuous derivatives at texel boundaries.
        vec2 pixel=(p*uGridSize-uBounds.xy)/uBounds.zw*uMaterialSize-0.5;
        vec2 i=floor(pixel),f=fract(pixel);
        vec4 wx=cubicWeights(f.x),wy=cubicWeights(f.y);
        vec2 value=coordinateRow(i-vec2(0,1),wx)*wy.x+coordinateRow(i,wx)*wy.y
          +coordinateRow(i+vec2(0,1),wx)*wy.z+coordinateRow(i+vec2(0,2),wx)*wy.w;
        return mix(straight,uMaterialBounds.xy+value*uMaterialBounds.zw,uChannelInfluence);
      }
`;
