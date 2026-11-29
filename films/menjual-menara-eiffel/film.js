// Pria yang Menjual Menara Eiffel Dua Kali (1925) — Lautrec Belle Époque Lithograph · 2D
// Lemo-Opuscar deterministic film page: renders natively at 1080x1920 (preview) & 2160x3840 (4K cloud master)
import { clamp, lerp, seg, eo, eio, ss, TAU } from '/core/lib.js';
import {
  PAL,
  fillPaperGround,
  flatPlate,
  loadedBrushStroke,
  lithoShape,
  crachisSpatter,
  dryBrushStreaks,
  ellipsePts,
  rectPts,
  drawEiffelTower,
  drawLautrecCharacter,
  drawGaslight,
  drawPosterBanner,
  drawCaptionStrip,
} from './lautrec.js';

// Exact zero-dead-air voiceover timings from audio/voiceover_manifest.json (52.45s total)
export const SCENES = [
  {
    id: 's01_hook',
    t0: 0.0,
    t1: 3.73,
    tag: 'PARIS · 1925',
    banner: 'MENARA EIFFEL DIJUAL!',
    highlight: 'DUA',
    chunks: [
      { f: 0.0, text: 'Pria ini menjual Menara Eiffel' },
      { f: 0.42, text: 'yang bukan miliknya...' },
      { f: 0.66, text: 'bukan sekali, tapi DUA KALI!' },
    ],
    sfx: 'thump',
  },
  {
    id: 's02_koran',
    t0: 3.73,
    t1: 9.09,
    tag: 'LE JOURNAL · 1925',
    banner: 'BERITA KECIL DI KORAN',
    highlight: 'tekor',
    chunks: [
      { f: 0.0, text: 'Tahun 1925, Victor Lustig membaca koran Paris:' },
      { f: 0.52, text: 'biaya perawatan Menara Eiffel bikin pemerintah tekor.' },
    ],
    sfx: 'paper',
  },
  {
    id: 's03_rencana',
    t0: 9.09,
    t1: 14.34,
    tag: 'HÔTEL DE CRILLON',
    banner: 'SURAT KEMENTERIAN PALSU',
    highlight: 'palsu',
    chunks: [
      { f: 0.0, text: 'Dia memalsukan surat kementerian,' },
      { f: 0.34, text: 'menyamar jadi pejabat tinggi,' },
      { f: 0.62, text: 'mengundang 6 bandar besi tua ke hotel mewah.' },
    ],
    sfx: 'thump',
  },
  {
    id: 's04_bisikan',
    t0: 14.34,
    t1: 19.92,
    tag: 'RAHASIA NEGARA',
    banner: '7.300 TON BESI TUA',
    highlight: 'dibongkar',
    chunks: [
      { f: 0.0, text: 'Bisikannya mematikan: Menara Eiffel akan dibongkar,' },
      { f: 0.50, text: '7.300 ton besinya dijual rahasia agar rakyat tak mengamuk.' },
    ],
    sfx: 'whoosh',
  },
  {
    id: 's05_poisson',
    t0: 19.92,
    t1: 26.26,
    tag: 'TARGET UTAMA',
    banner: 'ANDRÉ POISSON = "IKAN"',
    highlight: 'IKAN',
    chunks: [
      { f: 0.0, text: 'Satu mangsa terpancing: André Poisson,' },
      { f: 0.36, text: 'pengusaha baru yang haus pengakuan.' },
      { f: 0.66, text: 'Ironisnya, dalam bahasa Prancis, Poisson berarti IKAN!' },
    ],
    sfx: 'pop',
  },
  {
    id: 's06_suap',
    t0: 26.26,
    t1: 32.37,
    tag: 'TRIK PSIKOLOGI',
    banner: 'MEMINTA UANG SUAP!',
    highlight: 'SUAP',
    chunks: [
      { f: 0.0, text: 'Saat Poisson mulai curiga, Lustig main trik jenius:' },
      { f: 0.45, text: 'mengeluh gaji pejabat kecil, lalu meminta UANG SUAP!' },
    ],
    sfx: 'ding',
  },
  {
    id: 's07_kabur',
    t0: 32.37,
    t1: 37.93,
    tag: 'PARIS → WINA',
    banner: '70.000 FRANC DI KOPER',
    highlight: 'kabur',
    chunks: [
      { f: 0.0, text: 'Poisson langsung percaya — pejabat korup terasa asli!' },
      { f: 0.48, text: 'Koper penuh franc berpindah tangan, Lustig kabur ke Wina.' },
    ],
    sfx: 'whoosh',
  },
  {
    id: 's08_malu',
    t0: 37.93,
    t1: 43.52,
    tag: 'KEHENINGAN PARIS',
    banner: 'TERLALU MALU MELAPOR',
    highlight: 'malu',
    chunks: [
      { f: 0.0, text: 'Anehnya, berhari-hari tak ada berita di koran.' },
      { f: 0.45, text: 'Poisson terlalu malu melapor, takut ditertawakan Paris.' },
    ],
    sfx: 'click',
  },
  {
    id: 's09_duakali',
    t0: 43.52,
    t1: 48.82,
    tag: 'BABAK KEDUA · ×2',
    banner: 'DIJUAL SEKALI LAGI!',
    highlight: 'SEKALI',
    chunks: [
      { f: 0.0, text: 'Lustig nekat balik ke Paris, jual Menara Eiffel SEKALI LAGI!' },
      { f: 0.56, text: 'Sebelum akhirnya nyaris tertangkap lalu kabur ke Amerika.' },
    ],
    sfx: 'ignite',
  },
  {
    id: 's10_loop',
    t0: 48.82,
    t1: 52.45,
    tag: 'SEAMLESS LOOP',
    banner: 'TAMENG PALING SEMPURNA',
    highlight: 'tameng',
    chunks: [
      { f: 0.0, text: 'Rasa malu korban justru jadi tameng sempurna,' },
      { f: 0.54, text: 'dan itulah kisah gila bagaimana...' },
    ],
    sfx: 'whoosh',
  },
];

export const DUR = SCENES[SCENES.length - 1].t1;

// Build audio cue events for Lemo-Opuscar mix.py
export const EV = SCENES.map(s => ({ t: s.t0, type: s.sfx, id: s.id }));

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

// Virtual coordinate system: 1080x1920 scaled cleanly to actual viewport (1080x1920 or 2160x3840)
const VW = 1080;
const VH = 1920;

function ensureSize() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

// Helper: 2-beat stepped animation (on twos ~12fps for characters; smooth 60/120fps for camera!)
function onTwos(t) {
  return Math.floor(t * 12) / 12;
}

function getSceneAt(t) {
  const tt = clamp(t, 0, DUR - 1e-4);
  for (let i = 0; i < SCENES.length; i++) {
    if (tt >= SCENES[i].t0 && tt < SCENES[i].t1) return { sc: SCENES[i], idx: i };
  }
  return { sc: SCENES[SCENES.length - 1], idx: SCENES.length - 1 };
}

function activeChunk(sc, u) {
  let chosen = sc.chunks[0].text;
  for (const ch of sc.chunks) {
    if (u >= ch.f) chosen = ch.text;
  }
  return chosen;
}

// Decorative Belle Époque corner litho poster frame border (subtle, never Mucha halos!)
function drawPosterFrame(ctx) {
  const m = 34;
  loadedBrushStroke(
    ctx,
    [
      [m, m],
      [VW - m, m],
      [VW - m, VH - m],
      [m, VH - m],
    ],
    { W: VW, color: PAL.black, widthScale: 0.72, seed: 801, closed: true, dryTail: false, wobble: 1.6 }
  );
}

// =========================================================================
// 10 HAND-DIRECTED LAUTREC BELLE ÉPOQUE LITHOGRAPH SCENES
// =========================================================================

// SHOT 01: HOOK — Giant Eiffel Tower + Gaslight Yellow Sky + Cropped Lustig Profile & "DIJUAL ×2" Stamp
function drawShot01(ctx, u, t2) {
  const pan = lerp(-42, 0, eo(u)); // slow pan settling on medium shot
  const anim = (t2 * 0.45) % 1;

  // BG plane (0.78x): Muted bottle teal twilight sky + warm yellow Belle Époque horizon glow plate + dry-brush streaks
  ctx.save();
  ctx.translate(pan * 0.78, 0);
  flatPlate(ctx, rectPts(-80, 0, VW + 160, 560), PAL.teal, { seed: 11, amp: 4 });
  flatPlate(ctx, [[-80, 520], [1160, 480], [1160, 1080], [-80, 1090]], PAL.yellow, { seed: 113, amp: 4 });
  dryBrushStreaks(ctx, 40, 290, 980, -0.04, PAL.tealDark, { W: VW, lines: 8, spread: 160, seed: 12, alpha: 0.38 });
  dryBrushStreaks(ctx, 60, 680, 960, -0.02, PAL.yellowDark, { W: VW, lines: 7, spread: 150, seed: 13, alpha: 0.25 });
  // Sparse crachis on twilight sky transition edge
  crachisSpatter(ctx, { x: -20, y: 470, w: 1120, h: 120 }, PAL.tealDark, { W: VW, count: 110, seed: 131, bias: 'center', alpha: 0.52 });

  // Parisian rooftops flat olive plate
  const roofs = [
    [-90, 1280], [-90, 1080], [90, 1060], [120, 990], [270, 990], [295, 1085],
    [520, 1070], [560, 1015], [720, 1020], [745, 1090], [1160, 1080], [1160, 1280],
  ];
  flatPlate(ctx, roofs, PAL.olive, { seed: 14, amp: 2.6 });
  crachisSpatter(ctx, { x: -40, y: 1010, w: 1140, h: 250 }, PAL.oliveDark, { W: VW, count: 140, seed: 15, bias: 'bottom', clipPts: roofs, alpha: 0.65 });
  ctx.restore();

  // MID plane (1.0x): Iconic Giant Eiffel Tower + Dramatic Diagonal Vermilion "DIJUAL ×2" Stamp!
  ctx.save();
  ctx.translate(pan, 0);
  // Cast ground plate
  flatPlate(ctx, rectPts(-60, 1210, VW + 120, 720), PAL.paperWarm, { seed: 16, amp: 3.0 });
  dryBrushStreaks(ctx, 120, 1460, 820, 0.04, PAL.olive, { W: VW, lines: 7, spread: 140, seed: 17, alpha: 0.20 });

  // Eiffel Tower towering left-center
  drawEiffelTower(ctx, 375, 1235, 860, { W: VW, color: PAL.black, accentColor: PAL.yellow, seed: 18 });

  // Flat cast shadow of Eiffel on ground + sparse crachis
  const eShadow = [[195, 1235], [555, 1235], [410, 1345], [70, 1340]];
  flatPlate(ctx, eShadow, PAL.olive, { seed: 19, amp: 2.5, alpha: 0.72 });
  crachisSpatter(ctx, { x: 70, y: 1230, w: 490, h: 120 }, PAL.black, { W: VW, count: 90, seed: 20, bias: 'edge-left', clipPts: eShadow, alpha: 0.55 });

  // Bold vermilion lithograph wax/rubber stamp slamming in at u > 0.12
  const stampPop = eo(seg(u, 0.08, 0.24));
  if (stampPop > 0.01) {
    ctx.save();
    ctx.translate(365, 860);
    ctx.rotate(-0.16);
    const sc = lerp(1.55, 1.0, stampPop);
    ctx.scale(sc, sc);
    const stBox = rectPts(-200, -78, 400, 156);
    flatPlate(ctx, stBox, PAL.orangeRed, { seed: 21, amp: 3.0 });
    loadedBrushStroke(ctx, stBox, { W: VW, color: PAL.black, widthScale: 1.3, seed: 22, closed: true, dryTail: false });
    ctx.fillStyle = PAL.paper;
    ctx.font = '400 72px "Lilita One", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DIJUAL ×2', 0, 4);
    ctx.restore();
  }
  ctx.restore();

  // FG plane (1.24x): Signature Toulouse-Lautrec LARGE Figure Cropped at Right Frame Edge!
  ctx.save();
  ctx.translate(pan * 1.24, 0);
  drawLautrecCharacter(ctx, 965, 880, 1.78, {
    W: VW,
    facing: -1,
    coatColor: PAL.black,
    scarfColor: PAL.orangeRed,
    hatType: 'tophat',
    hatBand: PAL.yellow,
    expression: 'sly',
    monocle: true,
    mustache: true,
    gesture: 'point',
    seed: 25,
    anim,
  });
  ctx.restore();
}

// SHOT 02: SPARK — 1925 Parisian Newspaper Close-up + Cropped Gloved Hand & Lustig Nose on Left
function drawShot02(ctx, u, t2) {
  const pan = lerp(36, 0, eo(u));
  const anim = (t2 * 0.4) % 1;

  // BG plane (0.78x): Olive café wallpaper with grouped dry-brush streaks
  ctx.save();
  ctx.translate(pan * 0.78, 0);
  flatPlate(ctx, rectPts(-80, 0, VW + 160, VH), PAL.olive, { seed: 31, amp: 3.0 });
  dryBrushStreaks(ctx, 80, 420, 920, 1.54, PAL.oliveDark, { W: VW, lines: 9, spread: 420, seed: 32, alpha: 0.34 });
  drawGaslight(ctx, 850, 410, 130, { W: VW, seed: 33, glowColor: PAL.yellow, crachisColor: PAL.yellowDark });
  ctx.restore();

  // MID plane (1.0x): Giant 1925 Parisian Newspaper held diagonally
  ctx.save();
  ctx.translate(pan, 0);
  ctx.save();
  ctx.translate(580, 850);
  ctx.rotate(lerp(-0.07, -0.02, eo(u)));
  const paper = rectPts(-350, -470, 700, 920);
  // Cast shadow behind newspaper + crachis
  const nShad = rectPts(-330, -450, 700, 920);
  flatPlate(ctx, nShad, PAL.black, { seed: 34, amp: 3.0, alpha: 0.85 });
  crachisSpatter(ctx, { x: -350, y: -460, w: 740, h: 950 }, PAL.black, { W: VW, count: 95, seed: 35, bias: 'edge-right', alpha: 0.55 });
  // Cream newsprint sheet
  flatPlate(ctx, paper, PAL.paper, { seed: 36, amp: 3.2 });
  loadedBrushStroke(ctx, paper, { W: VW, color: PAL.black, widthScale: 1.15, seed: 37, closed: true, dryTail: false });

  // Masthead: LE JOURNAL DE PARIS · 1925
  flatPlate(ctx, rectPts(-315, -425, 630, 88), PAL.black, { seed: 38, amp: 1.8 });
  ctx.fillStyle = PAL.paper;
  ctx.font = '700 44px "IM Fell English", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('LE JOURNAL · PARIS 1925', 0, -368);

  // Red highlighted news clipping box!
  const clipBox = rectPts(-305, -310, 610, 155);
  flatPlate(ctx, clipBox, PAL.yellow, { seed: 39, amp: 2.2 });
  loadedBrushStroke(ctx, clipBox, { W: VW, color: PAL.orangeRed, widthScale: 1.1, seed: 40, closed: true, dryTail: false });
  ctx.fillStyle = PAL.black;
  ctx.font = '400 50px "Lilita One", Georgia, serif';
  ctx.fillText('MENARA EIFFEL', 0, -245);
  ctx.fillStyle = PAL.orangeRed;
  ctx.font = '400 46px "Lilita One", Georgia, serif';
  ctx.fillText('TERLALU MAHAL DIRAWAT!', 0, -186);

  // Newspaper sketch of rusting Eiffel + mauved text column blocks
  drawEiffelTower(ctx, -125, 290, 390, { W: VW, color: PAL.black, accentColor: PAL.paper, seed: 41 });
  // Rust orange-red crachis patches on tower sketch
  crachisSpatter(ctx, { x: -200, y: -40, w: 150, h: 280 }, PAL.orangeRed, { W: VW, count: 75, seed: 42, bias: 'center', alpha: 0.85 });

  // News text columns (flat greyed mauve bars — clean litho shorthand)
  for (let row = 0; row < 8; row++) {
    const ry = -110 + row * 48;
    const rw = row % 3 === 2 ? 205 : 265;
    flatPlate(ctx, rectPts(35, ry, rw, 22), PAL.mauve, { seed: 43 + row, amp: 1.2 });
  }
  ctx.restore();
  ctx.restore();

  // FG plane (1.24x): Large Lustig caricatured profile cropped on LEFT edge reading eagerly!
  ctx.save();
  ctx.translate(pan * 1.24, 0);
  drawLautrecCharacter(ctx, 115, 930, 1.72, {
    W: VW,
    facing: 1,
    coatColor: PAL.black,
    scarfColor: PAL.yellow,
    hatType: 'tophat',
    hatBand: PAL.orangeRed,
    expression: 'smug',
    monocle: true,
    mustache: true,
    gesture: 'none',
    seed: 48,
    anim,
  });
  ctx.restore();
}

// SHOT 03: CON — Forged Ministry Letter + Wax Seal + Lavish Hôtel de Crillon Salon
function drawShot03(ctx, u, t2) {
  const pan = lerp(-40, 0, eo(u));
  const anim = (t2 * 0.45) % 1;

  // BG plane (0.78x): Lavish Hôtel de Crillon drapery (muted bottle teal + yellow chandeliers)
  ctx.save();
  ctx.translate(pan * 0.78, 0);
  flatPlate(ctx, rectPts(-80, 0, VW + 160, 1280), PAL.teal, { seed: 61, amp: 3.5 });
  // Drapery vertical folds (olive & teal-dark flat plates + dry brush)
  flatPlate(ctx, [[-80, 0], [210, 0], [160, 1250], [-80, 1250]], PAL.olive, { seed: 62, amp: 3.5 });
  flatPlate(ctx, [[860, 0], [1160, 0], [1160, 1250], [920, 1250]], PAL.olive, { seed: 63, amp: 3.5 });
  dryBrushStreaks(ctx, 260, 480, 560, 1.56, PAL.tealDark, { W: VW, lines: 8, spread: 340, seed: 64, alpha: 0.35 });
  // Twin Belle Époque gaslight globes
  drawGaslight(ctx, 340, 430, 105, { W: VW, seed: 65 });
  drawGaslight(ctx, 740, 430, 105, { W: VW, seed: 66 });
  // Hotel floor
  flatPlate(ctx, rectPts(-80, 1200, VW + 160, 740), PAL.mauve, { seed: 67, amp: 3.0 });
  ctx.restore();

  // MID plane (1.0x): Giant Forged Official Ministry Letter + Vermilion Wax Seal
  ctx.save();
  ctx.translate(pan, 0);
  const sealPop = eo(seg(u, 0.14, 0.34));
  ctx.save();
  ctx.translate(585, 845);
  ctx.rotate(lerp(0.05, -0.02, eo(u)));
  const env = rectPts(-310, -250, 620, 470);
  flatPlate(ctx, rectPts(-292, -232, 620, 470), PAL.black, { seed: 68, amp: 3.0, alpha: 0.8 });
  flatPlate(ctx, env, PAL.paper, { seed: 69, amp: 3.0 });
  loadedBrushStroke(ctx, env, { W: VW, color: PAL.black, widthScale: 1.15, seed: 70, closed: true, dryTail: false });
  // Envelope fold lines
  loadedBrushStroke(ctx, [[-305, -245], [0, 35], [305, -245]], { W: VW, color: PAL.black, widthScale: 0.9, seed: 71, dryTail: false });

  // French Ministry header text
  ctx.fillStyle = PAL.black;
  ctx.font = '700 32px "IM Fell English", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MINISTÈRE DES POSTES', 0, -172);
  ctx.font = 'italic 26px "IM Fell English", Georgia, serif';
  ctx.fillStyle = PAL.oliveDark;
  ctx.fillText('Confidentiel — Hôtel de Crillon', 0, -130);

  // Forged signature lines
  for (let i = 0; i < 3; i++) {
    loadedBrushStroke(ctx, [[-210, 90 + i * 38], [200 - i * 45, 92 + i * 38]], {
      W: VW,
      color: PAL.mauveDark,
      widthScale: 0.6,
      seed: 72 + i,
      dryTail: true,
    });
  }

  // Vermilion Wax Seal slamming onto envelope center
  const sScale = lerp(1.65, 1.0, sealPop);
  ctx.save();
  ctx.translate(0, 26);
  ctx.scale(sScale, sScale);
  const wax = ellipsePts(0, 0, 74, 72, 18);
  flatPlate(ctx, wax, PAL.orangeRed, { seed: 76, amp: 4.5 });
  crachisSpatter(ctx, { x: -80, y: -80, w: 160, h: 160 }, PAL.orangeRedDark, { W: VW, count: 48, seed: 77, bias: 'bottom', clipPts: wax, alpha: 0.65 });
  loadedBrushStroke(ctx, wax, { W: VW, color: PAL.black, widthScale: 0.9, seed: 78, closed: true, dryTail: false });
  ctx.fillStyle = PAL.yellow;
  ctx.font = '400 44px "Lilita One", Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('PALSU', 0, 4);
  ctx.restore();
  ctx.restore();
  ctx.restore();

  // FG plane (1.24x): Large cropped silhouette of a Parisian Maitre d' / Lustig shoulder on LEFT edge
  ctx.save();
  ctx.translate(pan * 1.24, 0);
  drawLautrecCharacter(ctx, 110, 960, 1.75, {
    W: VW,
    facing: 1,
    coatColor: PAL.black,
    scarfColor: PAL.orangeRed,
    hatType: 'tophat',
    hatBand: PAL.yellow,
    expression: 'sly',
    monocle: true,
    gesture: 'palm',
    seed: 81,
    anim,
  });
  ctx.restore();
}

// SHOT 04: PITCH — Six Caricatured Scrap Dealers Leaning In Around Secret Table
function drawShot04(ctx, u, t2) {
  const pan = lerp(-55, 0, eo(u)); // slow pan sweeping across the scrap dealers
  const anim = (t2 * 0.45) % 1;

  // BG plane (0.78x): Warm yellow-cream salon wall with dark olive wainscot + single low gaslight
  ctx.save();
  ctx.translate(pan * 0.78, 0);
  flatPlate(ctx, rectPts(-90, 0, VW + 180, 960), PAL.paperWarm, { seed: 91, amp: 3.0 });
  flatPlate(ctx, rectPts(-90, 900, VW + 180, 1020), PAL.olive, { seed: 92, amp: 3.2 });
  dryBrushStreaks(ctx, 100, 460, 880, 0.02, PAL.yellowDark, { W: VW, lines: 7, spread: 210, seed: 93, alpha: 0.22 });
  drawGaslight(ctx, 430, 500, 175, { W: VW, seed: 94 });
  ctx.restore();

  // MID plane (1.0x): Six caricatured Parisian scrap dealers leaning in eagerly + Eiffel blueprint on table
  ctx.save();
  ctx.translate(pan, 0);
  const dealers = [
    { x: 115, y: 780, s: 0.66, coat: PAL.mauve, hat: 'bowler', exp: 'shocked', seed: 101 },
    { x: 255, y: 745, s: 0.72, coat: PAL.teal, hat: 'tophat', exp: 'worried', seed: 102 },
    { x: 405, y: 765, s: 0.76, coat: PAL.oliveDark, hat: 'bowler', exp: 'shocked', seed: 103 },
    { x: 560, y: 740, s: 0.74, coat: PAL.mauveDark, hat: 'tophat', exp: 'smug', seed: 104 },
    { x: 700, y: 775, s: 0.70, coat: PAL.tealDark, hat: 'bowler', exp: 'shocked', seed: 105 },
  ];
  for (const d of dealers) {
    drawLautrecCharacter(ctx, d.x, d.y, d.s, {
      W: VW,
      facing: 1,
      coatColor: d.coat,
      scarfColor: PAL.yellow,
      hatType: d.hat,
      hatColor: PAL.black,
      hatBand: PAL.orangeRed,
      expression: d.exp,
      mustache: true,
      seed: d.seed,
      anim,
    });
  }

  // Long conference table plate in front of dealers with flat olive-black crachis shadow
  const table = [[-90, 1020], [1140, 985], [1140, 1280], [-90, 1280]];
  flatPlate(ctx, table, PAL.teal, { seed: 110, amp: 3.0 });
  loadedBrushStroke(ctx, [[-90, 1020], [1140, 985]], { W: VW, color: PAL.black, widthScale: 1.25, seed: 111, dryTail: false });
  crachisSpatter(ctx, { x: -40, y: 1020, w: 980, h: 240 }, PAL.tealDark, { W: VW, count: 115, seed: 112, bias: 'bottom', clipPts: table, alpha: 0.68 });

  // Mini Eiffel scrap blueprint sheet lying on table
  const sheet = [[185, 1060], [640, 1042], [690, 1195], [150, 1210]];
  lithoShape(ctx, sheet, PAL.paper, { W: VW, seed: 113, widthScale: 0.85 });
  ctx.fillStyle = PAL.orangeRed;
  ctx.font = '400 42px "Lilita One", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('7.300 TON BESI', 420, 1142);
  ctx.restore();

  // FG plane (1.24x): Large Lustig profile + lecturing gloved hand cropped boldly on RIGHT edge!
  ctx.save();
  ctx.translate(pan * 1.24, 0);
  drawLautrecCharacter(ctx, 975, 895, 1.80, {
    W: VW,
    facing: -1,
    coatColor: PAL.black,
    scarfColor: PAL.orangeRed,
    hatType: 'tophat',
    hatBand: PAL.yellow,
    expression: 'sly',
    monocle: true,
    gesture: 'point',
    seed: 115,
    anim,
  });
  ctx.restore();
}

// SHOT 05: RE-HOOK — André Poisson ("IKAN") Caricature Portrait + Vermilion Fishing Hook Shadow!
function drawShot05(ctx, u, t2) {
  const pan = lerp(32, 0, eo(u));
  const anim = (t2 * 0.55) % 1;

  // BG plane (0.78x): Dramatic flat yellow poster wall + vertical dry-brush streaks
  ctx.save();
  ctx.translate(pan * 0.78, 0);
  flatPlate(ctx, rectPts(-80, 0, VW + 160, VH), PAL.yellow, { seed: 121, amp: 3.0 });
  dryBrushStreaks(ctx, 90, 600, 900, 0.05, PAL.yellowDark, { W: VW, lines: 9, spread: 420, seed: 122, alpha: 0.28 });

  // Giant witty Lautrec lithograph metaphor: Vermilion fishing hook + fish shadow cast on wall!
  const hookDrop = lerp(-240, 0, eo(seg(u, 0.12, 0.45)));
  ctx.save();
  ctx.translate(0, hookDrop);
  loadedBrushStroke(ctx, [[320, 120], [320, 680], [312, 770], [250, 815], [190, 770], [212, 705]], {
    W: VW,
    color: PAL.orangeRed,
    widthScale: 2.2,
    seed: 123,
    dryTail: true,
  });
  // Fish silhouette cast shadow plate in olive behind Poisson
  const fishShadow = [
    [130, 860], [270, 775], [460, 810], [565, 865], [450, 935], [260, 955], [130, 885], [55, 955], [85, 868], [50, 795],
  ];
  flatPlate(ctx, fishShadow, PAL.olive, { seed: 124, amp: 3.2, alpha: 0.85 });
  crachisSpatter(ctx, { x: 50, y: 770, w: 520, h: 200 }, PAL.oliveDark, { W: VW, count: 95, seed: 125, bias: 'bottom', clipPts: fishShadow, alpha: 0.65 });
  ctx.restore();
  ctx.restore();

  // MID plane (1.0x): Caricatured André Poisson in greyed mauve coat, nervous sweat, eager eyes!
  ctx.save();
  ctx.translate(pan, 0);
  drawLautrecCharacter(ctx, 560, 910, 1.52, {
    W: VW,
    facing: -1,
    coatColor: PAL.mauve,
    scarfColor: PAL.teal,
    hatType: 'bowler',
    hatColor: PAL.black,
    expression: 'worried',
    mustache: true,
    gesture: 'sweat',
    seed: 128,
    anim,
  });
  ctx.restore();

  // FG plane (1.24x): Cropped silhouette of Lustig's dark coat & monocle peeking from RIGHT edge!
  ctx.save();
  ctx.translate(pan * 1.24, 0);
  drawLautrecCharacter(ctx, 1020, 980, 1.85, {
    W: VW,
    facing: -1,
    coatColor: PAL.black,
    silhouetteOnly: true,
    hatType: 'tophat',
    seed: 129,
    anim,
  });
  ctx.restore();
}

// SHOT 06: TWIST 1 — Lustig's Genius Bribe Trick! Cropped Left Lustig Palm + Poisson Gaslight "AHA!"
function drawShot06(ctx, u, t2) {
  const pan = lerp(-38, 0, eo(u));
  const anim = (t2 * 0.48) % 1;

  // BG plane (0.78x): Deep muted bottle teal night salon + Parisian hanging gaslight sconce (offset high-right, ZERO halo behind head!)
  ctx.save();
  ctx.translate(pan * 0.78, 0);
  flatPlate(ctx, rectPts(-80, 0, VW + 160, VH), PAL.teal, { seed: 141, amp: 3.5 });
  dryBrushStreaks(ctx, 80, 520, 920, -0.05, PAL.tealDark, { W: VW, lines: 8, spread: 360, seed: 142, alpha: 0.36 });
  // Diagonal flat yellow gaslight beam from upper-center chandelier (flat colour plate + crachis edge, NO Mucha halo!)
  const beamW = lerp(160, 290, eo(seg(u, 0.25, 0.65)));
  const beam = [[490, 390], [560, 390], [640 + beamW, 1340], [340 - beamW * 0.35, 1340]];
  flatPlate(ctx, beam, PAL.yellow, { seed: 143, amp: 3.0, alpha: 0.88 });
  crachisSpatter(ctx, { x: 240, y: 400, w: 680, h: 920 }, PAL.yellowDark, {
    W: VW,
    count: 115,
    seed: 144,
    bias: 'edge-right',
    clipPts: beam,
    alpha: 0.58,
  });
  // Wrought-iron chandelier fixture at top center
  loadedBrushStroke(ctx, [[525, 300], [525, 390]], { W: VW, color: PAL.black, widthScale: 1.2, seed: 1441, dryTail: false });
  lithoShape(ctx, ellipsePts(525, 405, 58, 36, 16), PAL.paper, { W: VW, seed: 1442, widthScale: 0.9 });
  ctx.restore();

  // MID plane (1.0x): Poisson on right reacting with shock -> sudden relief! + Gleaming gold franc coin!
  ctx.save();
  ctx.translate(pan, 0);
  drawLautrecCharacter(ctx, 755, 860, 1.32, {
    W: VW,
    facing: -1,
    coatColor: PAL.mauve,
    scarfColor: PAL.orangeRed,
    hatType: 'bowler',
    expression: u < 0.42 ? 'worried' : 'shocked',
    mustache: true,
    seed: 145,
    anim,
  });

  // Glowing gold franc coin hovered above Lustig's upturned palm
  const coinPop = eo(seg(u, 0.32, 0.55));
  if (coinPop > 0.02) {
    const cy = lerp(940, 815, coinPop) + Math.sin(anim * TAU) * 8;
    const coin = ellipsePts(435, cy, 62, 62, 20);
    lithoShape(ctx, coin, PAL.yellow, { W: VW, seed: 146, widthScale: 1.1 });
    ctx.fillStyle = PAL.orangeRed;
    ctx.font = '400 56px "Lilita One", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₣', 435, cy + 4);
  }
  ctx.restore();

  // FG plane (1.24x): Large Lustig cropped boldly at LEFT edge leaning in with sly upturned gloved palm!
  ctx.save();
  ctx.translate(pan * 1.24, 0);
  drawLautrecCharacter(ctx, 130, 895, 1.82, {
    W: VW,
    facing: 1,
    coatColor: PAL.black,
    scarfColor: PAL.orangeRed,
    hatType: 'tophat',
    hatBand: PAL.yellow,
    expression: 'sly',
    monocle: true,
    gesture: 'palm',
    seed: 148,
    anim,
  });
  ctx.restore();
}

// SHOT 07: PAYOFF — Steam Locomotive Racing to Vienna + Cropped Foreground Suitcase of Francs!
function drawShot07(ctx, u, t2) {
  const pan = lerp(-68, 0, eo(u)); // dynamic lateral parallax settling on medium
  const anim = (t2 * 0.75) % 1;

  // BG plane (0.78x): Cream dusk sky + vermilion horizon band + dry-brush steam plumes
  ctx.save();
  ctx.translate(pan * 0.78, 0);
  flatPlate(ctx, rectPts(-120, 0, VW + 240, 820), PAL.paper, { seed: 161, amp: 3.0 });
  flatPlate(ctx, rectPts(-120, 740, VW + 240, 290), PAL.orangeRed, { seed: 162, amp: 3.2 });
  flatPlate(ctx, rectPts(-120, 1000, VW + 240, 920), PAL.olive, { seed: 163, amp: 3.2 });
  // Distant miniature Eiffel shrinking behind!
  drawEiffelTower(ctx, 185, 1015, 340, { W: VW, color: PAL.tealDark, accentColor: PAL.orangeRed, seed: 164 });
  // Dramatic sweeping dry-brush locomotive smoke across sky
  dryBrushStreaks(ctx, 80, 490, 960, -0.14, PAL.mauve, { W: VW, lines: 10, spread: 140, seed: 165, alpha: 0.45, thickness: 1.5 });
  dryBrushStreaks(ctx, 140, 560, 820, -0.10, PAL.black, { W: VW, lines: 6, spread: 80, seed: 166, alpha: 0.25, thickness: 1.2 });
  ctx.restore();

  // MID plane (1.0x): Bold 1920s Steam Train slicing right across frame + "PARIS → WINA" sign
  ctx.save();
  ctx.translate(pan, 0);
  const trainX = lerp(-65, 35, eo(u));
  ctx.save();
  ctx.translate(trainX, 0);
  // Boiler & cab in lithograph black + bottle teal accents
  const cab = rectPts(150, 700, 260, 310);
  const boiler = rectPts(395, 765, 420, 225);
  const stack = [[695, 765], [680, 620], [765, 620], [750, 765]];
  const cowcatcher = [[815, 920], [925, 1035], [815, 1035]];
  flatPlate(ctx, cab, PAL.teal, { seed: 168, amp: 2.5 });
  flatPlate(ctx, boiler, PAL.black, { seed: 169, amp: 2.5 });
  flatPlate(ctx, stack, PAL.black, { seed: 170, amp: 2.0 });
  flatPlate(ctx, cowcatcher, PAL.orangeRed, { seed: 171, amp: 2.0 });
  loadedBrushStroke(ctx, cab, { W: VW, color: PAL.black, widthScale: 1.15, seed: 172, closed: true, dryTail: false });
  // Cab window with yellow glow
  lithoShape(ctx, rectPts(210, 745, 130, 110), PAL.yellow, { W: VW, seed: 173, widthScale: 0.8 });
  // Driving wheels (vermilion + black rim)
  for (let i = 0; i < 3; i++) {
    const wx = 290 + i * 210;
    const wy = 1020;
    const wheel = ellipsePts(wx, wy, 72, 72, 18);
    lithoShape(ctx, wheel, PAL.orangeRed, { W: VW, seed: 174 + i, widthScale: 1.1 });
    flatPlate(ctx, ellipsePts(wx, wy, 26, 26, 12), PAL.yellow, { seed: 178 + i, amp: 1.0 });
  }
  // Railway tracks + flat cast shadow with crachis
  const trackShad = [[-120, 1085], [1160, 1085], [1160, 1185], [-120, 1185]];
  flatPlate(ctx, trackShad, PAL.black, { seed: 181, amp: 2.5 });
  crachisSpatter(ctx, { x: -40, y: 1080, w: 1120, h: 110 }, PAL.oliveDark, { W: VW, count: 95, seed: 182, bias: 'bottom', alpha: 0.65 });
  ctx.restore();
  ctx.restore();

  // FG plane (1.24x): Large Lustig cropped on RIGHT edge tipping top hat beside overflowing suitcase of francs!
  ctx.save();
  ctx.translate(pan * 1.24, 0);
  // Suitcase bulging with yellow & olive franc banknotes at lower-left foreground
  const casePts = [[120, 1090], [520, 1050], [545, 1265], [140, 1295]];
  lithoShape(ctx, casePts, PAL.orangeRedDark, { W: VW, seed: 184, widthScale: 1.2 });
  for (let b = 0; b < 5; b++) {
    const bx = 180 + b * 62;
    const by = 1045 - (b % 2) * 28 + Math.sin((anim + b * 0.2) * TAU) * 5;
    lithoShape(ctx, rectPts(bx, by, 76, 48), b % 2 === 0 ? PAL.yellow : PAL.paper, { W: VW, seed: 185 + b, widthScale: 0.65 });
  }
  drawLautrecCharacter(ctx, 955, 865, 1.72, {
    W: VW,
    facing: -1,
    coatColor: PAL.black,
    scarfColor: PAL.yellow,
    hatType: 'tophat',
    hatBand: PAL.orangeRed,
    expression: 'smug',
    monocle: true,
    gesture: 'tiphat',
    seed: 192,
    anim,
  });
  ctx.restore();
}

// SHOT 08: SILENCE — Quiet Parisian Rhythm Breath: Poisson Slumped Behind Empty Newspaper + Long Crachis Shadow
function drawShot08(ctx, u, t2) {
  const pan = lerp(-14, 0, eio(u)); // almost still — the film's one deliberate quiet breath!
  const anim = (t2 * 0.25) % 1;

  // BG plane (0.78x): Quiet cream stone wall + tall muted bottle teal Parisian window
  ctx.save();
  ctx.translate(pan * 0.78, 0);
  flatPlate(ctx, rectPts(-80, 0, VW + 160, 1140), PAL.paperWarm, { seed: 201, amp: 2.5 });
  flatPlate(ctx, rectPts(620, 340, 340, 680), PAL.teal, { seed: 202, amp: 2.8 });
  loadedBrushStroke(ctx, rectPts(620, 340, 340, 680), { W: VW, color: PAL.black, widthScale: 1.0, seed: 203, closed: true, dryTail: false });
  // Faint street lamp through window
  drawGaslight(ctx, 790, 560, 72, { W: VW, seed: 204 });
  // Empty wooden floor
  flatPlate(ctx, rectPts(-80, 1120, VW + 160, 800), PAL.mauve, { seed: 205, amp: 3.0 });
  dryBrushStreaks(ctx, 60, 1210, 960, 0.02, PAL.mauveDark, { W: VW, lines: 7, spread: 140, seed: 206, alpha: 0.30 });
  ctx.restore();

  // MID plane (1.0x): Giant flat cast shadow stretching across floor + slumped André Poisson!
  ctx.save();
  ctx.translate(pan, 0);
  const longShadow = [[260, 1140], [640, 1125], [960, 1265], [140, 1275]];
  flatPlate(ctx, longShadow, PAL.oliveDark, { seed: 207, amp: 2.6, alpha: 0.85 });
  crachisSpatter(ctx, { x: 140, y: 1120, w: 820, h: 160 }, PAL.black, { W: VW, count: 130, seed: 208, bias: 'edge-right', clipPts: longShadow, alpha: 0.65 });

  // Slumped Poisson looking down in humiliation
  drawLautrecCharacter(ctx, 470, 885, 1.38, {
    W: VW,
    facing: 1,
    coatColor: PAL.mauveDark,
    scarfColor: PAL.olive,
    hatType: 'bowler',
    expression: 'despair',
    mustache: true,
    seed: 209,
    anim,
  });

  // Blank newspaper held drooping in front of him ("0 BERITA")
  const blankNews = [[545, 885], [885, 920], [860, 1160], [520, 1135]];
  lithoShape(ctx, blankNews, PAL.paper, { W: VW, seed: 210, widthScale: 0.95 });
  ctx.fillStyle = PAL.mauveDark;
  ctx.font = '700 30px "IM Fell English", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDAK ADA BERITA', 704, 995);
  ctx.font = 'italic 28px "IM Fell English", Georgia, serif';
  ctx.fillText('...sunyi...', 704, 1052);
  ctx.restore();

  // FG plane (1.24x): Large dark cropped café column/silhouette on LEFT edge framing his isolation
  ctx.save();
  ctx.translate(pan * 1.24, 0);
  const col = [[-40, 0], [175, 0], [145, VH], [-40, VH]];
  flatPlate(ctx, col, PAL.black, { seed: 212, amp: 3.5 });
  dryBrushStreaks(ctx, 50, 720, 800, 1.57, PAL.oliveDark, { W: VW, lines: 5, spread: 80, seed: 213, alpha: 0.35 });
  ctx.restore();
}

// SHOT 09: CLIMAX NATIVE MOVE — Double-Plate Registration Snap ("×2") Eiffel Tower + Lustig Escaping!
function drawShot09(ctx, u, t2) {
  const pan = lerp(-52, 0, eo(u));
  const anim = (t2 * 0.85) % 1;
  // Native move: lithograph registration kick on double-sale impact!
  const kick = Math.exp(-u * 6.5) * Math.cos(u * 26) * 28;

  // BG plane (0.78x): Vibrant yellow & vermilion Belle Époque poster energy!
  ctx.save();
  ctx.translate(pan * 0.78, 0);
  flatPlate(ctx, rectPts(-90, 0, VW + 180, VH), PAL.yellow, { seed: 221, amp: 3.0 });
  dryBrushStreaks(ctx, 60, 520, 980, -0.18, PAL.yellowDark, { W: VW, lines: 9, spread: 340, seed: 222, alpha: 0.34 });
  ctx.restore();

  // MID plane (1.0x): SIGNATURE NATIVE MOVE — Double-Printed Eiffel Tower (Vermilion plate + Black plate offset!)
  ctx.save();
  ctx.translate(pan, 0);
  // First printed plate (vermilion orange-red, shifted left-up)
  ctx.save();
  ctx.translate(-56 - kick, -14);
  drawEiffelTower(ctx, 640, 1240, 840, { W: VW, color: PAL.orangeRed, accentColor: PAL.yellow, seed: 224 });
  ctx.restore();
  // Second printed plate (lithograph black, shifted right-down!)
  ctx.save();
  ctx.translate(42 + kick * 0.6, 8);
  drawEiffelTower(ctx, 640, 1240, 840, { W: VW, color: PAL.black, accentColor: PAL.paper, seed: 225 });
  ctx.restore();

  // Huge bold "×2" poster numeral stamped in cream & black
  ctx.save();
  ctx.translate(770, 540);
  ctx.rotate(0.10);
  const badge = ellipsePts(0, 0, 132, 118, 18);
  lithoShape(ctx, badge, PAL.paper, { W: VW, seed: 226, widthScale: 1.3 });
  ctx.fillStyle = PAL.orangeRed;
  ctx.font = '400 118px "Lilita One", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('×2', 0, 8);
  ctx.restore();

  // Ocean liner / escape silhouette bottom-right ("→ AMERIKA")
  const ship = [[640, 1190], [1060, 1180], [1030, 1265], [685, 1265]];
  lithoShape(ctx, ship, PAL.teal, { W: VW, seed: 228, widthScale: 0.9 });
  flatPlate(ctx, rectPts(760, 1120, 42, 70), PAL.orangeRed, { seed: 229, amp: 1.5 });
  flatPlate(ctx, rectPts(840, 1120, 42, 70), PAL.orangeRed, { seed: 230, amp: 1.5 });
  ctx.restore();

  // FG plane (1.24x): Large Lustig cropped on LEFT edge laughing & sprinting away!
  ctx.save();
  ctx.translate(pan * 1.24, 0);
  drawLautrecCharacter(ctx, 135, 900, 1.82, {
    W: VW,
    facing: 1,
    coatColor: PAL.black,
    scarfColor: PAL.orangeRed,
    hatType: 'tophat',
    hatBand: PAL.yellow,
    expression: 'smug',
    monocle: true,
    gesture: 'tiphat',
    seed: 235,
    anim,
  });
  ctx.restore();
}

// SHOT 10: SEAMLESS LOOP BOOKEND — Matches Shot 01 Composition Smoothly so Video Loops Effortlessly!
function drawShot10(ctx, u, t2) {
  // Smoothly glides right into Shot 01's exact start frame!
  const k = eio(u);
  const pan = lerp(34, -42, k);
  const anim = (t2 * 0.45) % 1;

  // BG plane (0.78x): Exact same twilight teal + warm yellow horizon plate as Shot 01 for seamless loop!
  ctx.save();
  ctx.translate(pan * 0.78, 0);
  flatPlate(ctx, rectPts(-80, 0, VW + 160, 560), PAL.teal, { seed: 11, amp: 4 });
  flatPlate(ctx, [[-80, 520], [1160, 480], [1160, 1080], [-80, 1090]], PAL.yellow, { seed: 113, amp: 4 });
  dryBrushStreaks(ctx, 40, 290, 980, -0.04, PAL.tealDark, { W: VW, lines: 8, spread: 160, seed: 12, alpha: 0.38 });
  dryBrushStreaks(ctx, 60, 680, 960, -0.02, PAL.yellowDark, { W: VW, lines: 7, spread: 150, seed: 13, alpha: 0.25 });
  crachisSpatter(ctx, { x: -20, y: 470, w: 1120, h: 120 }, PAL.tealDark, { W: VW, count: 110, seed: 131, bias: 'center', alpha: 0.52 });

  const roofs = [
    [-90, 1280], [-90, 1080], [90, 1060], [120, 990], [270, 990], [295, 1085],
    [520, 1070], [560, 1015], [720, 1020], [745, 1090], [1160, 1080], [1160, 1280],
  ];
  flatPlate(ctx, roofs, PAL.olive, { seed: 14, amp: 2.6 });
  crachisSpatter(ctx, { x: -40, y: 1010, w: 1140, h: 250 }, PAL.oliveDark, { W: VW, count: 140, seed: 15, bias: 'bottom', clipPts: roofs, alpha: 0.65 });
  ctx.restore();

  // MID plane (1.0x): Giant Eiffel Tower returning center-left
  ctx.save();
  ctx.translate(pan, 0);
  flatPlate(ctx, rectPts(-60, 1210, VW + 120, 720), PAL.paperWarm, { seed: 16, amp: 3.0 });
  dryBrushStreaks(ctx, 120, 1460, 820, 0.04, PAL.olive, { W: VW, lines: 7, spread: 140, seed: 17, alpha: 0.20 });
  drawEiffelTower(ctx, 375, 1235, 860, { W: VW, color: PAL.black, accentColor: PAL.yellow, seed: 18 });
  const eShadow = [[195, 1235], [555, 1235], [410, 1345], [70, 1340]];
  flatPlate(ctx, eShadow, PAL.olive, { seed: 19, amp: 2.5, alpha: 0.72 });
  crachisSpatter(ctx, { x: 70, y: 1230, w: 490, h: 120 }, PAL.black, { W: VW, count: 90, seed: 20, bias: 'edge-left', clipPts: eShadow, alpha: 0.55 });
  ctx.restore();

  // FG plane (1.24x): Large Lustig sliding smoothly back into Shot 01 Frame-0 position!
  ctx.save();
  ctx.translate(pan * 1.24, 0);
  drawLautrecCharacter(ctx, lerp(1030, 965, k), 880, 1.78, {
    W: VW,
    facing: -1,
    coatColor: PAL.black,
    scarfColor: PAL.orangeRed,
    hatType: 'tophat',
    hatBand: PAL.yellow,
    expression: 'sly',
    monocle: true,
    mustache: true,
    gesture: 'point',
    seed: 25,
    anim,
  });
  ctx.restore();
}

const SHOT_FNS = [
  drawShot01,
  drawShot02,
  drawShot03,
  drawShot04,
  drawShot05,
  drawShot06,
  drawShot07,
  drawShot08,
  drawShot09,
  drawShot10,
];

let lastTextBoxes = [];

function renderScene(idx, u, t2) {
  fillPaperGround(ctx, VW, VH);
  SHOT_FNS[idx](ctx, u, t2);
  drawPosterFrame(ctx);

  const sc = SCENES[idx];
  drawPosterBanner(ctx, VW, sc.banner, sc.tag, { seed: 900 + idx * 10, accent: idx % 2 === 0 ? PAL.orangeRed : PAL.teal, y: 190 });
  const line = activeChunk(sc, u);
  const capBox = drawCaptionStrip(ctx, VW, VH, line, { seed: 950 + idx * 10, highlightWord: sc.highlight, yFrac: 0.735 });
  return { banner: sc.banner, line, capBox };
}

// Native lithographic brush-sweep transition between shots (0.14s, zero blank frames!)
window.render = function render(t) {
  ensureSize();
  const tt = clamp(t, 0, DUR);
  const { sc, idx } = getSceneAt(tt);
  const dur = Math.max(0.001, sc.t1 - sc.t0);
  const u = clamp((tt - sc.t0) / dur);
  const t2 = onTwos(tt);

  ctx.save();
  ctx.scale(canvas.width / VW, canvas.height / VH);

  const info = renderScene(idx, u, t2);

  // Brief crisp litho plate wipe edge at start of shots 2..10 (no black frames!)
  const transDur = 0.14;
  if (idx > 0 && tt - sc.t0 < transDur) {
    const p = ss((tt - sc.t0) / transDur);
    const edgeX = lerp(0, VW + 120, p);
    // Bold loaded brush ink edge sweeping off-screen
    loadedBrushStroke(
      ctx,
      [
        [edgeX, -40],
        [edgeX - 30, VH * 0.5],
        [edgeX + 18, VH + 40],
      ],
      { W: VW, color: PAL.black, widthScale: 5.5, seed: 700 + idx, dryTail: false }
    );
  }

  ctx.restore();

  // Populate TEXTS for Lemo-Opuscar readcheck.mjs
  const sx = canvas.width / VW;
  const sy = canvas.height / VH;
  lastTextBoxes = [
    { id: `${sc.id}_banner`, text: info.banner, x0: 86 * sx, y0: 190 * sy, x1: 994 * sx, y1: 314 * sy },
  ];
  if (info.capBox) {
    lastTextBoxes.push({
      id: `${sc.id}_cap_${info.line.slice(0, 12)}`,
      text: info.line,
      x0: info.capBox.x0 * sx,
      y0: info.capBox.y0 * sy,
      x1: info.capBox.x1 * sx,
      y1: info.capBox.y1 * sy,
    });
  }
};

window.TEXTS = function TEXTS(t) {
  window.render(t);
  return lastTextBoxes;
};

window.DUR = DUR;
window.EV = EV;

// Wait for bundled Lemo-Opuscar fonts (IM Fell English + Lilita One) before READY = true
(async () => {
  try {
    await document.fonts.ready;
  } catch {}
  window.READY = true;
  window.render(0.5);
})();
