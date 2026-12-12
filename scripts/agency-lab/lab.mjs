// agency lab: compile a kit spec (silent, timed placeholder words) into a job folder the deck engine reads, serve it with the live
// engine, and capture contact sheets.  node lab.mjs <spec.json> [--theme agency-light] [--at 0.12,0.5,0.92] [--out sheet.png] [--w 560]
//   [--cols 3] [--only type1,type2] [--video out.mp4]   (paths relative to cwd)
import http from 'node:http'; import { createReadStream, existsSync, statSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import path from 'node:path';
import { spawnSync } from 'node:child_process';
const REPO = process.env.MV_REPO || path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), LAB = path.dirname(new URL(import.meta.url).pathname);
const { chromium } = await import(REPO + '/node_modules/playwright/index.mjs');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const specPath = path.resolve(argv[0]), spec = JSON.parse(readFileSync(specPath, 'utf8')), specDir = path.dirname(specPath);
const theme = opt('theme', spec.theme || 'agency-light'), JOB = opt('job', 'a9e1c0de0001'), DIR = path.join(LAB, 'job', JOB);
for (const d of ['content', 'films/' + theme, 'assets']) mkdirSync(path.join(DIR, d), { recursive: true });
// ---- compile (a small stand-in for pipeline/deck_build.py: durations, placeholder word timings, icons, images) ----
const icon = (n) => (n && !String(n).includes('/') ? `/lucide/${String(n).replace(/^icon:/, '')}.svg` : n);
const fixIcons = (o) => { if (Array.isArray(o)) o.forEach(fixIcons); else if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (k === 'icon' && typeof o[k] === 'string') o[k] = icon(o[k]); else fixIcons(o[k]); } };
const dims = (f) => { try { const r = spawnSync('python3', ['-I', '-c', 'import sys; from PIL import Image; print(*Image.open(sys.argv[1]).size)', f], { encoding: 'utf8' }); const [w, h] = r.stdout.trim().split(' ').map(Number); return w && h ? { w, h } : null; } catch { return null; } };
const img = (ref) => { if (!ref) return null; let f = path.resolve(specDir, ref.upload || ref.src || ref); if (!existsSync(f)) f = path.resolve(specDir, 'assets', ref.upload || ref.src || ref); const ext = path.extname(f), name = path.basename(f);
  if (existsSync(f)) writeFileSync(path.join(DIR, 'assets', name), readFileSync(f)); const d = existsSync(f) ? dims(f) : null; return { src: `../../assets/${name}`, w: ref.w || (d && d.w) || 1600, h: ref.h || (d && d.h) || 1000, kind: ref.kind || 'screenshot' }; };
let t = 0; const scenes = [];
spec.scenes.forEach((s0, i) => {
  const s = JSON.parse(JSON.stringify(s0)); fixIcons(s); const dur = s.duration || 6, t0 = t, t1 = t + dur;
  const ws = String(s.narration || '').split(/\s+/).filter(Boolean), lead = 0.5, span = Math.max(0.5, dur - lead - 0.6);
  s.words = ws.map((w, k) => ({ w, s: +(t0 + lead + span * k / Math.max(1, ws.length)).toFixed(3), e: +(t0 + lead + span * (k + 0.8) / Math.max(1, ws.length)).toFixed(3) }));
  s.voice = ws.length ? { t0: t0 + lead, t1: t0 + lead + span } : null;
  if (s.image) s.image = typeof s.image === 'string' && spec.assets && spec.assets[s.image] ? img(spec.assets[s.image]) : img(s.image);   // an asset id, as the build resolves it
  Object.assign(s, { id: s.id || 's' + (i + 1), index: i, t0, t1 }); scenes.push(s); t = t1;
});
const assets = {}; for (const [k, v] of Object.entries(spec.assets || {})) assets[k] = img(v);
const TL = { mode: 'deck', W: 1920, H: 1080, FPS: 30, duration: t, theme, kit: spec.kit, kit_options: spec.kit_options || {}, assets, captions: spec.captions === true,
  title: spec.title || '', classification: spec.classification || 'Unclassified', marking: spec.marking ?? false, scenes, meta: { title: spec.title } };
writeFileSync(path.join(DIR, 'content/timeline.js'), 'window.TIMELINE=' + JSON.stringify(TL) + ';\n');
writeFileSync(path.join(DIR, 'films', theme, 'index.html'), readFileSync(path.join(LAB, 'film.html'), 'utf8').replace('__THEME__', theme));
// ---- serve ----
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = null;
  if (u.startsWith('/lucide/')) f = path.join(REPO, 'node_modules/lucide-static/icons', path.basename(u));
  else { const m = u.match(/^\/jobs\/[a-f0-9]{12}\/(.*)$/); if (m) f = m[1].startsWith('engine/') ? path.join(REPO, 'engine', m[1].slice(7)) : m[1].startsWith('node_modules/') ? path.join(REPO, m[1]) : path.join(DIR, m[1]); }
  if (!f || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); createReadStream(f).pipe(r); });
await new Promise((r) => srv.listen(Number(opt('port', 0)), '127.0.0.1', r));
const url = `http://127.0.0.1:${srv.address().port}/jobs/${JOB}/films/${theme}/index.html`;
if (argv.includes('--serve')) { console.log(url); await new Promise(() => {}); }
if (opt('video')) {   // a real render of the whole spec, same renderer as the service
  const r = spawnSync('node', [path.join(REPO, 'engine/render.mjs'), url, '--out', path.resolve(opt('video')), '--fps', '30', '--workers', opt('workers', '4'), '--crf', '20'], { stdio: 'inherit' });
  srv.close(); process.exit(r.status);
}
// ---- contact sheet ----
const at = opt('at', '0.12,0.5,0.92').split(',').map(Number), only = opt('only') ? opt('only').split(',') : null, tw = Number(opt('w', 560)), cols = Number(opt('cols', at.length));
const pick = scenes.filter((s) => !only || only.includes(s.type) || only.includes(s.id));
const b = await chromium.launch({ args: ['--disable-gpu', '--disable-accelerated-2d-canvas', '--disable-gpu-compositing'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); const errs = []; p.on('pageerror', (e) => errs.push(String(e.message)));
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
await p.goto(url); await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const tiles = [];
for (const s of pick) for (const f of at) {
  const tt = f < 0 ? s.t0 - f : s.t0 + (s.t1 - s.t0) * f;   // negative = seconds after t0 (transition frames)
  const ms = Date.now(), jpg = await p.evaluate(async ([t, w]) => { await window.seek(t); const c = document.getElementById('c'), k = document.createElement('canvas'); k.width = w; k.height = Math.round(w * c.height / c.width); k.getContext('2d').drawImage(c, 0, 0, k.width, k.height); return k.toDataURL('image/jpeg', 0.86); }, [tt, tw]);
  tiles.push({ jpg, label: `${s.id} · ${s.type}  t+${(tt - s.t0).toFixed(1)}s  ${Date.now() - ms}ms` });
}
const warnings = await p.evaluate(() => window.__kitWarnings || []);
const rows = Math.ceil(tiles.length / cols), th = Math.round(tw * 9 / 16), lab = 26;
const html = `<body style="margin:0;background:#1b1f24"><div style="display:grid;grid-template-columns:repeat(${cols},${tw}px);gap:8px;padding:8px">${tiles.map((x) => `<div><img src="${x.jpg}" style="display:block;width:${tw}px;height:${th}px"><div style="font:14px monospace;color:#cfd6de;height:${lab}px;line-height:${lab}px">${x.label}</div></div>`).join('')}</div></body>`;
const q = await b.newPage({ viewport: { width: cols * (tw + 8) + 8, height: rows * (th + lab + 8) + 8 } }); await q.setContent(html); await q.waitForLoadState('load');
const out = path.resolve(opt('out', 'sheet.png')); await q.screenshot({ path: out, fullPage: true, type: out.endsWith('.jpg') ? 'jpeg' : 'png', ...(out.endsWith('.jpg') ? { quality: 85 } : {}) });
console.log(`sheet ${out}: ${tiles.length} frames, ${pick.length} scenes, ${t.toFixed(1)} s${errs.length ? '\nPAGE ERRORS:\n' + [...new Set(errs)].slice(0, 12).join('\n') : ''}${warnings.length ? '\nKIT WARNINGS:\n' + warnings.join('\n') : ''}`);
await b.close(); srv.close();
