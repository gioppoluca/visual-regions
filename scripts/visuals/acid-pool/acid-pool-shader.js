/** Native RegionMesh supplies geometry, tintAlpha and transform uniforms. */
export class AcidPoolShader extends foundry.canvas.rendering.shaders.RegionShader {
  static get defaultUniforms() {
    return {...super.defaultUniforms, uTime: 0};
  }

  static _createVertexShader() {
    return `
      precision highp float;
      attribute vec2 aVertexPosition;
      uniform mat3 translationMatrix;
      uniform mat3 projectionMatrix;
      varying vec2 vAcidPosition;
      void main() {
        vAcidPosition = aVertexPosition;
        gl_Position = vec4((projectionMatrix * translationMatrix * vec3(aVertexPosition, 1.0)).xy, 0.0, 1.0);
      }
    `;
  }

  static _createFragmentShader() {
    return `
      precision highp float;
      varying vec2 vAcidPosition;
      uniform vec4 tintAlpha;
      uniform float uTime;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float n = 0.0, weight = 0.5;
        for (int i = 0; i < 4; i++) {
          n += weight * noise(p);
          p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.03 + 7.1;
          weight *= 0.5;
        }
        return n;
      }
      void main() {
        vec2 p = vAcidPosition / 110.0;
        float t = uTime * 0.12;
        vec2 warp = vec2(fbm(p + vec2(t, -t * 0.7)), fbm(p + vec2(3.8 - t * 0.6, t)));
        float liquid = fbm(p * 1.8 + warp * 2.8 + vec2(t * 0.5, -t * 0.3));
        float ridges = pow(1.0 - abs(sin(liquid * 15.0 + warp.x * 3.0)), 10.0);
        vec3 color = tintAlpha.rgb * (0.48 + liquid * 0.95);
        color += tintAlpha.rgb * ridges * 0.25;
        // tintAlpha is premultiplied by the native Region shader's pre-render step.
        gl_FragColor = vec4(color, tintAlpha.a);
      }
    `;
  }
}
