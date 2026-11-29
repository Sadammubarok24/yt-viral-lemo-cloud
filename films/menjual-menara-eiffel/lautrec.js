// Lautrec Belle Époque Lithograph · 2D — Procedural Lithographic Drawing Engine
// Built for Lemo-Opuscar (uses /core/lib.js deterministic helpers; zero smooth gradients, zero halftone, zero Mucha halos)
import { clamp, lerp, mulberry, vnoise, TAU } from '/core/lib.js';

export const PAL = {
  paper: '#EFE3C3',
  paperWarm: '#E7D8B1',
  yellow: '#F1C232',
  yellowDark: '#BD8E18',
  orangeRed: '#E0602C',
  orangeRedDark: '#9A3815',
  olive: '#6E7036',
  oliveDark: '#42441E',
  black: '#1D1A16',
  teal: '#3A6466',
  tealDark: '#233F41',
  mauve: '#8E7A85',
  mauveDark: '#5B4B54',
  flesh: '#E9B493',      // orange-red thinned with cream paper
  fleshShadow: '#D78A63',
};

// Cached limestone-grained paper tile (subtle organic stone tooth, NO speckle)
let _paperTile = null;
export function getPaperPattern(ctx) {
  if (_paperTile) return ctx.createPattern(_paperTile, 'repeat');
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = PAL.paper;
  g.fillRect(0, 0, S, S);

  const rng = mulberry(189107);
  // Subtle warm limestone tooth via very faint low-contrast organic blotches
  for (let i = 0; i < 420; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const r = 1.5 + rng() * 5.5;
    g.fillStyle = rng() > 0.5 ? 'rgba(175, 152, 108, 0.055)' : 'rgba(255, 250, 236, 0.07)';
    g.beginPath();
    g.ellipse(x, y, r, r * (0.45 + rng() * 0.6), rng() * Math.PI, 0, TAU);
    g.fill();
  }
  // Faint horizontal paper fibre wisps
  g.strokeStyle = 'rgba(160, 138, 96, 0.05)';
  g.lineWidth = 0.8;
  for (let i = 0; i < 70; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const len = 10 + rng() * 28;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + len * 0.5, y + (rng() - 0.5) * 3, x + len, y + (rng() - 0.5) * 2);
    g.stroke();
  }
  _paperTile = c;
  return ctx.createPattern(_paperTile, 'repeat');
}

export function fillPaperGround(ctx, W, H) {
  ctx.fillStyle = PAL.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = getPaperPattern(ctx);
  ctx.fillRect(0, 0, W, H);
}

// Subdivide & wobble polygon edges deterministically for hand-pulled litho plates
export function wobblePoints(pts, seed = 1, amp = 3.0, segLen = 18, closed = true) {
  const out = [];
  const n = pts.length;
  const count = closed ? n : n - 1;
  for (let i = 0; i < count; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / segLen));
    const nx = dist > 1e-4 ? -dy / dist : 0;
    const ny = dist > 1e-4 ? dx / dist : 0;
    for (let s = 0; s < steps; s++) {
      const u = s / steps;
      const tNoise = i * 7.13 + u * steps * 0.65 + seed * 31.7;
      const w = (vnoise(tNoise) - 0.5) * 2.0 * amp;
      out.push([lerp(a[0], b[0], u) + nx * w, lerp(a[1], b[1], u) + ny * w]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

export function tracePoly(ctx, pts, closed = true) {
  if (!pts.length) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (closed) ctx.closePath();
}

// Flat colour plate with wobbly edges (NO smooth gradients!)
export function flatPlate(ctx, pts, color, opts = {}) {
  const { seed = 1, amp = 2.6, segLen = 18, regX = 0, regY = 0, alpha = 1 } = opts;
  const wpts = wobblePoints(pts, seed, amp, segLen, true);
  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.translate(regX, regY);
  tracePoly(ctx, wpts, true);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
  return wpts;
}

// Loaded brush outline: blunt start, swelling middle, split dry tail (~1/250 of frame width)
export function loadedBrushStroke(ctx, rawPts, opts = {}) {
  const {
    W = 1080,
    widthScale = 1.0,
    color = PAL.black,
    seed = 7,
    wobble = 1.4,
    closed = false,
    dryTail = true,
    splitCount = 3,
  } = opts;

  const baseW = (W / 250) * widthScale;
  const pts = wobblePoints(rawPts, seed, wobble, 14, closed);
  if (pts.length < 2) return;
  if (closed) pts.push(pts[0]);

  // Compute cumulative arc length
  const lens = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(total);
  }
  if (total < 1) return;

  const left = [];
  const right = [];
  const mainEndIdx = dryTail ? Math.max(2, Math.floor(pts.length * 0.84)) : pts.length;

  for (let i = 0; i < mainEndIdx; i++) {
    const u = lens[i] / total;
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const tx = next[0] - prev[0];
    const ty = next[1] - prev[1];
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;

    // Blunt start (0..0.07), swelling middle (0.12..0.72), tapering into split dry tail (0.72..1.0)
    let profile;
    if (u < 0.06) {
      profile = lerp(0.88, 1.05, u / 0.06); // blunt loaded entry
    } else if (u < 0.68) {
      profile = 1.05 + 0.48 * Math.sin(((u - 0.06) / 0.62) * Math.PI); // swelling belly
    } else {
      const k = clamp((u - 0.68) / 0.32);
      profile = lerp(1.05, dryTail ? 0.36 : 0.72, k);
    }
    const ripple = 0.88 + 0.24 * vnoise(i * 0.7 + seed * 11.3);
    const halfW = baseW * 0.5 * profile * ripple;

    left.push([pts[i][0] + nx * halfW, pts[i][1] + ny * halfW]);
    right.push([pts[i][0] - nx * halfW, pts[i][1] - ny * halfW]);
  }

  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < left.length; i++) ctx.lineTo(left[i][0], left[i][1]);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  ctx.fill();

  // Split dry tail filaments (2-3 broken bristles tapering out)
  if (dryTail && mainEndIdx < pts.length) {
    const rng = mulberry(seed * 997 + 17);
    ctx.strokeStyle = color;
    ctx.lineCap = 'butt';
    for (let b = 0; b < splitCount; b++) {
      const lane = (b / Math.max(1, splitCount - 1) - 0.5) * baseW * 0.85;
      const bStart = Math.max(0, mainEndIdx - 2);
      const bEnd = pts.length - Math.floor(rng() * Math.max(1, (pts.length - mainEndIdx) * 0.45));
      ctx.lineWidth = Math.max(0.9, baseW * (0.18 + rng() * 0.14));
      ctx.beginPath();
      let drawing = false;
      for (let i = bStart; i < bEnd; i++) {
        const prev = pts[Math.max(0, i - 1)];
        const next = pts[Math.min(pts.length - 1, i + 1)];
        const tx = next[0] - prev[0];
        const ty = next[1] - prev[1];
        const tl = Math.hypot(tx, ty) || 1;
        const nx = -ty / tl;
        const ny = tx / tl;
        const spread = 1 + ((i - bStart) / Math.max(1, bEnd - bStart)) * 0.7;
        const px = pts[i][0] + nx * lane * spread;
        const py = pts[i][1] + ny * lane * spread;
        const skip = rng() < 0.18 && i > bStart + 1;
        if (!drawing || skip) {
          ctx.moveTo(px, py);
          drawing = !skip;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Helper: flat colour plate + loaded brush outline (core Lautrec building block)
export function lithoShape(ctx, pts, fillColor, opts = {}) {
  const {
    W = 1080,
    seed = 1,
    amp = 2.4,
    outline = true,
    outlineColor = PAL.black,
    widthScale = 1.0,
    regX = 1.2,
    regY = 0.8,
    dryTail = true,
  } = opts;
  flatPlate(ctx, pts, fillColor, { seed, amp, regX, regY });
  if (outline) {
    loadedBrushStroke(ctx, pts, { W, widthScale, color: outlineColor, seed: seed + 19, wobble: amp * 0.55, closed: true, dryTail });
  }
}

// Crachis spatter: ONLY on shadow sides, cast shadows & glows!
// 1-3 px organic dots at 1920x1080 (scaled with W), sparse, strictly localized (<15% frame total)
export function crachisSpatter(ctx, zone, color, opts = {}) {
  const {
    W = 1080,
    count = 140,
    seed = 42,
    bias = 'center', // 'center' | 'edge-left' | 'edge-right' | 'bottom' | 'radial'
    clipPts = null,
    alpha = 0.82,
  } = opts;
  const rng = mulberry(seed);
  const scale = W / 1080; // ~1-3px at 1080 width
  ctx.save();
  if (clipPts) {
    tracePoly(ctx, clipPts, true);
    ctx.clip();
  }
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;

  const { x, y, w, h } = zone;
  for (let i = 0; i < count; i++) {
    let u = rng();
    let v = rng();
    if (bias === 'edge-right') u = 1 - Math.pow(rng(), 2.1);
    else if (bias === 'edge-left') u = Math.pow(rng(), 2.1);
    else if (bias === 'bottom') v = 1 - Math.pow(rng(), 2.0);
    else if (bias === 'radial') {
      const ang = rng() * TAU;
      const rad = Math.pow(rng(), 0.75) * 0.5;
      u = 0.5 + Math.cos(ang) * rad;
      v = 0.5 + Math.sin(ang) * rad;
    }
    const px = x + u * w;
    const py = y + v * h;
    const r = (0.75 + rng() * 1.45) * scale; // 1.5 - 4.4 px diameter -> ~1-3 px radius-ish dots
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * (0.65 + rng() * 0.65), rng() * Math.PI, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// Grouped dry-brush streaks for large flat surfaces (walls, coats, skies, smoke)
export function dryBrushStreaks(ctx, x, y, len, angle, color, opts = {}) {
  const {
    W = 1080,
    lines = 7,
    spread = 36,
    seed = 101,
    alpha = 0.34,
    thickness = 1.0,
  } = opts;
  const rng = mulberry(seed);
  const scale = W / 1080;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'butt';

  for (let i = 0; i < lines; i++) {
    const oy = (i / Math.max(1, lines - 1) - 0.5) * spread + (rng() - 0.5) * 4 * scale;
    const startX = (rng() - 0.5) * len * 0.18;
    const endX = len * (0.72 + rng() * 0.32);
    const curve = (rng() - 0.5) * 14 * scale;
    ctx.lineWidth = (1.6 + rng() * 2.6) * scale * thickness;
    // Draw in 2-4 broken bristle dashes so it looks like dry litho crayon/brush
    const segs = 2 + Math.floor(rng() * 3);
    for (let s = 0; s < segs; s++) {
      const u0 = s / segs + rng() * 0.04;
      const u1 = Math.min(1, (s + 0.72 + rng() * 0.24) / segs);
      const x0 = lerp(startX, endX, u0);
      const x1 = lerp(startX, endX, u1);
      const xm = (x0 + x1) * 0.5;
      const ym = oy + Math.sin(u0 * Math.PI) * curve;
      ctx.beginPath();
      ctx.moveTo(x0, oy + Math.sin(u0 * Math.PI) * curve * 0.5);
      ctx.quadraticCurveTo(xm, ym, x1, oy + Math.sin(u1 * Math.PI) * curve * 0.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Helper: build an ellipse polygon
export function ellipsePts(cx, cy, rx, ry, n = 20, rot = 0) {
  const pts = [];
  const cr = Math.cos(rot), sr = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const lx = Math.cos(a) * rx;
    const ly = Math.sin(a) * ry;
    pts.push([cx + lx * cr - ly * sr, cy + lx * sr + ly * cr]);
  }
  return pts;
}

export function rectPts(x, y, w, h) {
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
}

// Iconic Lautrec Eiffel Tower Silhouette + Open Iron Lattice (pure flat plates + loaded brush!)
export function drawEiffelTower(ctx, cx, baseY, height, opts = {}) {
  const {
    W = 1080,
    color = PAL.black,
    accentColor = null,
    seed = 50,
    scaleX = 1.0,
  } = opts;
  const hw = height * 0.22 * scaleX;

  // Outer silhouette curve points (left & right swept legs)
  const leftEdge = [
    [cx - hw * 0.045, baseY - height],
    [cx - hw * 0.06, baseY - height * 0.84],
    [cx - hw * 0.14, baseY - height * 0.56],
    [cx - hw * 0.34, baseY - height * 0.30],
    [cx - hw * 0.72, baseY - height * 0.10],
    [cx - hw, baseY],
  ];
  const rightEdge = leftEdge.map(([x, y]) => [2 * cx - x, y]).reverse();

  // Base arch cutout polygon (left leg, arch, right leg)
  const archW = hw * 0.54;
  const archH = height * 0.16;
  const poly = [
    ...leftEdge,
    [cx - hw * 0.58, baseY],
    [cx - archW * 0.82, baseY - archH * 0.58],
    [cx - archW * 0.42, baseY - archH * 0.94],
    [cx, baseY - archH],
    [cx + archW * 0.42, baseY - archH * 0.94],
    [cx + archW * 0.82, baseY - archH * 0.58],
    [cx + hw * 0.58, baseY],
    ...rightEdge,
  ];

  flatPlate(ctx, poly, color, { seed, amp: 2.2, segLen: 16 });
  loadedBrushStroke(ctx, leftEdge, { W, color, widthScale: 1.15, seed: seed + 3, dryTail: false });
  loadedBrushStroke(ctx, rightEdge.slice().reverse(), { W, color, widthScale: 1.15, seed: seed + 9, dryTail: false });

  // Cutout sky windows inside upper & mid tower (paper/accent knockouts to read as iron lattice!)
  const holeColor = accentColor || PAL.paper;
  const win1 = [
    [cx - hw * 0.36, baseY - height * 0.25],
    [cx + hw * 0.36, baseY - height * 0.25],
    [cx + hw * 0.20, baseY - height * 0.44],
    [cx - hw * 0.20, baseY - height * 0.44],
  ];
  const win2 = [
    [cx - hw * 0.12, baseY - height * 0.49],
    [cx + hw * 0.12, baseY - height * 0.49],
    [cx + hw * 0.055, baseY - height * 0.76],
    [cx - hw * 0.055, baseY - height * 0.76],
  ];
  flatPlate(ctx, win1, holeColor, { seed: seed + 15, amp: 1.6 });
  flatPlate(ctx, win2, holeColor, { seed: seed + 21, amp: 1.4 });

  // Observation decks (1st & 2nd floor iron galleries)
  const d1 = rectPts(cx - hw * 0.52, baseY - height * 0.28, hw * 1.04, height * 0.036);
  const d2 = rectPts(cx - hw * 0.28, baseY - height * 0.49, hw * 0.56, height * 0.030);
  const d3 = rectPts(cx - hw * 0.09, baseY - height * 0.86, hw * 0.18, height * 0.024);
  flatPlate(ctx, d1, color, { seed: seed + 27, amp: 1.5 });
  flatPlate(ctx, d2, color, { seed: seed + 31, amp: 1.5 });
  flatPlate(ctx, d3, color, { seed: seed + 35, amp: 1.2 });

  // Cross-bracing lattice strokes inside windows
  const braces = [
    [[cx - hw * 0.32, baseY - height * 0.25], [cx + hw * 0.18, baseY - height * 0.44]],
    [[cx + hw * 0.32, baseY - height * 0.25], [cx - hw * 0.18, baseY - height * 0.44]],
    [[cx - hw * 0.10, baseY - height * 0.49], [cx + hw * 0.06, baseY - height * 0.64]],
    [[cx + hw * 0.10, baseY - height * 0.49], [cx - hw * 0.06, baseY - height * 0.64]],
    [[cx - hw * 0.06, baseY - height * 0.64], [cx + hw * 0.04, baseY - height * 0.76]],
    [[cx + hw * 0.06, baseY - height * 0.64], [cx - hw * 0.04, baseY - height * 0.76]],
    // Spire antenna
    [[cx, baseY - height], [cx, baseY - height * 1.07]],
  ];
  for (let i = 0; i < braces.length; i++) {
    loadedBrushStroke(ctx, braces[i], { W, color, widthScale: 0.65, seed: seed + 40 + i, dryTail: false });
  }
}

// Expressive Toulouse-Lautrec Caricatured Profile Figure (grounded to bottom edge when large foreground!)
export function drawLautrecCharacter(ctx, x, y, scale, opts = {}) {
  const {
    W = 1080,
    facing = -1,            // -1 faces left, +1 faces right
    coatColor = PAL.black,
    scarfColor = PAL.orangeRed,
    hatType = 'tophat',     // 'tophat' | 'bowler' | 'none'
    hatColor = PAL.black,
    hatBand = PAL.orangeRed,
    fleshColor = PAL.flesh,
    expression = 'sly',     // 'sly' | 'worried' | 'shocked' | 'smug' | 'despair'
    monocle = false,
    mustache = true,
    silhouetteOnly = false,
    seed = 200,
    gesture = 'none',       // 'none' | 'stamp' | 'palm' | 'point' | 'sweat' | 'tiphat'
    anim = 0,               // subtle phase 0..1
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);

  // Coat & shoulders (sweeping Belle Époque cape/overcoat grounded deep past frame bottom!)
  const coatPts = [
    [-225, 760],
    [-195, 360],
    [-168, 185],
    [-108, 92],
    [-20, 66],
    [32, 68],
    [96, 112],
    [152, 240],
    [188, 440],
    [220, 760],
  ];
  flatPlate(ctx, coatPts, coatColor, { seed: seed + 1, amp: 3.2 });
  if (!silhouetteOnly) {
    // Grouped dry-brush streaks across coat fabric
    dryBrushStreaks(ctx, -115, 250, 260, 1.42, coatColor === PAL.black ? PAL.oliveDark : PAL.black, {
      W,
      lines: 8,
      spread: 78,
      seed: seed + 2,
      alpha: 0.36,
    });
    // Flat cast shadow side + sparse crachis on coat shadow edge
    const coatShad = [[-195, 360], [-168, 185], [-108, 92], [-45, 95], [-92, 340], [-115, 760], [-225, 760]];
    crachisSpatter(ctx, { x: -220, y: 100, w: 185, h: 640 }, PAL.black, {
      W,
      count: 68,
      seed: seed + 4,
      bias: 'edge-left',
      clipPts: coatShad,
      alpha: 0.55,
    });
    // Tailored Belle Époque lapel stroke (visible blunt start -> swelling middle -> split dry tail!)
    loadedBrushStroke(ctx, [[-12, 108], [32, 185], [10, 295]], {
      W,
      color: coatColor === PAL.black ? PAL.olive : PAL.black,
      widthScale: 0.9 / Math.max(0.6, Math.sqrt(scale)),
      seed: seed + 40,
      dryTail: true,
    });
  }
  loadedBrushStroke(ctx, coatPts, { W, color: PAL.black, widthScale: 1.2 / Math.max(0.55, Math.sqrt(scale)), seed: seed + 3, closed: false });

  // Starched wing collar & sculpted cravat/scarf
  if (!silhouetteOnly) {
    const collar = [[-42, 76], [28, 56], [48, 86], [42, 106], [-24, 114]];
    lithoShape(ctx, collar, PAL.paper, { W, seed: seed + 5, widthScale: 0.82 / Math.max(0.6, Math.sqrt(scale)) });
    const tie = [[10, 96], [46, 112], [62, 162], [44, 248], [6, 224], [-6, 152], [-2, 112]];
    lithoShape(ctx, tie, scarfColor, { W, seed: seed + 6, widthScale: 0.88 / Math.max(0.6, Math.sqrt(scale)) });
    // Cravat knot crease
    loadedBrushStroke(ctx, [[12, 118], [38, 128]], { W, color: PAL.black, widthScale: 0.55, seed: seed + 7, dryTail: false });
  }

  // Head & sculpted Toulouse-Lautrec caricatured profile (organic curved jawline & aquiline nose)
  const headBob = Math.sin(anim * TAU) * 2.5;
  ctx.save();
  ctx.translate(0, headBob);

  const headPts = [
    [-56, 58],      // back of neck
    [-74, 4],       // occiput lower
    [-76, -42],     // occiput upper
    [-58, -92],     // crown back
    [-6, -108],     // crown top
    [34, -96],      // forehead upper
    [58, -64],      // brow ridge
    [55, -44],      // nose bridge dip
    [82, -28],      // aquiline ridge
    [102, -12],     // caricatured nose tip
    [78, 2],        // nostril underside
    [66, 6],        // philtrum top
    [75, 18],       // upper lip curve
    [62, 29],       // mouth crease
    [71, 41],       // lower lip
    [68, 54],       // chin curve
    [46, 69],       // chin underside
    [12, 77],       // jaw corner
    [-34, 72],      // throat
  ];

  const faceFill = silhouetteOnly ? coatColor : fleshColor;
  flatPlate(ctx, headPts, faceFill, { seed: seed + 10, amp: 1.5, segLen: 12 });

  if (!silhouetteOnly) {
    // Flat shadow plate on cheek/jaw underside + localized crachis (spatter ONLY on shadow side!)
    const cheekShadow = [[-66, -14], [-18, -22], [12, 18], [26, 64], [-34, 72], [-56, 58]];
    flatPlate(ctx, cheekShadow, PAL.fleshShadow, { seed: seed + 11, amp: 1.4, alpha: 0.72 });
    crachisSpatter(ctx, { x: -72, y: -25, w: 96, h: 102 }, PAL.orangeRedDark, {
      W,
      count: 46,
      seed: seed + 12,
      bias: 'edge-left',
      clipPts: cheekShadow,
      alpha: 0.62,
    });

    // Hair & sideburn sculpted in litho black
    const hairPts = [[-78, -18], [-74, -92], [-6, -110], [32, -96], [24, -76], [-18, -66], [-32, -24], [-48, -6]];
    flatPlate(ctx, hairPts, PAL.black, { seed: seed + 13, amp: 1.8 });
    // Organic curved calligraphic ear (C-curve, never a square bracket!)
    loadedBrushStroke(
      ctx,
      [[-36, -14], [-22, -20], [-14, -4], [-19, 14], [-34, 15]],
      { W, color: PAL.black, widthScale: 0.68 / Math.max(0.6, Math.sqrt(scale)), seed: seed + 14, dryTail: true }
    );
  }

  // Master loaded-brush profile outline
  loadedBrushStroke(ctx, headPts, { W, color: PAL.black, widthScale: 1.12 / Math.max(0.6, Math.sqrt(scale)), seed: seed + 15, closed: false });

  if (!silhouetteOnly) {
    // Eye & expressive eyebrow (careful with brow angle: worried vs sly!)
    const eyeX = 40, eyeY = -44;
    if (expression === 'despair') {
      loadedBrushStroke(ctx, [[26, -42], [52, -38]], { W, color: PAL.black, widthScale: 0.75, seed: seed + 16, dryTail: false });
      loadedBrushStroke(ctx, [[22, -64], [54, -52]], { W, color: PAL.black, widthScale: 0.9, seed: seed + 17 });
    } else {
      const eyeWhite = ellipsePts(eyeX, eyeY, 13, expression === 'shocked' ? 11 : 7, 12);
      flatPlate(ctx, eyeWhite, PAL.paper, { seed: seed + 16, amp: 0.8 });
      const pupil = ellipsePts(eyeX + 5, eyeY + (expression === 'sly' ? -1 : 1), 4.5, 4.5, 10);
      flatPlate(ctx, pupil, PAL.black, { seed: seed + 17, amp: 0.4 });
      loadedBrushStroke(ctx, [[25, -49], [42, -52], [56, -45]], { W, color: PAL.black, widthScale: 0.7, seed: seed + 18, dryTail: false });
      // Eyebrow shapes
      if (expression === 'sly' || expression === 'smug') {
        loadedBrushStroke(ctx, [[20, -64], [44, -68], [62, -58]], { W, color: PAL.black, widthScale: 0.95, seed: seed + 19 });
      } else if (expression === 'worried') {
        loadedBrushStroke(ctx, [[20, -56], [42, -68], [58, -66]], { W, color: PAL.black, widthScale: 0.9, seed: seed + 19 });
      } else if (expression === 'shocked') {
        loadedBrushStroke(ctx, [[22, -74], [44, -80], [62, -70]], { W, color: PAL.black, widthScale: 0.95, seed: seed + 19 });
      }
    }

    // Monocle (Victor Lustig's signature con-artist gleam!)
    if (monocle) {
      const ring = ellipsePts(44, -43, 18, 18, 16);
      flatPlate(ctx, ring, PAL.yellow, { seed: seed + 22, amp: 0.6, alpha: 0.34 });
      loadedBrushStroke(ctx, ring, { W, color: PAL.black, widthScale: 0.55, seed: seed + 23, closed: true, dryTail: false });
      // Hanging monocle cord
      loadedBrushStroke(ctx, [[34, -26], [20, 32], [10, 92]], { W, color: PAL.black, widthScale: 0.38, seed: seed + 24, dryTail: false });
    }

    // Handlebar Belle Époque mustache
    if (mustache) {
      const stache = [[32, 16], [56, 8], [88, 16], [100, 6], [84, 28], [52, 24], [24, 26]];
      flatPlate(ctx, stache, PAL.black, { seed: seed + 25, amp: 1.2 });
    }

    // Mouth expression
    if (expression === 'sly' || expression === 'smug') {
      loadedBrushStroke(ctx, [[40, 36], [56, 34], [66, 26]], { W, color: PAL.black, widthScale: 0.65, seed: seed + 26, dryTail: false });
    } else if (expression === 'worried' || expression === 'despair') {
      loadedBrushStroke(ctx, [[40, 40], [54, 34], [66, 42]], { W, color: PAL.black, widthScale: 0.7, seed: seed + 26, dryTail: false });
    } else if (expression === 'shocked') {
      const oMouth = ellipsePts(56, 36, 9, 13, 12);
      flatPlate(ctx, oMouth, PAL.black, { seed: seed + 26, amp: 0.8 });
    }

    // Sweat drop if worried
    if (gesture === 'sweat') {
      const swY = -58 + (anim * 18);
      const drop = [[8, swY], [16, swY + 18], [8, swY + 26], [0, swY + 18]];
      lithoShape(ctx, drop, PAL.teal, { W, seed: seed + 28, widthScale: 0.55, dryTail: false });
    }
  }

  // Hat (Silk Top Hat or Bowler Hat)
  if (hatType === 'tophat') {
    const tipRot = gesture === 'tiphat' ? -0.18 - Math.sin(anim * Math.PI) * 0.14 : -0.06;
    ctx.save();
    ctx.translate(-8, -96);
    ctx.rotate(tipRot);
    const crown = [[-66, 0], [-78, -138], [62, -144], [58, -4]];
    const band = [[-66, -24], [58, -28], [58, -4], [-66, 0]];
    const brim = [[-102, 8], [-76, -8], [78, -12], [110, 4], [76, 16], [-74, 18]];
    flatPlate(ctx, crown, hatColor, { seed: seed + 30, amp: 2.2 });
    if (!silhouetteOnly) {
      flatPlate(ctx, band, hatBand, { seed: seed + 31, amp: 1.2 });
      dryBrushStreaks(ctx, -45, -75, 85, -1.5, PAL.paper, { W, lines: 5, spread: 24, seed: seed + 32, alpha: 0.18 });
    }
    flatPlate(ctx, brim, hatColor, { seed: seed + 33, amp: 2.0 });
    loadedBrushStroke(ctx, crown, { W, color: PAL.black, widthScale: 1.05 / Math.max(0.6, Math.sqrt(scale)), seed: seed + 34, closed: false });
    loadedBrushStroke(ctx, brim, { W, color: PAL.black, widthScale: 0.95 / Math.max(0.6, Math.sqrt(scale)), seed: seed + 35, closed: true, dryTail: false });
    ctx.restore();
  } else if (hatType === 'bowler') {
    ctx.save();
    ctx.translate(-6, -92);
    ctx.rotate(-0.04);
    const dome = ellipsePts(-4, -22, 68, 54, 18);
    const brim = [[-94, 8], [94, 4], [84, 18], [-86, 20]];
    flatPlate(ctx, dome, hatColor, { seed: seed + 36, amp: 2.0 });
    flatPlate(ctx, brim, hatColor, { seed: seed + 37, amp: 1.8 });
    loadedBrushStroke(ctx, brim, { W, color: PAL.black, widthScale: 0.9, seed: seed + 38, closed: true, dryTail: false });
    ctx.restore();
  }

  ctx.restore(); // end headBob

  // Gesturing gloved hand (classic Lautrec foreground theatrical accent!)
  if (gesture === 'palm' || gesture === 'point' || gesture === 'stamp') {
    ctx.save();
    const gBob = Math.sin(anim * TAU) * 6;
    ctx.translate(105, 130 + gBob);
    const sleeve = [[-75, 75], [10, 15], [32, 48], [-52, 110]];
    flatPlate(ctx, sleeve, coatColor, { seed: seed + 50, amp: 2.0 });
    const cuff = [[0, 10], [26, -6], [42, 22], [16, 40]];
    if (!silhouetteOnly) flatPlate(ctx, cuff, PAL.paper, { seed: seed + 51, amp: 1.2 });
    const hand = gesture === 'palm'
      ? [[26, 12], [68, -2], [96, 6], [88, 22], [58, 32], [22, 30]]
      : [[22, 6], [74, -20], [106, -14], [74, 6], [56, 28], [18, 26]];
    lithoShape(ctx, hand, silhouetteOnly ? coatColor : PAL.yellow, {
      W,
      seed: seed + 52,
      widthScale: 0.85 / Math.max(0.6, Math.sqrt(scale)),
    });
    ctx.restore();
  }

  ctx.restore();
}

// Parisian Gaslight Disc + Sparse Crachis Glow (flat disc, NO radial gradient!)
export function drawGaslight(ctx, x, y, r, opts = {}) {
  const { W = 1080, seed = 77, coreColor = PAL.paper, glowColor = PAL.yellow, crachisColor = PAL.yellowDark } = opts;
  const outer = ellipsePts(x, y, r, r, 22);
  const inner = ellipsePts(x, y, r * 0.46, r * 0.46, 16);
  flatPlate(ctx, outer, glowColor, { seed, amp: 2.2 });
  crachisSpatter(ctx, { x: x - r * 1.15, y: y - r * 1.15, w: r * 2.3, h: r * 2.3 }, crachisColor, {
    W,
    count: 68,
    seed: seed + 5,
    bias: 'radial',
    alpha: 0.65,
  });
  flatPlate(ctx, inner, coreColor, { seed: seed + 11, amp: 1.2 });
}

// Belle Époque Lithograph Poster Title Banner (safe-zone Y: 195..310)
export function drawPosterBanner(ctx, W, text, subtag, opts = {}) {
  const { seed = 900, accent = PAL.orangeRed, y = 215 } = opts;
  const padX = W * 0.08;
  const bw = W * 0.84;
  const bh = W * 0.115;

  // Flat wobbly cream/black double-rule header plate
  const plate = rectPts(padX, y, bw, bh);
  flatPlate(ctx, plate, PAL.paper, { seed, amp: 2.4, regX: 2, regY: 2 });
  loadedBrushStroke(ctx, plate, { W, color: PAL.black, widthScale: 1.05, seed: seed + 1, closed: true, dryTail: false });

  // Accent corner tab
  if (subtag) {
    const tagW = Math.min(bw * 0.46, W * 0.36);
    const tagH = bh * 0.34;
    const tagPlate = rectPts(padX + 18, y - tagH * 0.55, tagW, tagH);
    flatPlate(ctx, tagPlate, accent, { seed: seed + 2, amp: 1.6 });
    loadedBrushStroke(ctx, tagPlate, { W, color: PAL.black, widthScale: 0.7, seed: seed + 3, closed: true, dryTail: false });

    ctx.save();
    ctx.fillStyle = PAL.paper;
    ctx.font = `700 ${Math.round(W * 0.023)}px "IM Fell English", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subtag.toUpperCase(), padX + 18 + tagW * 0.5, y - tagH * 0.55 + tagH * 0.52);
    ctx.restore();
  }

  ctx.save();
  ctx.fillStyle = PAL.black;
  ctx.font = `400 ${Math.round(W * 0.056)}px "Lilita One", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W * 0.5, y + bh * 0.57, bw - 36);
  ctx.restore();
}

// Printed Lithograph Caption Strip inside YouTube Shorts Safe-Zone (Y: 1320..1465 on 1080x1920)
export function drawCaptionStrip(ctx, W, H, text, opts = {}) {
  const { seed = 950, highlightWord = null, yFrac = 0.725 } = opts;
  if (!text) return null;

  const maxW = W * 0.80; // stays clear of right-side Shorts buttons (X: 0.06..0.86)
  const x0 = W * 0.065;
  const fontSize = Math.round(W * 0.044);
  ctx.save();
  ctx.font = `400 ${fontSize}px "Lilita One", Georgia, serif`;

  // Word-wrap up to 2 lines cleanly
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW - 56 && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);

  const lineH = fontSize * 1.24;
  const boxH = lines.length * lineH + W * 0.048;
  const boxW = Math.min(maxW, Math.max(...lines.map(l => ctx.measureText(l).width)) + W * 0.085);
  const bx = x0;
  const by = H * yFrac - boxH * 0.5;

  // Flat cast shadow plate + cream printed ticket strip
  flatPlate(ctx, rectPts(bx + 8, by + 9, boxW, boxH), PAL.black, { seed: seed + 1, amp: 2.2 });
  flatPlate(ctx, rectPts(bx, by, boxW, boxH), PAL.paper, { seed: seed + 2, amp: 2.2 });
  loadedBrushStroke(ctx, rectPts(bx, by, boxW, boxH), { W, color: PAL.black, widthScale: 1.0, seed: seed + 3, closed: true, dryTail: false });

  // Draw text with focal accent colour on key word
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  for (let li = 0; li < lines.length; li++) {
    const ly = by + W * 0.026 + (li + 0.5) * lineH;
    let cx = bx + W * 0.042;
    for (const token of lines[li].split(' ')) {
      const clean = token.replace(/[^a-zA-Z0-9À-ÿ]/g, '').toLowerCase();
      const isHi = highlightWord && clean.includes(highlightWord.toLowerCase());
      ctx.fillStyle = isHi ? PAL.orangeRed : PAL.black;
      ctx.fillText(token, cx, ly);
      cx += ctx.measureText(token + ' ').width;
    }
  }
  ctx.restore();
  return { x0: bx, y0: by, x1: bx + boxW, y1: by + boxH };
}
