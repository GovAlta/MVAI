// render-worker.mjs — one Cloud Run Job task: render one time slice of one film, then exit (billing stops with it).
//   The service (server.mjs, MV_RENDER_BACKEND=cloudrun) starts an execution of the job `mv-render` with N tasks; task k renders frames
//   [k*per, (k+1)*per) of the film, silent, with the same encoder settings as a local render, so the service can join the slices with
//   `ffmpeg -f concat -c copy` and add the audio once.
// In:  env MV_RENDER_ID, MV_JOB_ID, MV_STYLE, MV_BUCKET, MV_PREFIX (the job's files), MV_FPS, MV_DUR, MV_SCALE, MV_CRF, MV_SAMPLES (keyframe every s),
//      MV_WORKERS (browsers in this task), CLOUD_RUN_TASK_INDEX / CLOUD_RUN_TASK_COUNT / CLOUD_RUN_TASK_ATTEMPT (set by Cloud Run), DATABASE_URL
//      MV_VIDEO_WORKERS (browsers when the slice shows video frame sequences, default 1: two 1080p frame caches overrun a 4 GiB task)
//      Dry run on a workstation: MV_LOCAL_DIR=<a job dir> (read the job files from disk instead of the bucket, no Postgres, the slice stays
//      at MV_LOCAL_OUT or /tmp/seg.mp4), e.g.
//      MV_LOCAL_DIR=jobs/<id> MV_JOB_ID=<id> MV_STYLE=goa-dark MV_RENDER_ID=t MV_FPS=30 MV_DUR=323.66 CLOUD_RUN_TASK_INDEX=19 CLOUD_RUN_TASK_COUNT=81 node app/render-worker.mjs
// Out: <prefix>render-segs/<render id>/<k>.mp4 in the job's bucket; progress, the latest preview frame and keyframes in Postgres
//      (mv_render_tasks / mv_render_samples), which the service relays to the browser exactly like a local render.
import { Storage } from '@google-cloud/storage';
import pg from 'pg';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { copyFileSync, createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// MV_SLICES / MV_SLICE_COUNT: a second execution that re-renders only the slices a first one lost (task i renders slice MV_SLICES[i] of MV_SLICE_COUNT)
const E = process.env, SLICES = E.MV_SLICES ? E.MV_SLICES.split(',').map(Number) : null, IDX = Number(E.CLOUD_RUN_TASK_INDEX || 0);
const K = SLICES ? SLICES[IDX] : IDX, N = SLICES ? Number(E.MV_SLICE_COUNT) : Number(E.CLOUD_RUN_TASK_COUNT || 1), ATTEMPT = Number(E.CLOUD_RUN_TASK_ATTEMPT || 0) + (SLICES ? 1 : 0);
const RID = E.MV_RENDER_ID, JOB = E.MV_JOB_ID, STYLE = E.MV_STYLE, FPS = Number(E.MV_FPS || 30), DUR = Number(E.MV_DUR);
const LOCAL = E.MV_LOCAL_DIR ? path.resolve(E.MV_LOCAL_DIR) : null;   // dry run: job files from disk, no bucket, no Postgres
const t0 = Date.now(), say = (event, x = {}) => console.log(JSON.stringify({ component: 'mv-render', event, render: RID, task: K, of: N, attempt: ATTEMPT, s: +((Date.now() - t0) / 1000).toFixed(1), ...x }));
const pool = LOCAL ? null : new pg.Pool({ connectionString: E.DATABASE_URL, max: 2 });
pool?.on('error', (e) => say('db_idle_client_error', { code: e.code || null }));   // a dropped idle connection must not end the task
const q = (sql, a) => (pool ? pool.query(sql, a) : Promise.resolve({ rows: [] }));
const bucket = LOCAL ? null : new Storage({ projectId: E.MV_GCP_PROJECT || undefined }).bucket(E.MV_BUCKET);

// this task's slice, in whole frames
const F = Math.round(DUR * FPS), per = Math.ceil(F / N), a = Math.min(F, K * per), b = Math.min(F, a + per);
async function row(set) {
  if (!pool) { const { preview, ...x } = set; return say('row', x); }
  const cols = Object.keys(set), vals = Object.values(set);
  // progress (no state): a plain update. An upsert without state is refused before its conflict clause (state is not null)
  if (!('state' in set)) return q(`update mv_render_tasks set ${cols.map((c, i) => `${c} = $${i + 3}`).join(', ')}, updated = now() where render_id = $1 and task = $2`, [RID, K, ...vals]);
  await q(`insert into mv_render_tasks (render_id, task, ${cols.join(', ')}, updated) values ($1, $2, ${cols.map((_, i) => `$${i + 3}`).join(', ')}, now())
    on conflict (render_id, task) do update set ${cols.map((c, i) => `${c} = $${i + 3}`).join(', ')}, updated = now()`, [RID, K, ...vals]);
}

function walk(root, rel = '') {   // relative paths of every file under root
  return readdirSync(path.join(root, rel), { withFileTypes: true }).flatMap((d) => d.isDirectory() ? walk(root, path.join(rel, d.name)) : [path.join(rel, d.name)]);
}
// the video frame sequences of a deck timeline: [{ id, t0, t1, dir: 'assets/<id>/' }] (none for song films or decks without video)
function videoScenes(file) {
  try {
    const src = readFileSync(file, 'utf8'), T = JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1));
    return (T.scenes || []).filter((s) => s.image?.video?.dir).map((s) => ({ id: s.id, t0: s.t0, t1: s.t1, dir: s.image.video.dir.replace(/^(\.\.\/)+/, '').replace(/\/?$/, '/') }));
  } catch { return []; }
}

if (!Number.isInteger(K) || !(N > 0)) { say('no_slice', { slices: E.MV_SLICES || null }); process.exit(0); }
try {
  await row({ state: 'booting', a, b, total: b - a });
  say('boot', { frames: [a, b] });
  if (a >= b) { await row({ state: 'done', seg: null }); say('empty'); await pool?.end(); process.exit(0); }

  // 1. the job's inputs: only what this slice's page draws. /tmp is memory on Cloud Run, so every byte fetched is a byte Chrome cannot use.
  //    Never: finished outputs, the sources, audio media (slices are silent; the service adds the track once). Video frame sequences
  //    (image.video, assets/<id>/00001.jpg ...): all frames only for scenes that overlap the slice (with the 1.2 s transition margin
  //    deck.js prepares for), else the first frame (the scene's poster image).
  const dir = path.join(LOCAL ? (E.MV_LOCAL_TMP || '/tmp/mv-local-job') : '/tmp/job', JOB);
  const files = LOCAL ? walk(LOCAL).map((rel) => ({ rel, size: statSync(path.join(LOCAL, rel)).size, get: (abs) => copyFileSync(path.join(LOCAL, rel), abs) }))
    : (await bucket.getFiles({ prefix: E.MV_PREFIX }))[0].map((f) => ({ rel: f.name.slice(E.MV_PREFIX.length), size: Number(f.metadata?.size || 0), get: (abs) => f.download({ destination: abs }) }));
  const fetchAll = async (list) => {   // bounded concurrency (the storage client warns and slows down past ~10 parallel streams)
    let i = 0; await Promise.all(Array.from({ length: Math.min(16, list.length) }, async () => {
      while (i < list.length) { const f = list[i++], abs = path.join(dir, f.rel); mkdirSync(path.dirname(abs), { recursive: true }); await f.get(abs); }
    }));
  };
  const base = files.filter((f) => f.rel && !/^(out|render-segs|src)\//.test(f.rel) && !/^audio\/(scenes\/|.*\.(mp3|wav|m4a|aac|flac|ogg)$)/i.test(f.rel));
  await fetchAll(base.filter((f) => f.rel.startsWith('content/')));
  const vids = videoScenes(path.join(dir, 'content/timeline.js')), lo = a / FPS - 1.5, hi = b / FPS + 1.5;
  const skipDirs = vids.filter((v) => v.t1 < lo || v.t0 > hi).map((v) => v.dir).filter((d) => !vids.some((w) => w.dir === d && !(w.t1 < lo || w.t0 > hi)));
  const want = base.filter((f) => !f.rel.startsWith('content/') && !skipDirs.some((d) => f.rel.startsWith(d) && !/\/0*1\.\w+$/.test(f.rel)));
  await fetchAll(want);
  const inSlice = vids.filter((v) => !(v.t1 < lo || v.t0 > hi));
  const bytes = [...base.filter((f) => f.rel.startsWith('content/')), ...want].reduce((s, f) => s + f.size, 0);
  say('inputs', { listed: files.length, fetched: want.length + base.filter((f) => f.rel.startsWith('content/')).length, mb: +(bytes / 1048576).toFixed(1), video_scenes: inSlice.map((v) => v.id) });

  // 2. serve the film page the way the service does (/jobs/<id>/engine, fonts, assets, audio, content, films)
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
  const inside = (base, rel) => { const p = path.resolve(base, rel); return p.startsWith(path.resolve(base) + path.sep) ? p : null; };
  const srv = http.createServer((req, res) => {
    const m = decodeURIComponent(new URL(req.url, 'http://x').pathname).match(/^\/jobs\/[a-f0-9]{12}\/(.*)$/); let f = null;
    if (m) {
      if (m[1].startsWith('engine/')) f = inside(path.join(ROOT, 'engine'), m[1].slice(7));
      else if (m[1].startsWith('node_modules/@fontsource/')) f = inside(path.join(ROOT, 'node_modules'), m[1].slice(13));
      else f = inside(dir, m[1]);
    }
    if (!f || !existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); createReadStream(f).pipe(res);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${srv.address().port}/jobs/${JOB}/films/${STYLE}/index.html`;

  // 3. render the slice (silent); progress, preview frame and keyframes go to Postgres
  //    browsers: MV_WORKERS, but MV_VIDEO_WORKERS (1) when the slice shows video frames, and 1 on a retry (Cloud Run's, or a MV_SLICES execution)
  const workers = ATTEMPT > 0 ? 1 : inSlice.length ? Number(E.MV_VIDEO_WORKERS || 1) : Number(E.MV_WORKERS || 2);
  const out = LOCAL ? (E.MV_LOCAL_OUT || '/tmp/seg.mp4') : '/tmp/seg.mp4', prev = '/tmp/live.jpg', sdir = '/tmp/samples';
  const args = [path.join(ROOT, 'engine/render.mjs'), url, '--out', out, '--from', String(a / FPS), '--to', String(b / FPS), '--fps', String(FPS),
    '--workers', String(workers), '--progress', '--preview', prev, '--crf', E.MV_CRF || '16'];
  if (E.MV_SCALE && E.MV_SCALE !== '1') args.push('--scale', E.MV_SCALE);
  if (Number(E.MV_SAMPLES) > 0) args.push('--samples', E.MV_SAMPLES, '--samples-dir', sdir);
  await row({ state: 'rendering' }); const tr = Date.now();
  say('render', { workers });
  let done = 0, fps = 0, playhead = a / FPS, last = 0, pv = null, writes = Promise.resolve();
  const flush = (force) => {
    if (!force && Date.now() - last < 1200) return; last = Date.now();
    const set = { done, fps, playhead }; if (pv !== null && existsSync(prev)) { set.preview = readFileSync(prev); set.preview_t = pv; pv = null; }
    writes = writes.then(() => row(set)).catch((e) => say('progress_write_failed', { error: e.message }));
  };
  await new Promise((resolve, reject) => {
    const p = spawn('node', args, { cwd: ROOT }); let err = '', buf = '';
    p.stdout.on('data', (d) => {
      buf += d; let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1); let m;
        if ((m = line.match(/^PROGRESS (\d+) (\d+) ([\d.]+)/))) { done = +m[1]; fps = +m[3]; flush(); }
        else if ((m = line.match(/^SEG \d+ [\d.]+ [\d.]+ ([\d.]+)/))) playhead = Math.max(playhead, +m[1]);
        else if ((m = line.match(/^PREVIEW \d+ ([\d.]+)/))) pv = +m[1];
        else if ((m = line.match(/^SAMPLE ([\d.]+)/))) { const t = +m[1], f = path.join(sdir, `${t.toFixed(1)}.jpg`);
          if (existsSync(f)) { const jpg = readFileSync(f); writes = writes.then(() => q(`insert into mv_render_samples (render_id, t, jpg) values ($1, $2, $3) on conflict do nothing`, [RID, t, jpg])).catch(() => {}); } }
        else if ((m = line.match(/^RESTART (\d+) (\d+)/))) say('browser_restart', { worker: +m[1], restart: +m[2] });
        else if (/rendered \d+ frames/.test(line)) say('rendered', { line: line.replace(/→.*/, '').trim(), render_s: +((Date.now() - tr) / 1000).toFixed(1) });
      }
    });
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`render.mjs exited ${code}: ${err.slice(-500)}`))));
  });
  done = b - a; flush(true); await writes; srv.close();

  // 4. upload the slice
  const seg = `${E.MV_PREFIX || ''}render-segs/${RID.replace(/[^\w.-]/g, '_')}/${String(K).padStart(3, '0')}.mp4`, tu = Date.now();
  if (bucket) await bucket.upload(out, { destination: seg, resumable: false, metadata: { cacheControl: 'no-store' } });
  await row({ state: 'done', seg: bucket ? seg : out, done: b - a });
  say('done', { seconds_of_video: +((b - a) / FPS).toFixed(2), fps: +((b - a) / ((Date.now() - t0) / 1000)).toFixed(1), upload_s: +((Date.now() - tu) / 1000).toFixed(1), workers });
  await pool?.end(); process.exit(0);
} catch (e) {
  say('error', { error: String(e.message || e).slice(0, 500) });
  await row({ state: 'error', error: String(e.message || e).slice(0, 500) }).catch(() => {});
  await pool?.end().catch(() => {}); process.exit(1);   // Cloud Run retries the task (max-retries) before the execution fails
}
