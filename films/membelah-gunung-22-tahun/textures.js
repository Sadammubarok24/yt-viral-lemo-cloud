// Procedural 1970s Matte Photorealistic Textures (Albedo + Bump + Roughness)
// Strictly matte & weathered — ZERO plastic CG shine!
import * as THREE from 'three';
import { mulberry } from '/core/lib.js';

function makeCanvas(size = 512) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return { c, g: c.getContext('2d') };
}

function toTex(canvas, repeatX = 1, repeatY = 1, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// 1. Stratified Gehlaur Sandstone Cliff (albedo + bump)
export function makeSandstoneTextures(repX = 3, repY = 2) {
  const S = 512;
  const { c: ac, g: ag } = makeCanvas(S);
  const { c: bc, g: bg } = makeCanvas(S);
  const rng = mulberry(196001);

  ag.fillStyle = '#8b6f56';
  ag.fillRect(0, 0, S, S);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, S, S);

  // Horizontal sedimentary rock strata bands
  for (let y = 0; y < S; y += 6) {
    const tone = rng();
    const r = Math.round(112 + tone * 46);
    const gr = Math.round(88 + tone * 34);
    const bl = Math.round(68 + tone * 24);
    const h = 4 + rng() * 14;
    ag.fillStyle = `rgba(${r},${gr},${bl},0.55)`;
    ag.fillRect(0, y, S, h);

    const bv = Math.round(90 + tone * 85);
    bg.fillStyle = `rgba(${bv},${bv},${bv},0.65)`;
    bg.fillRect(0, y, S, h);
  }

  // Deep fractured bedding cracks & chisel scars
  for (let i = 0; i < 160; i++) {
    const y = rng() * S;
    const x = rng() * S;
    const len = 35 + rng() * 160;
    const tilt = (rng() - 0.5) * 14;
    ag.strokeStyle = rng() > 0.35 ? 'rgba(42,32,26,0.48)' : 'rgba(176,144,108,0.34)';
    ag.lineWidth = 1.2 + rng() * 3.0;
    ag.beginPath();
    ag.moveTo(x, y);
    ag.quadraticCurveTo(x + len * 0.5, y + tilt, x + len, y + (rng() - 0.5) * 8);
    ag.stroke();

    bg.strokeStyle = rng() > 0.35 ? 'rgba(18,18,18,0.75)' : 'rgba(225,225,225,0.45)';
    bg.lineWidth = ag.lineWidth * 1.2;
    bg.beginPath();
    bg.moveTo(x, y);
    bg.quadraticCurveTo(x + len * 0.5, y + tilt, x + len, y + (rng() - 0.5) * 8);
    bg.stroke();
  }

  // Fine sandstone mineral grit
  for (let i = 0; i < 6500; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const sz = 1 + rng() * 2.5;
    const light = rng() > 0.5;
    ag.fillStyle = light ? 'rgba(205,176,138,0.16)' : 'rgba(38,30,26,0.18)';
    ag.fillRect(x, y, sz, sz);
    bg.fillStyle = light ? 'rgba(220,220,220,0.22)' : 'rgba(30,30,30,0.25)';
    bg.fillRect(x, y, sz, sz);
  }

  return {
    map: toTex(ac, repX, repY, true),
    bumpMap: toTex(bc, repX, repY, false),
  };
}

// 2. Chiseled Stone Steps & Dusty Ascent Path
export function makeStoneStepTextures(repX = 2, repY = 4) {
  const S = 512;
  const { c: ac, g: ag } = makeCanvas(S);
  const { c: bc, g: bg } = makeCanvas(S);
  const rng = mulberry(196002);

  ag.fillStyle = '#947a60';
  ag.fillRect(0, 0, S, S);
  bg.fillStyle = '#7e7e7e';
  bg.fillRect(0, 0, S, S);

  // Subtle dusty ochre foot-worn center strip
  const grad = ag.createLinearGradient(0, 0, S, 0);
  grad.addColorStop(0, 'rgba(65,54,44,0.35)');
  grad.addColorStop(0.5, 'rgba(182,150,112,0.28)');
  grad.addColorStop(1, 'rgba(65,54,44,0.35)');
  ag.fillStyle = grad;
  ag.fillRect(0, 0, S, S);

  // Hand-chiseled hammer dents & stone block seams
  for (let i = 0; i < 450; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const rx = 6 + rng() * 24;
    const ry = 3 + rng() * 12;
    const dark = rng() > 0.45;
    ag.fillStyle = dark ? 'rgba(54,42,32,0.22)' : 'rgba(195,166,128,0.18)';
    ag.beginPath();
    ag.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ag.fill();
    bg.fillStyle = dark ? 'rgba(40,40,40,0.32)' : 'rgba(210,210,210,0.26)';
    bg.beginPath();
    bg.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    bg.fill();
  }

  // Grit & pebbles
  for (let i = 0; i < 5000; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const s = 1 + rng() * 2.2;
    ag.fillStyle = rng() > 0.5 ? 'rgba(218,192,156,0.18)' : 'rgba(46,38,30,0.20)';
    ag.fillRect(x, y, s, s);
    bg.fillStyle = rng() > 0.5 ? 'rgba(230,230,230,0.22)' : 'rgba(25,25,25,0.22)';
    bg.fillRect(x, y, s, s);
  }

  return {
    map: toTex(ac, repX, repY, true),
    bumpMap: toTex(bc, repX, repY, false),
  };
}

// 3. Sweeping Bihar Valley Terrain (patchwork terraced fields, ochre soil, dry olive grass)
export function makeValleyTextures(repX = 6, repY = 6) {
  const S = 512;
  const { c: ac, g: ag } = makeCanvas(S);
  const { c: bc, g: bg } = makeCanvas(S);
  const rng = mulberry(197603);

  ag.fillStyle = '#7e6c4f';
  ag.fillRect(0, 0, S, S);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, S, S);

  // Agricultural patchwork fields (muted sage, dry wheat ochre, dusty earth)
  const fieldColors = ['#696f49', '#7d7850', '#8d7552', '#5f6846', '#977d59', '#6e654b'];
  for (let i = 0; i < 48; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const w = 40 + rng() * 110;
    const h = 35 + rng() * 95;
    ag.fillStyle = fieldColors[Math.floor(rng() * fieldColors.length)];
    ag.globalAlpha = 0.65;
    ag.fillRect(x, y, w, h);
    // Thin earthen bund ridge
    ag.strokeStyle = 'rgba(56,46,36,0.45)';
    ag.lineWidth = 2;
    ag.strokeRect(x, y, w, h);
    bg.strokeStyle = 'rgba(220,220,220,0.5)';
    bg.lineWidth = 2;
    bg.strokeRect(x, y, w, h);
  }
  ag.globalAlpha = 1;

  for (let i = 0; i < 4000; i++) {
    const x = rng() * S;
    const y = rng() * S;
    ag.fillStyle = rng() > 0.5 ? 'rgba(190,165,120,0.14)' : 'rgba(42,38,30,0.16)';
    ag.fillRect(x, y, 2, 2);
  }

  return {
    map: toTex(ac, repX, repY, true),
    bumpMap: toTex(bc, repX, repY, false),
  };
}

// 4. Woven Khadi Cotton Cloth Texture (dusty off-white / terracotta shawl)
export function makeClothTextures(baseHex = '#cdc2ae', stainHex = '#8d755a') {
  const S = 256;
  const { c: ac, g: ag } = makeCanvas(S);
  const { c: bc, g: bg } = makeCanvas(S);
  const rng = mulberry(197604);

  ag.fillStyle = baseHex;
  ag.fillRect(0, 0, S, S);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, S, S);

  // Fine woven warp & weft threads
  for (let i = 0; i < S; i += 3) {
    ag.fillStyle = i % 6 === 0 ? 'rgba(45,38,30,0.08)' : 'rgba(255,248,236,0.08)';
    ag.fillRect(0, i, S, 1);
    ag.fillRect(i, 0, 1, S);
    bg.fillStyle = i % 6 === 0 ? 'rgba(40,40,40,0.22)' : 'rgba(215,215,215,0.22)';
    bg.fillRect(0, i, S, 1);
    bg.fillRect(i, 0, 1, S);
  }

  // Organic quarry dust smudges near edges
  for (let i = 0; i < 36; i++) {
    ag.fillStyle = stainHex;
    ag.globalAlpha = 0.08 + rng() * 0.12;
    ag.beginPath();
    ag.arc(rng() * S, rng() * S, 12 + rng() * 34, 0, Math.PI * 2);
    ag.fill();
  }
  ag.globalAlpha = 1;

  return {
    map: toTex(ac, 2, 2, true),
    bumpMap: toTex(bc, 2, 2, false),
  };
}

// 5. Detailed Sun-Weathered Hero Face Texture (for unmistakable warm-lit facial features on summit orbit!)
export function makeHeroFaceTexture() {
  const S = 512;
  const { c, g } = makeCanvas(S);
  const rng = mulberry(197605);

  // Warm sun-weathered South Asian matte skin tone
  g.fillStyle = '#9a6849';
  g.fillRect(0, 0, S, S);

  // Subtle organic skin variation & quarry dust
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = rng() > 0.5 ? 'rgba(180,126,90,0.10)' : 'rgba(72,44,28,0.10)';
    g.fillRect(rng() * S, rng() * S, 2.5, 2.5);
  }

  // Sphere UV: front of face is centered at u = 0.5 (x = 256), v = 0.5 (y = 256)
  // Dark hair cap at top & back
  g.fillStyle = '#221d1a';
  g.fillRect(0, 0, S, 172);
  g.beginPath();
  g.moveTo(0, 172);
  g.quadraticCurveTo(130, 185, 195, 165);
  g.quadraticCurveTo(256, 148, 317, 165);
  g.quadraticCurveTo(382, 185, 512, 172);
  g.lineTo(512, 340);
  g.lineTo(390, 315);
  g.lineTo(368, 235);
  g.lineTo(144, 235);
  g.lineTo(122, 315);
  g.lineTo(0, 340);
  g.closePath();
  g.fill();

  // Subtle weathered forehead lines
  g.strokeStyle = 'rgba(66,40,26,0.36)';
  g.lineWidth = 2.5;
  for (let k = 0; k < 2; k++) {
    g.beginPath();
    g.moveTo(212, 192 + k * 14);
    g.quadraticCurveTo(256, 186 + k * 14, 300, 192 + k * 14);
    g.stroke();
  }

  // Expressive determined eyebrows (slightly raised in quiet sunrise triumph)
  g.strokeStyle = '#1f1a17';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(206, 224);
  g.quadraticCurveTo(226, 214, 245, 222);
  g.stroke();
  g.beginPath();
  g.moveTo(267, 222);
  g.quadraticCurveTo(286, 214, 306, 224);
  g.stroke();

  // Eyes (warm dark irises + subtle specular life dot)
  for (const ex of [226, 286]) {
    g.fillStyle = '#ddd3c6';
    g.beginPath();
    g.ellipse(ex, 244, 13, 6.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#241812';
    g.beginPath();
    g.arc(ex, 244, 5.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f8e6ce';
    g.beginPath();
    g.arc(ex + 2, 242, 1.8, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#2c1e17';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(ex - 14, 243);
    g.quadraticCurveTo(ex, 235, ex + 14, 243);
    g.stroke();
  }

  // Nose bridge highlight & nostrils
  g.fillStyle = 'rgba(205,152,110,0.28)';
  g.fillRect(250, 238, 12, 46);
  g.fillStyle = 'rgba(54,32,20,0.48)';
  g.beginPath();
  g.ellipse(246, 288, 5, 3, 0, 0, Math.PI * 2);
  g.ellipse(266, 288, 5, 3, 0, 0, Math.PI * 2);
  g.fill();

  // Iconic Dashrath Manjhi weathered silver-streaked dark mustache!
  g.fillStyle = '#231e1b';
  g.beginPath();
  g.moveTo(256, 297);
  g.quadraticCurveTo(228, 294, 212, 314);
  g.quadraticCurveTo(234, 316, 256, 308);
  g.quadraticCurveTo(278, 316, 300, 314);
  g.quadraticCurveTo(284, 294, 256, 297);
  g.fill();
  // Subtle silver whiskers (22 years of toil!)
  g.strokeStyle = 'rgba(205,198,188,0.45)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    const mx = 224 + i * 8;
    g.beginPath();
    g.moveTo(mx, 300);
    g.lineTo(mx + (mx < 256 ? -4 : 4), 312);
    g.stroke();
  }

  // Subtle quiet triumphant smile below mustache
  g.strokeStyle = '#5a3222';
  g.lineWidth = 3.2;
  g.beginPath();
  g.moveTo(238, 322);
  g.quadraticCurveTo(256, 330, 274, 322);
  g.stroke();

  // Subtle cheekbone warmth & dust
  g.fillStyle = 'rgba(218,166,124,0.16)';
  g.beginPath();
  g.ellipse(212, 274, 20, 12, 0, 0, Math.PI * 2);
  g.ellipse(300, 274, 20, 12, 0, 0, Math.PI * 2);
  g.fill();

  return toTex(c, 1, 1, true);
}
