// Lemo-Opuscar Parametric 4K 120 FPS YouTube Shorts Engine
// Uses official /core/lib.js helpers and satisfies window.READY / DUR / EV / render(t) / TEXTS(t)
import { clamp, lerp, seg, ss, eio, eo, back, spring, mulberry, TAU } from '/core/lib.js';

const THEMES = {
  'dark-tech-keynote': {
    bg0: '#060913', bg1: '#0D1528', grid: 'rgba(120,170,255,0.06)',
    accent: '#38BDF8', accent2: '#818CF8', accent3: '#F472B6',
    cardBg: 'rgba(15, 23, 42, 0.78)', cardBorder: 'rgba(56, 189, 248, 0.38)',
    text: '#F8FAFC', muted: '#94A3B8', badgeBg: 'rgba(56,189,248,0.16)',
    fontHead: '"DejaVu Sans", "Liberation Sans", system-ui, sans-serif',
    fontMono: '"DejaVu Sans Mono", "Liberation Mono", monospace',
  },
  'data-storytelling': {
    bg0: '#0B1016', bg1: '#141E2B', grid: 'rgba(245,158,11,0.06)',
    accent: '#F59E0B', accent2: '#10B981', accent3: '#F97316',
    cardBg: 'rgba(17, 25, 36, 0.84)', cardBorder: 'rgba(245, 158, 11, 0.42)',
    text: '#FFFBEB', muted: '#CBD5E1', badgeBg: 'rgba(245,158,11,0.18)',
    fontHead: '"DejaVu Sans", "Liberation Sans", system-ui, sans-serif',
    fontMono: '"DejaVu Sans Mono", "Liberation Mono", monospace',
  },
  'blueprint': {
    bg0: '#061529', bg1: '#0B2447', grid: 'rgba(56,189,248,0.14)',
    accent: '#22D3EE', accent2: '#93C5FD', accent3: '#FACC15',
    cardBg: 'rgba(6, 25, 48, 0.80)', cardBorder: 'rgba(34, 211, 238, 0.55)',
    text: '#ECFEFF', muted: '#A5F3FC', badgeBg: 'rgba(34,211,238,0.18)',
    fontHead: '"DejaVu Sans", "Liberation Sans", system-ui, sans-serif',
    fontMono: '"DejaVu Sans Mono", "Liberation Mono", monospace',
  },
  'sci-fi-hologram-hud': {
    bg0: '#040711', bg1: '#0A1024', grid: 'rgba(45,212,191,0.09)',
    accent: '#2DD4BF', accent2: '#E879F9', accent3: '#38BDF8',
    cardBg: 'rgba(8, 16, 36, 0.78)', cardBorder: 'rgba(45, 212, 191, 0.50)',
    text: '#F0FDFA', muted: '#99F6E4', badgeBg: 'rgba(232,121,249,0.18)',
    fontHead: '"DejaVu Sans", "Liberation Sans", system-ui, sans-serif',
    fontMono: '"DejaVu Sans Mono", "Liberation Mono", monospace',
  },
};

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let SPEC = null;
let THEME = THEMES['dark-tech-keynote'];
let PARTICLES = [];

function initParticles(seed = 2026) {
  const rnd = mulberry(seed);
  PARTICLES = [];
  for (let i = 0; i < 42; i++) {
    PARTICLES.push({
      x: rnd(), y: rnd(), r: 1.5 + rnd() * 3.8,
      vx: (rnd() - 0.5) * 0.018, vy: -0.012 - rnd() * 0.025,
      a: 0.14 + rnd() * 0.36, ph: rnd() * TAU,
    });
  }
}

function roundRect(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

function wrapLines(c, text, maxW, maxLines = 3) {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (c.measureText(test).width <= maxW || !cur) {
      cur = test;
    } else {
      lines.push(cur);
      cur = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function activeSceneAt(t) {
  const scenes = SPEC.scenes;
  for (let i = scenes.length - 1; i >= 0; i--) {
    if (t >= scenes[i].t0 - 1e-6) return scenes[i];
  }
  return scenes[0];
}

function drawBackground(W, H, S, t, style) {
  const g = ctx.createRadialGradient(W * 0.42, H * 0.32, S * 40, W * 0.5, H * 0.5, H * 0.85);
  g.addColorStop(0, THEME.bg1);
  g.addColorStop(1, THEME.bg0);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Subtle animated ambient glow orbs
  const orbX = W * (0.35 + 0.18 * Math.sin(t * 0.45));
  const orbY = H * (0.34 + 0.10 * Math.cos(t * 0.38));
  const og = ctx.createRadialGradient(orbX, orbY, 0, orbX, orbY, W * 0.52);
  og.addColorStop(0, THEME.accent + '22');
  og.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = og;
  ctx.fillRect(0, 0, W, H);

  // Theme-specific vector grid / blueprint / HUD rings
  const step = Math.round((style === 'blueprint' ? 54 : 72) * S);
  const driftY = (t * 24 * S) % step;
  ctx.strokeStyle = THEME.grid;
  ctx.lineWidth = Math.max(1, 1.2 * S);
  ctx.beginPath();
  for (let x = 0; x <= W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = -step; y <= H + step; y += step) { ctx.moveTo(0, y + driftY); ctx.lineTo(W, y + driftY); }
  ctx.stroke();

  if (style === 'blueprint') {
    // Technical drafting crosshairs
    ctx.strokeStyle = 'rgba(34,211,238,0.22)';
    ctx.lineWidth = 1.5 * S;
    for (let i = 0; i < 4; i++) {
      const cx = W * (0.16 + i * 0.22);
      const cy = H * (0.20 + (i % 2) * 0.48);
      const r = 14 * S;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
      ctx.stroke();
    }
  } else if (style === 'sci-fi-hologram-hud') {
    // Rotating holographic telemetry rings
    ctx.save();
    ctx.translate(W * 0.44, H * 0.43);
    ctx.rotate(t * 0.25);
    ctx.strokeStyle = 'rgba(45,212,191,0.16)';
    ctx.lineWidth = 2.5 * S;
    ctx.setLineDash([28 * S, 18 * S]);
    ctx.beginPath(); ctx.arc(0, 0, 320 * S, 0, TAU); ctx.stroke();
    ctx.rotate(-t * 0.55);
    ctx.strokeStyle = 'rgba(232,121,249,0.15)';
    ctx.beginPath(); ctx.arc(0, 0, 240 * S, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Deterministic floating particles
  for (const p of PARTICLES) {
    const px = ((p.x + p.vx * t) % 1 + 1) % 1 * W;
    const py = ((p.y + p.vy * t) % 1 + 1) % 1 * H;
    const pulse = 0.65 + 0.35 * Math.sin(t * 2.4 + p.ph);
    ctx.fillStyle = THEME.accent;
    ctx.globalAlpha = p.a * pulse;
    ctx.beginPath();
    ctx.arc(px, py, p.r * S, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawVisualCard(sc, x, y, w, h, S, localT, beatDur) {
  // Frame-0 instant entry on beat 0; crisp spring settle on subsequent beats
  const enter = sc.index === 0 ? lerp(0.86, 1, eo(seg(localT, 0, 0.22))) : spring(localT * 1.35, 8.5, 0.55);
  const scale = lerp(0.92, 1.0, clamp(enter, 0, 1.04));
  const alpha = sc.index === 0 ? 1 : eo(seg(localT, 0, 0.16));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(scale, scale);
  ctx.translate(-(x + w / 2), -(y + h / 2));

  // Glass card panel
  roundRect(ctx, x, y, w, h, 26 * S);
  ctx.fillStyle = THEME.cardBg;
  ctx.fill();
  ctx.strokeStyle = THEME.cardBorder;
  ctx.lineWidth = 2.4 * S;
  ctx.stroke();

  // Accent top bar inside card
  const barW = w * eo(seg(localT, 0.02, 0.45));
  roundRect(ctx, x + 22 * S, y + 18 * S, Math.max(12 * S, barW - 44 * S), 5 * S, 3 * S);
  ctx.fillStyle = THEME.accent;
  ctx.fill();

  const pad = 32 * S;
  const ix = x + pad, iy = y + 46 * S, iw = w - pad * 2, ih = h - 72 * S;
  const items = sc.items || [];
  const vt = sc.visual_type;

  if (vt === 'bar_chart' || vt === 'timeline_scale') {
    const maxV = Math.max(...items.map(it => it.value || 1), 1);
    const n = Math.min(items.length, 4);
    const rowH = ih / Math.max(n, 1);
    for (let i = 0; i < n; i++) {
      const it = items[i];
      const ry = iy + i * rowH + 8 * S;
      const prog = eo(seg(localT, 0.08 + i * 0.10, 0.65 + i * 0.10));
      const frac = clamp((it.value / maxV) * prog, 0.04, 1);

      ctx.fillStyle = THEME.text;
      ctx.font = `700 ${Math.round(25 * S)}px ${THEME.fontHead}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(it.label, ix, ry);

      const valTxt = `${Math.round(it.value * prog)}${it.unit || ''}`;
      ctx.fillStyle = i === n - 1 ? THEME.accent : THEME.muted;
      ctx.font = `700 ${Math.round(25 * S)}px ${THEME.fontMono}`;
      ctx.textAlign = 'right';
      ctx.fillText(valTxt, ix + iw, ry);

      const trackY = ry + 38 * S;
      const barH = Math.min(26 * S, rowH * 0.32);
      roundRect(ctx, ix, trackY, iw, barH, barH / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();

      roundRect(ctx, ix, trackY, iw * frac, barH, barH / 2);
      const bg = ctx.createLinearGradient(ix, trackY, ix + iw, trackY);
      bg.addColorStop(0, i === n - 1 ? THEME.accent : THEME.accent2);
      bg.addColorStop(1, i === n - 1 ? THEME.accent3 : THEME.accent);
      ctx.fillStyle = bg;
      ctx.fill();
    }
  } else if (vt === 'vs_compare') {
    const a = items[0] || { label: 'Lama', value: 22, unit: '%' };
    const b = items[1] || { label: 'AI Baru', value: 96, unit: '%' };
    const colW = (iw - 24 * S) / 2;
    const prog = eo(seg(localT, 0.05, 0.58));

    [a, b].forEach((it, idx) => {
      const cx = ix + idx * (colW + 24 * S);
      roundRect(ctx, cx, iy + 8 * S, colW, ih - 16 * S, 20 * S);
      ctx.fillStyle = idx === 1 ? THEME.badgeBg : 'rgba(255,255,255,0.05)';
      ctx.fill();
      ctx.strokeStyle = idx === 1 ? THEME.accent : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2 * S;
      ctx.stroke();

      ctx.fillStyle = idx === 1 ? THEME.accent : THEME.muted;
      ctx.font = `800 ${Math.round(64 * S)}px ${THEME.fontMono}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(it.value * prog)}${it.unit || ''}`, cx + colW / 2, iy + ih * 0.42);

      ctx.fillStyle = THEME.text;
      ctx.font = `700 ${Math.round(25 * S)}px ${THEME.fontHead}`;
      ctx.fillText(it.label.slice(0, 16), cx + colW / 2, iy + ih * 0.72);
    });

    // VS badge center
    const vsScale = back(seg(localT, 0.12, 0.42), 1.6);
    ctx.save();
    ctx.translate(ix + iw / 2, iy + ih / 2);
    ctx.scale(vsScale, vsScale);
    ctx.fillStyle = THEME.accent3;
    ctx.beginPath(); ctx.arc(0, 0, 32 * S, 0, TAU); ctx.fill();
    ctx.fillStyle = '#050810';
    ctx.font = `900 ${Math.round(24 * S)}px ${THEME.fontHead}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('VS', 0, 1 * S);
    ctx.restore();
  } else if (vt === 'pipeline_flow' || vt === 'checklist_card') {
    const n = Math.min(items.length, 4);
    const stepH = ih / Math.max(n, 1);
    for (let i = 0; i < n; i++) {
      const it = items[i];
      const ry = iy + i * stepH;
      const p = eo(seg(localT, 0.06 + i * 0.12, 0.36 + i * 0.12));
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate((1 - p) * 28 * S, 0);

      // Node circle
      const cx = ix + 24 * S, cy = ry + stepH * 0.46;
      if (i < n - 1) {
        ctx.strokeStyle = THEME.accent + '66';
        ctx.lineWidth = 3 * S;
        ctx.beginPath(); ctx.moveTo(cx, cy + 18 * S); ctx.lineTo(cx, cy + stepH - 18 * S); ctx.stroke();
      }
      ctx.fillStyle = THEME.accent;
      ctx.beginPath(); ctx.arc(cx, cy, 18 * S, 0, TAU); ctx.fill();
      ctx.fillStyle = '#050810';
      ctx.font = `900 ${Math.round(20 * S)}px ${THEME.fontMono}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(vt === 'checklist_card' ? '✓' : String(i + 1), cx, cy + 1 * S);

      // Text pill
      roundRect(ctx, ix + 58 * S, ry + 8 * S, iw - 62 * S, stepH - 20 * S, 14 * S);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.fillStyle = THEME.text;
      ctx.font = `700 ${Math.round(25 * S)}px ${THEME.fontHead}`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(it.label, ix + 78 * S, cy);
      ctx.restore();
    }
  } else {
    // hero_stat & hud_alert: Dramatic animated metric + live pulse waveform
    const pulse = 1 + 0.03 * Math.sin(localT * 6);
    const numPop = sc.index === 0 ? 1 : back(seg(localT, 0, 0.35), 1.4);
    ctx.save();
    ctx.translate(ix + iw / 2, iy + ih * 0.38);
    ctx.scale(numPop * pulse, numPop * pulse);
    ctx.fillStyle = vt === 'hud_alert' ? THEME.accent3 : THEME.accent;
    ctx.font = `900 ${Math.round(108 * S)}px ${THEME.fontMono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sc.big_number || 'AI', 0, 0);
    ctx.restore();

    ctx.fillStyle = THEME.text;
    ctx.font = `700 ${Math.round(30 * S)}px ${THEME.fontHead}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sc.big_label || sc.subline || '', ix + iw / 2, iy + ih * 0.67);

    // Animated frequency / waveform bar
    const bars = 24;
    const bw = (iw - 80 * S) / bars;
    for (let i = 0; i < bars; i++) {
      const hFrac = 0.25 + 0.75 * Math.abs(Math.sin(localT * 5.2 + i * 0.55));
      const bh = 42 * S * hFrac;
      const bx = ix + 40 * S + i * bw;
      const by = iy + ih * 0.88 - bh / 2;
      roundRect(ctx, bx, by, bw * 0.58, bh, 3 * S);
      ctx.fillStyle = i % 3 === 0 ? THEME.accent : THEME.accent2 + 'AA';
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawKaraokeCaptions(sc, sx0, sy, sw, S, localT, beatDur) {
  const words = (sc.voiceover || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return;
  const wordIdx = Math.min(words.length - 1, Math.floor((localT / Math.max(beatDur, 0.1)) * words.length));
  const chunkSize = 4;
  const chunkStart = Math.floor(wordIdx / chunkSize) * chunkSize;
  const chunk = words.slice(chunkStart, chunkStart + chunkSize);
  const activeInChunk = wordIdx - chunkStart;

  ctx.font = `900 ${Math.round(36 * S)}px ${THEME.fontHead}`;
  ctx.textBaseline = 'middle';
  const spaceW = 14 * S;
  const widths = chunk.map(w => ctx.measureText(w.toUpperCase()).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, chunk.length - 1);
  const boxW = Math.min(sw, totalW + 52 * S);
  const boxH = 74 * S;
  const bx = sx0 + (sw - boxW) / 2;

  roundRect(ctx, bx, sy - boxH / 2, boxW, boxH, 18 * S);
  ctx.fillStyle = 'rgba(5, 8, 16, 0.82)';
  ctx.fill();
  ctx.strokeStyle = THEME.accent + '55';
  ctx.lineWidth = 2 * S;
  ctx.stroke();

  let curX = sx0 + (sw - totalW) / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chunk.length; i++) {
    const word = chunk[i].toUpperCase();
    const isAct = i === activeInChunk;
    ctx.fillStyle = isAct ? THEME.accent : '#FFFFFF';
    ctx.fillText(word, curX, sy + 1 * S);
    curX += widths[i] + spaceW;
  }
}

function computeTextBoxes(sc, W, H, S) {
  // All headline & subline text stays strictly inside YT Shorts Safe Zone:
  // x: 8%..80%, y: 13%..73%
  const sx0 = W * 0.08, sx1 = W * 0.80, sw = sx1 - sx0;
  const headY = H * 0.195;
  const subY = H * 0.305;
  const out = [];
  if (sc.headline) {
    out.push({
      id: `head_${sc.id}`,
      text: sc.headline,
      x0: sx0, y0: headY - 36 * S, x1: sx0 + sw, y1: headY + 95 * S,
    });
  }
  if (sc.subline) {
    out.push({
      id: `sub_${sc.id}`,
      text: sc.subline,
      x0: sx0, y0: subY - 22 * S, x1: sx0 + sw, y1: subY + 46 * S,
    });
  }
  return out;
}

window.render = function render(t) {
  if (!SPEC) return;
  const W = window.innerWidth, H = window.innerHeight;
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const S = W / 1080;
  const sc = activeSceneAt(t);
  const localT = Math.max(0, t - sc.t0);
  const beatDur = Math.max(0.2, sc.t1 - sc.t0);

  drawBackground(W, H, S, t, SPEC.style);

  // YouTube Shorts Safe Zone bounds
  const sx0 = W * 0.08, sw = W * 0.72;

  // Top progress bar & topic pill inside safe top area (y = 14%)
  const topY = H * 0.138;
  roundRect(ctx, sx0, topY, sw, 7 * S, 4 * S);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  roundRect(ctx, sx0, topY, sw * clamp(t / window.DUR, 0, 1), 7 * S, 4 * S);
  ctx.fillStyle = THEME.accent;
  ctx.fill();

  // Beat indicator chip
  const chipTxt = `AI TREND  •  ${sc.index + 1}/${SPEC.scenes.length}`;
  ctx.font = `700 ${Math.round(20 * S)}px ${THEME.fontMono}`;
  const chipW = ctx.measureText(chipTxt).width + 32 * S;
  roundRect(ctx, sx0, topY + 20 * S, chipW, 38 * S, 19 * S);
  ctx.fillStyle = THEME.badgeBg;
  ctx.fill();
  ctx.fillStyle = THEME.accent;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(chipTxt, sx0 + 16 * S, topY + 39 * S);

  // Headline (crisp high-contrast, fully visible from frame 0 of beat for readcheck)
  const headSlide = sc.index === 0 ? 0 : (1 - eo(seg(localT, 0, 0.18))) * 16 * S;
  ctx.fillStyle = THEME.text;
  ctx.font = `900 ${Math.round(52 * S)}px ${THEME.fontHead}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  const hLines = wrapLines(ctx, sc.headline, sw, 2);
  hLines.forEach((ln, idx) => {
    ctx.fillText(ln, sx0, H * 0.195 + idx * 62 * S + headSlide);
  });

  // Subline
  if (sc.subline) {
    ctx.fillStyle = THEME.muted;
    ctx.font = `600 ${Math.round(27 * S)}px ${THEME.fontHead}`;
    const sLines = wrapLines(ctx, sc.subline, sw, 2);
    sLines.forEach((ln, idx) => {
      ctx.fillText(ln, sx0, H * 0.305 + idx * 34 * S);
    });
  }

  // Main kinetic visual card (middle of Safe Zone: y = 36%..63%)
  drawVisualCard(sc, sx0, H * 0.365, sw, H * 0.275, S, localT, beatDur);

  // Animated burned-in karaoke captions (lower Safe Zone: y = 69%)
  drawKaraokeCaptions(sc, sx0, H * 0.692, sw, S, localT, beatDur);
};

window.TEXTS = function TEXTS(t) {
  if (!SPEC) return [];
  const W = window.innerWidth, H = window.innerHeight, S = W / 1080;
  const sc = activeSceneAt(t);
  return computeTextBoxes(sc, W, H, S);
};

async function boot() {
  const resp = await fetch('./spec.json');
  SPEC = await resp.json();
  THEME = THEMES[SPEC.style] || THEMES['dark-tech-keynote'];
  initParticles(2026);
  window.DUR = SPEC.duration;
  window.EV = SPEC.events || [];
  window.READY = true;
}

boot();
