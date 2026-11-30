// Pria yang Membelah Gunung Sendirian Selama 22 Tahun (Dashrath Manjhi, 1960–1982)
// Style: 1970s 35mm Realism in a Detailed 3D World — Sunrise (Rocky 1976 / Garrett Brown Steadicam)
// Built on Lemo-Opuscar + Three.js r170 WebGL2 (deterministic window.render(t))
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { clamp, lerp, seg, eo, eio, ss } from '/core/lib.js';
import { createSunriseSky } from './sky.js';
import { createWorld, ascentX, ascentY, ASCENT_Z1, SUMMIT_Y } from './world.js';
import { createHero } from './hero.js';
import { Grade35mmShader } from './grade35mm.js';

// Exact zero-dead-air voiceover timings from audio/voiceover_manifest.json (46.96s total)
export const SCENES = [
  {
    id: 's01_hook',
    t0: 0.0,
    t1: 3.71,
    tag: 'GEHLAUR, INDIA · 1960–1982',
    chunks: [
      { f: 0.0, text: 'Pria miskin ini membelah gunung batu sendirian,' },
      { f: 0.50, text: 'hanya bermodalkan satu palu dan pahat!' },
    ],
  },
  {
    id: 's02_tragedi',
    t0: 3.71,
    t1: 9.99,
    tag: 'TRAGEDI 1959',
    chunks: [
      { f: 0.0, text: 'Dashrath Manjhi dari desa terpencil Gehlaur, India.' },
      { f: 0.48, text: 'Tahun 1959, istrinya terjatuh dari tebing curam ini.' },
    ],
  },
  {
    id: 's03_jarak',
    t0: 9.99,
    t1: 15.86,
    tag: '55 KM MEMUTAR BUKIT',
    chunks: [
      { f: 0.0, text: 'Bukit batu memutus jalan ke rumah sakit sejauh 55 km,' },
      { f: 0.52, text: 'istrinya wafat sebelum sempat tertolong.' },
    ],
  },
  {
    id: 's04_sumpah',
    t0: 15.86,
    t1: 21.14,
    tag: 'SUMPAH 1960',
    chunks: [
      { f: 0.0, text: 'Sejak 1960, dia bersumpah menaklukkan gunung itu' },
      { f: 0.50, text: 'agar tak ada lagi warga yang bernasib sama.' },
    ],
  },
  {
    id: 's05_ejekan',
    t0: 21.14,
    t1: 26.84,
    tag: 'DICAP ORANG GILA',
    chunks: [
      { f: 0.0, text: 'Awalnya seluruh desa mengejeknya gila.' },
      { f: 0.44, text: 'Namun setiap fajar, hantaman palunya tak pernah berhenti.' },
    ],
  },
  {
    id: 's06_22tahun',
    t0: 26.84,
    t1: 32.58,
    tag: '22 TAHUN TANPA HENTI',
    chunks: [
      { f: 0.0, text: '22 tahun berlalu tanpa bantuan pemerintah sedikit pun.' },
      { f: 0.48, text: 'Batu cadas perlahan berubah menjadi jalan nyata.' },
    ],
  },
  {
    id: 's07_puncak',
    t0: 32.58,
    t1: 38.50,
    tag: '1982 · 110 METER TERBELAH',
    chunks: [
      { f: 0.0, text: 'Tahun 1982, gunung resmi terbelah sepanjang 110 meter,' },
      { f: 0.52, text: 'lebar 9 meter, dan dalam hampir 8 meter!' },
    ],
  },
  {
    id: 's08_lembah',
    t0: 38.50,
    t1: 43.88,
    tag: '55 KM → 15 KM',
    chunks: [
      { f: 0.0, text: 'Jarak ke rumah sakit terpangkas dari 55 km' },
      { f: 0.50, text: 'menjadi hanya 15 km bagi ribuan warga.' },
    ],
  },
  {
    id: 's09_loop',
    t0: 43.88,
    t1: 46.96,
    tag: 'MANUSIA GUNUNG',
    chunks: [
      { f: 0.0, text: 'Sejarah mencatatnya sebagai Manusia Gunung,' },
      { f: 0.52, text: 'bukti nyata bagaimana...' },
    ],
  },
];

export const DUR = SCENES[SCENES.length - 1].t1;
export const EV = SCENES.map(s => ({ t: s.t0, id: s.id }));

const glCanvas = document.getElementById('gl');
const hudCanvas = document.getElementById('hud');
const hudCtx = hudCanvas.getContext('2d');

// Setup Three.js r170 WebGL2 renderer (strictly filmic, matte, fast & rock-solid on SwiftShader 4K!)
const renderer = new THREE.WebGLRenderer({
  canvas: glCanvas,
  antialias: false, // EffectComposer renders to offscreen RT anyway
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping; // Handled by our custom Kodak 1970s 35mm ShaderPass!
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const scene = new THREE.Scene();
// Soft sunrise valley atmospheric fog (blends distant hills into cool-golden haze)
scene.fog = new THREE.FogExp2(0x9a9db3, 0.0042);

const camera = new THREE.PerspectiveCamera(44, window.innerWidth / Math.max(1, window.innerHeight), 0.15, 360);

// SUNRISE LIGHTING RIG (Sun at 7.5° elevation, warm orange #F0A060, side/three-quarter front!)
// Azimuth East-Northeast (+X right, -Z slightly ahead) -> illuminates hero's side/three-quarter front,
// casts dramatic LONG ground shadows diagonally left-behind, ZERO full backlight!
const SUN_ELEV_RAD = THREE.MathUtils.degToRad(7.8);
const SUN_AZIM_RAD = THREE.MathUtils.degToRad(58); // right-front-side of ascent!
const sunDir = new THREE.Vector3(
  Math.cos(SUN_ELEV_RAD) * Math.sin(SUN_AZIM_RAD),
  Math.sin(SUN_ELEV_RAD),
  -Math.cos(SUN_ELEV_RAD) * Math.cos(SUN_AZIM_RAD)
).normalize();

// 1. Atmospheric Sunrise Sky Dome (#7FA3CF blue zenith, #E6B2AE pink cloud undersides, golden->blue-violet haze)
const sky = createSunriseSky(sunDir);
scene.add(sky.dome);

// 2. Primary Warm Orange Sunrise Key Light (#F0A060) casting crisp long ground shadows
const sunLight = new THREE.DirectionalLight(0xf0a060, 3.85);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 100;
sunLight.shadow.camera.left = -22;
sunLight.shadow.camera.right = 22;
sunLight.shadow.camera.top = 22;
sunLight.shadow.camera.bottom = -22;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.04;
scene.add(sunLight);
scene.add(sunLight.target);

// 3. Cool Blue Sunrise Sky Fill (#7FA3CF) + Warm Earth Bounce (ensures rich cool shadow detail, NO detail-less silhouettes!)
const hemiLight = new THREE.HemisphereLight(0x7fa3cf, 0x6b5645, 1.18);
scene.add(hemiLight);

// 4. Soft Pink/Sandstone Cliff Bounce from Left Canyon Wall (#E6B2AE)
const bounceLight = new THREE.DirectionalLight(0xe6b2ae, 0.58);
bounceLight.position.set(-22, 12, 10);
scene.add(bounceLight);

// Build detailed 3D world & articulated hero
const { dust } = createWorld(scene);
const hero = createHero();
scene.add(hero.root);

// EffectComposer with custom 1970s 35mm Kodak Filmic Grade Pass
let composer = null;
let gradePass = null;
let lastW = 0;
let lastH = 0;

function ensureSize() {
  const w = Math.max(2, window.innerWidth);
  const h = Math.max(2, window.innerHeight);
  if (w === lastW && h === lastH) return;
  lastW = w;
  lastH = h;
  // Cap internal WebGL2 software buffer to crisp 1080x1920 (CSS scales smoothly to 2160x3840 4K!)
  // while HUD cinema typography stays native 4K 2160x3840 — 4x faster on CPU SwiftShader with filmic 35mm sharpness!
  const glScale = Math.min(1, 1080 / w);
  const glW = Math.max(2, Math.round(w * glScale));
  const glH = Math.max(2, Math.round(h * glScale));
  renderer.setSize(glW, glH, false);
  hudCanvas.width = w;
  hudCanvas.height = h;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();

  const rt = new THREE.WebGLRenderTarget(glW, glH);
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  gradePass = new ShaderPass(Grade35mmShader);
  gradePass.uniforms.uRes.value.set(glW, glH);
  composer.addPass(gradePass);
}

// Compute hero world position & pose for any deterministic time t (0..46.96s)
function updateHeroAndCamera(t) {
  // Timeline architecture:
  // 0.00 - 15.86s : Low Steadicam following behind Dashrath climbing steps (Z: -2.5 -> -19.5)
  // 15.86 - 21.14s: Steadicam arcs to 3/4 front-side as Dashrath strikes sandstone cliff (Z: -19.5)
  // 21.14 - 34.80s: Low Steadicam back behind Dashrath climbing to the summit crest (Z: -19.5 -> -43.5)
  // 34.80 - 43.20s: 8.4s CONTINUOUS GARRETT BROWN SUMMIT ORBIT!
  //                 Circles around Dashrath -> reveals warm 3/4 lit face -> rises & pulls back wide
  //                 until the carved mountain pass & entire Gehlaur valley spread out below!
  // 43.20 - 46.96s: High sweeping sunrise panorama settling smoothly toward loop!

  let hz, mode = 'climb', strike = 0, triumph = 0, walkPhase = t * 5.2, heroYaw = 0;

  if (t < 15.86) {
    const u = t / 15.86;
    hz = lerp(-2.5, -19.5, u);
  } else if (t < 21.14) {
    hz = -19.5;
    mode = 'strike';
    strike = ((t - 15.86) * 0.95) % 1.0;
    heroYaw = 0.42; // turned slightly toward sunlit left cliff wall!
  } else if (t < 34.80) {
    const u = (t - 21.14) / (34.80 - 21.14);
    hz = lerp(-19.5, ASCENT_Z1 + 0.5, eio(u));
    walkPhase = (t - 5.28) * 5.4;
  } else {
    hz = ASCENT_Z1 + 0.5;
    mode = 'summit';
    // Turn hero slightly toward East-Northeast sunrise so 3/4 face is warmly lit (#F0A060)!
    triumph = eo(seg(t, 34.80, 38.20));
    heroYaw = lerp(0.0, -0.45, triumph);
  }

  const hx = ascentX(hz);
  const hy = ascentY(hz);
  hero.root.position.set(hx, hy, hz);
  hero.root.rotation.y = heroYaw;
  hero.setPose({ phase: walkPhase, mode, strike, triumph, time: t });

  // Follow hero with tight high-resolution sun shadow frustum so long ground shadows stay razor-sharp!
  sunLight.target.position.set(hx, hy + 0.8, hz);
  sunLight.position.copy(sunLight.target.position).addScaledVector(sunDir, 52);

  // GARRETT BROWN STEADICAM CAMERA CHOREOGRAPHY
  // Subtle organic human Steadicam breathing sway (gentle figure-8, never shaky handheld!)
  const swayX = Math.sin(t * 1.45) * 0.055 + Math.cos(t * 0.72) * 0.035;
  const swayY = Math.sin(t * 2.90) * 0.028;

  const camPos = new THREE.Vector3();
  const lookAt = new THREE.Vector3();

  if (t < 15.86) {
    // PHASE 1: Low Steadicam trailing behind hero up the sunlit stone steps!
    const u = t / 15.86;
    const dist = lerp(2.85, 2.35, ss(u));
    const sideOff = lerp(-0.55, -0.82, Math.sin(u * Math.PI)); // slightly left-behind so right-side sun & long shadows shine!
    const camZ = hz + dist;
    const camY = ascentY(Math.min(0, camZ)) + lerp(1.12, 0.92, ss(u)) + swayY;
    camPos.set(hx + sideOff + swayX, camY, camZ);
    lookAt.set(hx + 0.15, hy + 1.38, hz - 3.0);
  } else if (t < 21.14) {
    // PHASE 2: Steadicam glides cleanly around right-front-three-quarter to show hammer & chisel strike + warm lit face!
    const u = (t - 15.86) / (21.14 - 15.86);
    const k = Math.sin(u * Math.PI); // smooth glide out & back
    const ang = lerp(0.32, 1.92, eio(Math.min(1, u * 1.35)));
    const r = lerp(2.4, 2.55, k);
    camPos.set(
      hx + Math.sin(ang) * r + swayX,
      hy + lerp(1.05, 1.35, k) + swayY,
      hz + Math.cos(ang) * r
    );
    lookAt.set(hx, hy + 1.28, hz - 0.15);
  } else if (t < 34.80) {
    // PHASE 3: Low Steadicam back behind hero climbing the dramatic upper gorge toward the golden crest!
    const u = (t - 21.14) / (34.80 - 21.14);
    const settleBack = eo(Math.min(1, u * 4.5));
    const dist = lerp(2.45, 2.85, u);
    const sideOff = lerp(0.95, -0.58, settleBack);
    const camZ = hz + dist;
    const camY = Math.max(ascentY(Math.min(0, camZ)) + 0.95, hy - 0.15) + swayY;
    camPos.set(hx + sideOff + swayX, camY, camZ);
    lookAt.set(hx + 0.10, hy + 1.42 + u * 0.25, hz - 4.0);
  } else {
    // PHASE 4: ICONIC 8.4-SECOND CONTINUOUS GARRETT BROWN SUMMIT ORBIT (34.80s -> 43.20s) + PANORAMIC DRIFT!
    // Unbroken circle + rise + pull-back:
    //   u=0.00 (34.8s): behind hero at summit crest (ang = 0.0 rad, r = 2.8m, h = 1.2m)
    //   u=0.33 (37.6s): RIGHT AT FRONT-THREE-QUARTER (ang = +2.65 rad, r = 1.75m, h = 1.56m)
    //                   -> SHOWING HIS WARM #F0A060 THREE-QUARTER LIT FACE clearly!
    //   u=0.83 (41.8s): high rear-left panoramic orbit (ang = +5.75 rad, r = 10.5m, h = 5.4m)
    //                   -> Hero stands proud on summit crest in lower foreground + ENTIRE VALLEY & VILLAGE SPREAD BELOW!
    //   u=1.00 (43.2s..46.96s): grand elevated sunrise vista (r = 14.5m, h = 7.4m), sun entering frame -> subtle 35mm flare!
    const uOrbit = clamp((t - 34.80) / 8.40, 0, 1);
    const uTail = clamp((t - 43.20) / (DUR - 43.20), 0, 1);

    // Smooth responsive orbit sweep (blend linear + smoothstep so u=0.33 hits front face ang=2.65 cleanly!)
    const orbitProg = lerp(uOrbit, ss(uOrbit), 0.35);
    const ang = lerp(0.0, 6.10, orbitProg) + uTail * 0.18;

    // Close-in smoothly on lit face around u=0.33, then pull back dramatically into grand panorama!
    const pullK = eio(seg(uOrbit, 0.42, 1.0));
    const faceClose = Math.exp(-Math.pow((uOrbit - 0.33) / 0.16, 2)) * 1.10;
    const r = lerp(2.80, 13.5, pullK) - faceClose + uTail * 3.0;

    // Eye-level at lit face reveal (u=0.33), then cranes/rises smoothly up to +6.8m above summit!
    const riseK = eio(seg(uOrbit, 0.42, 1.0));
    const hOff = lerp(1.22, 6.8, riseK) + Math.exp(-Math.pow((uOrbit - 0.33) / 0.18, 2)) * 0.36 + uTail * 1.6;

    camPos.set(
      hx + Math.sin(ang) * r + swayX * (1 - pullK * 0.5),
      hy + hOff + swayY * (1 - pullK * 0.5),
      hz + Math.cos(ang) * r
    );

    // Keep hero's warm lit face framed cleanly at u=0.33, then tilt slightly forward over hero's crest
    // so BOTH hero on the sunlit stone crest AND the entire Gehlaur valley, road, village & pink sunrise sky fill the frame!
    const valleyReveal = eio(seg(uOrbit, 0.48, 1.0));
    lookAt.set(
      lerp(hx, hx + 6.5, valleyReveal),
      lerp(hy + 1.56, hy - 0.8, valleyReveal),
      lerp(hz, hz - 34.0, valleyReveal)
    );
  }

  camera.position.copy(camPos);
  camera.lookAt(lookAt);
  camera.updateMatrixWorld(true);

  // Compute exact sun screen projection for CONDITIONAL 1970s 35mm lens flare & ghosts (ONLY when sun is in frame!)
  const sunWorld = camera.position.clone().addScaledVector(sunDir, 220);
  const ndc = sunWorld.project(camera);
  const sx = ndc.x * 0.5 + 0.5;
  const sy = ndc.y * 0.5 + 0.5;
  // Sun is in frame ONLY when in front of camera (ndc.z < 1), inside viewport, and above canyon wall occlusion (summit orbit)!
  const inViewport =
    ndc.z < 1.0
      ? ss(clamp(1.0 - Math.max(Math.abs(ndc.x) - 0.72, Math.abs(ndc.y) - 0.72, 0) / 0.32))
      : 0.0;
  const aboveCanyon = ss(seg(t, 35.5, 38.0));
  const sunVisible = inViewport * aboveCanyon * 0.92;

  return { sx, sy, sunVisible };
}

// Tasteful 1970s Cinema Subtitle & Subtle Title Overlay inside YouTube Shorts Safe-Zone
function drawHud(t) {
  const W = hudCanvas.width;
  const H = hudCanvas.height;
  hudCtx.clearRect(0, 0, W, H);

  const tt = clamp(t, 0, DUR - 1e-4);
  let sc = SCENES[SCENES.length - 1];
  for (const s of SCENES) {
    if (tt >= s.t0 && tt < s.t1) {
      sc = s;
      break;
    }
  }
  const u = clamp((tt - sc.t0) / Math.max(0.001, sc.t1 - sc.t0));

  // Subtle 1970s documentary film location/year title card in safe-zone top (Y ~ 11.5%)
  const tagY = H * 0.112;
  hudCtx.save();
  hudCtx.font = `700 ${Math.round(W * 0.029)}px "IM Fell English", Georgia, serif`;
  hudCtx.textAlign = 'center';
  hudCtx.textBaseline = 'middle';
  hudCtx.letterSpacing = '3px';
  hudCtx.lineWidth = Math.max(3, W * 0.0042);
  hudCtx.strokeStyle = 'rgba(18, 26, 38, 0.78)';
  hudCtx.shadowColor = 'rgba(12, 18, 28, 0.92)';
  hudCtx.shadowBlur = Math.round(W * 0.015);
  hudCtx.shadowOffsetY = Math.round(W * 0.003);
  hudCtx.strokeText(sc.tag, W * 0.5, tagY);
  hudCtx.fillStyle = 'rgba(248, 238, 220, 0.96)';
  hudCtx.fillText(sc.tag, W * 0.5, tagY);

  // Subtle thin golden sunrise hairline rule under chapter tag
  const ruleW = W * 0.24;
  hudCtx.fillStyle = 'rgba(240, 160, 96, 0.78)';
  hudCtx.fillRect(W * 0.5 - ruleW * 0.5, tagY + W * 0.028, ruleW, Math.max(2, W * 0.0025));

  // Spoken subtitle chunk strictly inside YouTube Shorts safe-zone (Y ~ 74.5%, X left-safe 8..84%)
  let line = sc.chunks[0].text;
  for (const ch of sc.chunks) {
    if (u >= ch.f) line = ch.text;
  }

  const fontSize = Math.round(W * 0.044);
  hudCtx.font = `400 ${fontSize}px "Lilita One", Georgia, serif`;
  const maxW = W * 0.78;
  const words = line.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (hudCtx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);

  // Keep subtitle comfortably clear of hero's head in Shot 09 high panoramic vista (still inside Shorts safe-zone!)
  const yFrac = sc.id === 's09_loop' ? 0.61 : 0.742;
  const lineH = fontSize * 1.26;
  const baseY = H * yFrac - ((lines.length - 1) * lineH) * 0.5;

  hudCtx.textAlign = 'center';
  hudCtx.shadowColor = 'rgba(14, 20, 30, 0.92)';
  hudCtx.shadowBlur = Math.round(W * 0.018);
  hudCtx.shadowOffsetY = Math.round(W * 0.005);
  hudCtx.lineWidth = Math.max(3, W * 0.0055);
  hudCtx.strokeStyle = 'rgba(20, 28, 40, 0.85)';

  for (let i = 0; i < lines.length; i++) {
    const ly = baseY + i * lineH;
    hudCtx.strokeText(lines[i], W * 0.46, ly);
    hudCtx.fillStyle = '#F6ECDC'; // warm 35mm film-stock cream (never harsh pure digital white!)
    hudCtx.fillText(lines[i], W * 0.46, ly);
  }
  hudCtx.restore();
}

window.render = function render(t) {
  ensureSize();
  const tt = clamp(t, 0, DUR);
  sky.material.uniforms.uTime.value = tt;
  // Gentle sunrise breeze drifting quarry dust motes
  dust.position.x = Math.sin(tt * 0.35) * 0.4;
  dust.position.y = Math.cos(tt * 0.45) * 0.15;

  const { sx, sy, sunVisible } = updateHeroAndCamera(tt);

  gradePass.uniforms.uTime.value = tt;
  gradePass.uniforms.uSunScreen.value.set(sx, sy);
  gradePass.uniforms.uSunVisible.value = sunVisible;

  composer.render();
  drawHud(tt);
};

window.DUR = DUR;
window.EV = EV;

(async () => {
  try {
    await Promise.all([
      document.fonts.load('400 48px "Lilita One"'),
      document.fonts.load('400 32px "IM Fell English"'),
    ]);
    await document.fonts.ready;
  } catch {}
  ensureSize();
  // Do NOT block page load with heavy initial render; still.mjs / render_shard.mjs invokes window.render(t)
  window.READY = true;
})();
