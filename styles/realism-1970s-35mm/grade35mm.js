// 1970s 35mm Kodak Filmic Grade ShaderPass:
// - Soft filmic highlight roll-off (nothing clipped!)
// - Cool shadows, warm highlights
// - Fine organic 35mm grain (±3%)
// - Conditional 35mm lens flare & subtle ghosts ONLY when the sun is actually inside the frame!
import * as THREE from 'three';

export const Grade35mmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0.0 },
    uRes: { value: new THREE.Vector2(1080, 1920) },
    uSunScreen: { value: new THREE.Vector2(0.5, 0.5) },
    uSunVisible: { value: 0.0 }, // 0.0 when sun is out of frame or occluded; >0 ONLY when sun is in frame!
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uRes;
    uniform vec2 uSunScreen;
    uniform float uSunVisible;

    // Deterministic high-frequency organic 35mm film grain hash
    float filmHash(vec2 p, float t) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031 + fract(t * 24.0) * 0.1731);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    // Soft Kodak 5247 / 2383 filmic shoulder roll-off in linear space (preserves highlights, never clips!)
    vec3 kodakFilmic(vec3 x) {
      x = max(x, 0.0);
      vec3 a = x * (2.51 * x + 0.03);
      vec3 b = x * (2.43 * x + 0.59) + 0.14;
      return clamp(a / b, 0.0, 0.96);
    }

    void main() {
      vec3 col = texture2D(tDiffuse, vUv).rgb;

      // 1. Conditional 35mm Lens Flare & Anamorphic Ghosts — ONLY when uSunVisible > 0 (sun in frame!)
      if (uSunVisible > 0.001) {
        vec2 aspect = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
        vec2 sunVec = (vUv - uSunScreen) * aspect;
        float distSun = length(sunVec);

        // Warm 1970s uncoated-glass veiling glare around sun
        float veil = exp(-distSun * 3.6) * 0.22 + exp(-distSun * 13.0) * 0.36;
        col += vec3(0.94, 0.63, 0.38) * veil * uSunVisible;

        // Subtle horizontal 35mm anamorphic streak
        float streak = exp(-abs(vUv.y - uSunScreen.y) * 52.0) * exp(-abs(vUv.x - uSunScreen.x) * 2.0);
        col += vec3(0.96, 0.72, 0.50) * streak * 0.22 * uSunVisible;

        // 3 faint optical ghost rings along the axis through screen center
        vec2 axis = vec2(0.5, 0.5) - uSunScreen;
        float g1 = smoothstep(0.11, 0.02, length((vUv - (uSunScreen + axis * 0.62)) * aspect));
        float g2 = smoothstep(0.06, 0.012, length((vUv - (uSunScreen + axis * 1.18)) * aspect));
        float g3 = smoothstep(0.14, 0.05, length((vUv - (uSunScreen + axis * 1.68)) * aspect));
        col += vec3(0.92, 0.68, 0.58) * g1 * 0.09 * uSunVisible;
        col += vec3(0.58, 0.74, 0.94) * g2 * 0.10 * uSunVisible;
        col += vec3(0.94, 0.62, 0.44) * g3 * 0.07 * uSunVisible;
      }

      // 2. Exposure + Kodak 35mm Filmic Tone Mapping + Linear-to-sRGB Gamma! (Nothing clipped!)
      col = kodakFilmic(col * 1.35);
      col = pow(col, vec3(1.0 / 2.2));

      // 3. 1970s Split-Tone Grade in display space: COOL SHADOWS, WARM HIGHLIGHTS
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float shadowW = smoothstep(0.48, 0.04, luma);
      float highW = smoothstep(0.46, 0.92, luma);

      // Cool blue-slate shadow lift (zero detail-less crushed black!)
      col = mix(col, col * vec3(0.86, 0.95, 1.12) + vec3(0.028, 0.044, 0.072), shadowW * 0.52);
      // Warm golden-orange highlight kiss (#F0A060 sunrise warmth)
      col = mix(col, col * vec3(1.06, 0.99, 0.88), highW * 0.44);

      // Organic 1970s film saturation restraint
      float l2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l2), col, 0.95);

      // 4. Gentle natural 35mm lens falloff
      vec2 vc = (vUv - 0.5) * vec2(1.08, 1.0);
      float vig = 1.0 - 0.18 * smoothstep(0.35, 0.96, length(vc));
      col *= vig;

      // 5. Fine organic 35mm film grain (±3% luminance-weighted silver halide)
      vec2 px = floor(vUv * uRes * 0.85);
      float n1 = filmHash(px, uTime) - 0.5;
      float n2 = filmHash(px + vec2(37.0, 19.0), uTime + 0.13) - 0.5;
      float grain = (n1 + n2) * 0.5;
      float grainMask = 0.55 + 0.45 * sin(clamp(l2, 0.0, 1.0) * 3.14159);
      col += vec3(grain * 0.056 * grainMask);

      gl_FragColor = vec4(clamp(col, 0.02, 0.965), 1.0);
    }
  `,
};
