// 1970s 35mm Sunrise Sky Dome + Directional Golden/Blue-Violet Atmospheric Haze + Pink Cloud Undersides
import * as THREE from 'three';

export function createSunriseSky(sunDir) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uTime: { value: 0 },
      uSkyBlue: { value: new THREE.Color('#7FA3CF') },      // Cool blue sky
      uSunOrange: { value: new THREE.Color('#F0A060') },    // Warm orange sunrise sun
      uCloudPink: { value: new THREE.Color('#E6B2AE') },    // Pink cloud undersides
      uHazeGold: { value: new THREE.Color('#F0B87C') },     // Golden haze toward sun
      uHazeViolet: { value: new THREE.Color('#7B88B4') },   // Blue-violet haze away from sun
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform vec3 uSkyBlue;
      uniform vec3 uSunOrange;
      uniform vec3 uCloudPink;
      uniform vec3 uHazeGold;
      uniform vec3 uHazeViolet;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.55;
        mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p = m * p * 2.05 + vec2(17.1, 31.7);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float y = clamp(d.y, -0.2, 1.0);
        float sunCos = dot(d, normalize(uSunDir));
        float sunSide = smoothstep(-0.35, 0.78, sunCos);

        // Directional horizon haze: golden toward the sun, blue-violet away from the sun
        vec3 horizonCol = mix(uHazeViolet, uHazeGold, sunSide);

        // Crisp cool sunrise blue sky #7FA3CF appearing cleanly above the golden/blue-violet horizon band
        float zenithMix = smoothstep(0.01, 0.34, y);
        vec3 skyTop = uSkyBlue * vec3(0.72, 0.88, 1.12);
        vec3 col = mix(horizonCol * 0.92, skyTop, zenithMix);

        // Warm sunrise solar glow near low sun (soft, never harsh digital clip)
        float glowWide = pow(max(sunCos, 0.0), 5.0) * smoothstep(-0.08, 0.25, y);
        float glowCore = pow(max(sunCos, 0.0), 38.0);
        col += uSunOrange * glowWide * 0.44;
        col += vec3(1.0, 0.78, 0.52) * glowCore * 0.58;

        // Sun disc at 5-10 deg elevation (warm orange #F0A060, gentle atmospheric limb)
        float sunDisc = smoothstep(0.99905, 0.99962, sunCos);
        col = mix(col, vec3(1.25, 0.82, 0.48), sunDisc);

        // Rich sunrise cloud bands with unmistakable PINK CLOUD UNDERSIDES (#E6B2AE) against cool blue sky (#7FA3CF)!
        if (y > 0.03) {
          vec2 uv = d.xz / (y + 0.22);
          vec2 drift = vec2(uTime * 0.0045, uTime * 0.0018);
          float c1 = fbm(uv * 1.35 + drift);
          float c2 = fbm(uv * 2.80 - drift * 0.7 + vec2(4.2, 9.1));
          float density = smoothstep(0.40, 0.70, c1 * 0.68 + c2 * 0.36);

          // Pink lit undersides (#E6B2AE) vs muted cool blue-grey cloud tops
          vec2 sunOff = normalize(uSunDir.xz) * 0.22;
          float cSun = fbm((uv + sunOff) * 1.35 + drift);
          float undersideLight = smoothstep(-0.18, 0.14, c1 - cSun + 0.11);

          vec3 cloudTop = vec3(0.42, 0.50, 0.66);
          vec3 cloudBelly = mix(uCloudPink, uSunOrange, 0.22 * sunSide);
          vec3 cloudCol = mix(cloudTop, cloudBelly, clamp(undersideLight * 1.25, 0.18, 1.0));

          float bandFade = smoothstep(0.03, 0.13, y) * smoothstep(0.85, 0.30, y);
          col = mix(col, cloudCol, density * bandFade * 0.88);
        }

        // Ground below horizon blends softly into valley haze
        if (y < 0.0) {
          col = mix(horizonCol, vec3(0.32, 0.34, 0.42), smoothstep(0.0, -0.18, y));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 32), mat);
  return { dome, material: mat };
}
