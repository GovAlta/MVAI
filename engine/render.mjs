// render.mjs — headless, frame-exact renderer for seekable films.
// node engine/render.mjs films/v1/index.html --out out/v1.mp4 [--fps 30] [--dur 33.3] [--sub 1]
//   [--workers 8] [--audio audio/track.mp3] [--from 0] [--to DUR] [--scale 1] [--crf 16] [--restarts 3]
// The page must expose window.seek(t), window.__ready and window.__meta {W,H,FPS,DUR}.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, renameSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const argv = process.argv.slice(2);
const file = argv[0];
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const url = /^https?:/.test(file) ? file : pathToFileURL(path.resolve(file)).href;

const probe = await chromium.launch({ args: ['--disable-gpu'] });
const pp = await probe.newPage({ viewport: { width: 1920, height: 1080 } });
await pp.goto(url); await pp.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const meta = await pp.evaluate(() => window.__meta); await probe.close();

const FPS = Number(opt('fps', meta.FPS)), DUR = Number(opt('dur', meta.DUR)), SUB = Number(opt('sub', 1));
const FROM = Number(opt('from', 0)), TO = Number(opt('to', DUR)), WORKERS = Number(opt('workers', 8));
const SCALE = Number(opt('scale', 1)), CRF = opt('crf', '16');
const out = path.resolve(opt('out', 'out/film.mp4')), audio = opt('audio', null);
const PROGRESS = argv.includes('--progress'), PREVIEW = opt('preview', null);
// --samples <sec> --samples-dir <dir>: design pass first — every worker renders its share of keyframes (one every <sec> s)
// as 480 px JPEGs before its frame range, so a UI can show the whole film's storyboard within seconds. Prints SAMPLE <t> <done>/<total>.
const SAMPLE_EVERY = Number(opt('samples', 0)), SAMPLE_DIR = opt('samples-dir', null);
// frame handoff format: jpeg (default, q 0.95, 5-10x faster than PNG; the H.264 encode is lossy anyway) or png (lossless archival)
const FMT = opt('format', 'jpeg'), Q = Number(opt('quality', 0.95));
// --gl: use SwiftShader WebGL (needed for three.js/WebGL films); default off = plain CPU Skia raster, much faster for 2D canvas
const GL = argv.includes('--gl');
const LAUNCH = { args: GL ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-compositing'] };
let done = 0, lastPrev = 0; const tStart = Date.now();
const W = Math.round(meta.W * SCALE / 2) * 2, H = Math.round(meta.H * SCALE / 2) * 2;
const f0 = Math.round(FROM * FPS), f1 = Math.round(TO * FPS); // frames f0..f1-1
const tmp = out + '.parts'; mkdirSync(tmp, { recursive: true }); mkdirSync(path.dirname(out), { recursive: true });

// a renderer crash (out of memory on a small machine, e.g. a slice full of 1080p video frames) must not lose the slice: the worker opens a
// fresh browser and retries the same frame. Every frame is drawn from its timestamp alone, so the output is identical. --restarts N (default 3).
const RESTARTS = Number(opt('restarts', 3)), CRASH = /Target crashed|Target closed|Page crashed|has been closed|Browser closed|Navigation failed because page crashed|Protocol error/i;
async function worker(k, a, b) {
  let browser = null, page = null, restarts = 0;
  const open = async () => {
    if (browser) await browser.close().catch(() => {});
    browser = await chromium.launch(LAUNCH);
    page = await browser.newPage({ viewport: { width: meta.W, height: meta.H } });
    await page.goto(url); await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  };
  const ev = async (fn, arg) => {   // page.evaluate that survives a renderer crash
    for (;;) {
      try { return await page.evaluate(fn, arg); }
      catch (e) {
        if (!CRASH.test(String(e.message)) || restarts >= RESTARTS) throw e;
        restarts++; console.error(`render.mjs: worker ${k} renderer crashed (${String(e.message).split('\n')[0].slice(0, 120)}); new browser, retry ${restarts}/${RESTARTS}`);
        if (PROGRESS) console.log(`RESTART ${k} ${restarts}`);
        await open();
      }
    }
  };
  await open();
  const part = path.join(tmp, `p${String(k).padStart(3, '0')}.mp4`);
  if (SAMPLE_EVERY > 0 && SAMPLE_DIR) for (let i = k; i < sampleTimes.length; i += WORKERS) {   // design pass: this worker's keyframes
    const t = sampleTimes[i];
    const jpg = await ev(async (t) => { await window.seek(t); const c = document.getElementById('c'), p = document.createElement('canvas'); p.width = 480; p.height = Math.round(480 * c.height / c.width); p.getContext('2d').drawImage(c, 0, 0, p.width, p.height); return p.toDataURL('image/jpeg', 0.8).split(',')[1]; }, t);
    const f = path.join(SAMPLE_DIR, `${t.toFixed(1)}.jpg`); writeFileSync(f + '.tmp', Buffer.from(jpg, 'base64')); renameSync(f + '.tmp', f);
    samplesDone++; if (PROGRESS) console.log(`SAMPLE ${t.toFixed(1)} ${samplesDone}/${sampleTimes.length}`);
  }
  if (PROGRESS) console.log(`SEG ${k} ${(a / FPS).toFixed(2)} ${(b / FPS).toFixed(2)} ${(a / FPS).toFixed(2)}`);
  const vf = [SUB > 1 ? `tmix=frames=${SUB},select='eq(mod(n\\,${SUB})\\,${SUB - 1})',setpts=N/${FPS}/TB` : null, SCALE !== 1 ? `scale=${W}:${H}:flags=lanczos` : null].filter(Boolean).join(',') || 'null';
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', FMT === 'png' ? 'png' : 'mjpeg', '-framerate', String(FPS * SUB), '-i', '-', '-vf', vf, '-r', String(FPS),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', CRF, '-pix_fmt', 'yuv420p', part], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < b; f++) for (let s = 0; s < SUB; s++) {
    const t = (f + (s - (SUB - 1)) / SUB * 0.5) / FPS; // subframes spread over half a frame (180° shutter)
    const b64 = await ev(async ([t, fmt, q]) => { await window.seek(Math.max(0, t)); return document.getElementById('c').toDataURL(fmt === 'png' ? 'image/png' : 'image/jpeg', q).split(',')[1]; }, [t, FMT, Q]);
    const buf = Buffer.from(b64, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (s === SUB - 1) {
      done++;
      if (PROGRESS && done % 10 === 0) { const el = (Date.now() - tStart) / 1000; console.log(`PROGRESS ${done} ${f1 - f0} ${(done / el).toFixed(1)}`); }
      if (PROGRESS && (f - a) % 15 === 14) console.log(`SEG ${k} ${(a / FPS).toFixed(2)} ${(b / FPS).toFixed(2)} ${((f + 1) / FPS).toFixed(2)}`);   // this worker's playhead
      if (PREVIEW && Date.now() - lastPrev > 1500) {   // a small JPEG of the frame just rendered, for live UIs
        lastPrev = Date.now();
        const jpg = await page.evaluate(() => { const c = document.getElementById('c'), p = document.createElement('canvas'); p.width = 640; p.height = Math.round(640 * c.height / c.width); p.getContext('2d').drawImage(c, 0, 0, p.width, p.height); return p.toDataURL('image/jpeg', 0.72).split(',')[1]; }).catch(() => null);   // a live-UI extra: a crash here is handled by the next frame
        if (jpg) { writeFileSync(PREVIEW + '.tmp', Buffer.from(jpg, 'base64')); renameSync(PREVIEW + '.tmp', PREVIEW);
          if (PROGRESS) console.log(`PREVIEW ${f} ${(f / FPS).toFixed(2)}`); }
      }
    }
  }
  if (PROGRESS) console.log(`SEG ${k} ${(a / FPS).toFixed(2)} ${(b / FPS).toFixed(2)} ${(b / FPS).toFixed(2)}`);
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await browser.close();
  return part;
}

// keyframes sit on one global grid (0.5, 0.5 + every, ...) so slices rendered on different machines line up
const sampleTimes = []; let samplesDone = 0;
if (SAMPLE_EVERY > 0 && SAMPLE_DIR) { mkdirSync(SAMPLE_DIR, { recursive: true }); for (let t = 0.5 + Math.max(0, Math.ceil((FROM - 0.5) / SAMPLE_EVERY - 1e-9)) * SAMPLE_EVERY; t < TO - 0.25 && t < DUR - 0.25; t += SAMPLE_EVERY) sampleTimes.push(Math.round(t * 10) / 10); if (PROGRESS) console.log(`SAMPLES ${sampleTimes.length} ${SAMPLE_EVERY}`); }
const n = f1 - f0, per = Math.ceil(n / WORKERS), jobs = [];
const t0 = Date.now();
for (let k = 0; k < WORKERS; k++) { const a = f0 + k * per, b = Math.min(f1, a + per); if (a < b) jobs.push(worker(k, a, b)); }
const parts = await Promise.all(jobs);
writeFileSync(path.join(tmp, 'list.txt'), parts.map((p) => `file '${p}'`).join('\n'));
const silent = audio ? path.join(tmp, 'silent.mp4') : out;
await new Promise((r) => spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-c', 'copy', silent], { stdio: 'inherit' }).on('close', r));
if (audio) {
  const ss = String(FROM);
  await new Promise((r) => spawn('ffmpeg', ['-loglevel', 'error', '-y', '-i', silent, '-ss', ss, '-t', String(TO - FROM), '-i', audio, '-map', '0:v', '-map', '1:a',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' }).on('close', r));
}
rmSync(tmp, { recursive: true, force: true });
console.log(`rendered ${n} frames (${W}x${H} @${FPS}fps, sub ${SUB}) in ${((Date.now() - t0) / 1000).toFixed(1)}s → ${out}`);
