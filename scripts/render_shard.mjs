// Distributed 4K 120 FPS Shard Renderer for Lemo-Opuscar
// Run from inside $LEMO_LIB so imports from ./core/render/page.mjs work seamlessly:
//   node /path/to/render_shard.mjs <film_dir> --shard 0 --shards 16 --fps 120 --size 2160x3840 --workers 3 --out seg_00.mp4
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { spawn, execFileSync } from 'child_process';

const lemoLib = process.env.LEMO_LIB || process.cwd();
const pageMod = await import(pathToFileURL(path.join(lemoLib, 'core/render/page.mjs')).href);
const { openDemo, closeServer, requireDemo, takeSize, GL_LOST_HELP, glLost } = pageMod;

const args = process.argv.slice(2);
const { w: W, h: H } = takeSize(args);
const opt = (k, d) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};

const dir = args[0];
requireDemo(dir);
const FPS = +opt('--fps', 120);
const SHARD = +opt('--shard', 0);
const SHARDS = +opt('--shards', 16);
const WK = +opt('--workers', 3);
const Q = opt('--q', '');
const out = path.resolve(opt('--out', path.join(dir, 'out', `seg_${String(SHARD).padStart(2, '0')}.mp4`)));

if (!(FPS > 0) || !Number.isInteger(SHARD) || !Number.isInteger(SHARDS) || SHARD < 0 || SHARD >= SHARDS) {
  console.error('Invalid --fps / --shard / --shards');
  process.exit(2);
}

fs.mkdirSync(path.dirname(out), { recursive: true });

const probe = await openDemo(dir, { w: W, h: H, q: Q, gl: false });
const DUR = await probe.page.evaluate(() => window.DUR);
await probe.browser.close();
if (!(DUR > 0)) {
  console.error(`Invalid window.DUR: ${DUR}`);
  closeServer();
  process.exit(1);
}

const TOTAL = Math.round(DUR * FPS);
const perShard = Math.ceil(TOTAL / SHARDS);
const shardStart = SHARD * perShard;
const shardEnd = Math.min(TOTAL, shardStart + perShard);

if (shardStart >= shardEnd) {
  console.log(`[shard ${SHARD}/${SHARDS}] Empty shard (0 frames), skipping.`);
  closeServer();
  process.exit(0);
}

const shardCount = shardEnd - shardStart;
const perWorker = Math.ceil(shardCount / WK);
const segDir = fs.mkdtempSync(path.join(path.dirname(out), `.shard${SHARD}_`));
const t0 = Date.now();
console.log(`[shard ${SHARD}/${SHARDS}] Rendering frames ${shardStart}..${shardEnd - 1} (${shardCount} frames @ ${W}x${H} ${FPS}fps, ${WK} workers)`);

const partFiles = [];
await Promise.all(
  [...Array(WK)].map(async (_, w) => {
    const a = shardStart + w * perWorker;
    const b = Math.min(shardEnd, a + perWorker);
    if (a >= b) return;
    const partName = `w_${w}.mp4`;
    partFiles[w] = partName;

    const { browser, page } = await openDemo(dir, { w: W, h: H, q: Q, gl: false });
    const ff = spawn(
      'ffmpeg',
      [
        '-y', '-loglevel', 'error',
        '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p',
        partName,
      ],
      { cwd: segDir, stdio: ['pipe', 'inherit', 'inherit'] }
    );

    const closed = new Promise(resolve => ff.on('close', resolve));
    for (let f = a; f < b; f++) {
      await page.evaluate(t => window.render(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
      if (!ff.stdin.write(buf)) {
        await Promise.race([new Promise(r => ff.stdin.once('drain', r)), closed]);
      }
      if ((f - a) % 100 === 0) {
        console.log(`  [shard ${SHARD} w${w}] ${f - a}/${b - a} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
      }
      if ((f - a) % 120 === 119) {
        const lost = await glLost(page);
        if (lost) throw new Error(`WebGL lost: ${GL_LOST_HELP}`);
      }
    }
    ff.stdin.end();
    const code = await closed;
    await browser.close();
    if (code !== 0) throw new Error(`ffmpeg worker ${w} exited with ${code}`);
  })
);

const validParts = partFiles.filter(Boolean);
const listPath = path.join(segDir, 'list.txt');
fs.writeFileSync(listPath, validParts.map(f => `file '${f}'`).join('\n'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', out], {
  cwd: segDir,
  stdio: 'inherit',
});
fs.rmSync(segDir, { recursive: true, force: true });
closeServer();
console.log(`[shard ${SHARD}/${SHARDS}] Done -> ${out} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
