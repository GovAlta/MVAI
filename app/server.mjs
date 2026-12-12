// motion-video — drop a song, a voice-over or a script; watch the pipeline; pick a style; watch it render.
// node app/server.mjs (PORT=8080, binds 0.0.0.0). node:http + busboy + SSE, Postgres index (db.mjs), per-user GCS buckets (store.mjs),
// REST API (/api/v1, OpenAPI at /api/v1/openapi.json) and an MCP endpoint (/mcp) for AI callers.
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, writeFileSync, statSync, readdirSync, rmSync, copyFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { pipeline } from 'node:stream';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import busboy from 'busboy';
import Ajv2020 from 'ajv/dist/2020.js';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import * as db from './db.mjs';
import * as store from './store.mjs';
import { handleMcp } from './mcp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JOBS = process.env.JOBS_DIR || path.join(ROOT, 'jobs');          // local scratch; durable copy lives in GCS when MV_STORAGE=gcs
const PUB = path.join(ROOT, 'app', 'public');
const PY = process.env.PYTHON || (existsSync(path.join(ROOT, '.venv/bin/python')) ? path.join(ROOT, '.venv/bin/python') : 'python3');
const PORT = Number(process.env.PORT || 8080);
const BUILD = String(process.env.MV_BUILD || process.env.K_REVISION || Date.now().toString(36)).replace(/[^\w.-]/g, '').slice(0, 64);   // service worker cache version
const CPUS = os.availableParallelism ? os.availableParallelism() : os.cpus().length;
const MAX_RENDERS = Number(process.env.MAX_RENDERS || Math.max(1, Math.floor(CPUS / 8)));      // films rendering at once
const WORKERS = Number(process.env.RENDER_WORKERS || Math.max(2, Math.min(12, Math.floor(CPUS / MAX_RENDERS) - 1)));  // browser workers per film
const MAX_ANALYSES = Number(process.env.MAX_ANALYSES || Math.max(1, Math.min(4, Math.floor(CPUS / 4))));  // analyses (transcribe/TTS/storyboard) at once
const REQUIRE_KEY = process.env.MV_REQUIRE_KEY === '1';
const ENV_KEYS = new Map((process.env.MV_API_KEYS || '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const [k, n] = s.split(':'); return [db.hashKey(k), { owner: `apikey:${n || 'key'}`, name: n || 'key' }]; }));
// MV_ROLE: "web" (default; the app, API, MCP, render queue) or "worker" (a build worker: runs one job's analysis per request, POST /_work,
// from the web service only, then wipes itself; Cloud Run service mv-worker, concurrency 1, scales to zero). MV_WORKER_URL on the web
// service sends analyses to the workers instead of running them in its own container (docs/WORKERS.md).
const ROLE = process.env.MV_ROLE === 'worker' ? 'worker' : 'web', WORKER = ROLE === 'worker';
let dbReady = false;   // the database answered and its tables exist (set at start; /health reports it)
const WORKER_URL = WORKER ? '' : (process.env.MV_WORKER_URL || '').replace(/\/$/, ''), REMOTE = !!WORKER_URL;
// who may call a build worker: MV_WORKER_CALLERS, else the worker's own runtime account (the web service runs as the same one)
const WORK_CALLERS = new Set((process.env.MV_WORKER_CALLERS || '').split(/[,;]/).map((x) => x.trim().toLowerCase()).filter(Boolean));
const remoteActive = new Set();   // job ids a build worker is building now (their DB record is the worker's)
const ADMINS = new Set((process.env.MV_ADMINS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
mkdirSync(JOBS, { recursive: true });

const STAGE_SETS = {
  song: [['upload', 'Upload'], ['decode', 'Decode'], ['beats', 'Beats & sections'], ['waveform', 'Waveform'],
    ['transcribe', 'Transcribe'], ['lines', 'Lyric lines'], ['timeline', 'Timeline'], ['render', 'Render'], ['package', 'Package']],
  voice: [['upload', 'Upload'], ['decode', 'Decode'], ['transcribe', 'Transcribe'], ['mix', 'Mix & master'], ['rhythm', 'Speech rhythm'],
    ['lines', 'Caption lines'], ['storyboard', 'Storyboard'], ['render', 'Render'], ['package', 'Package']],
  script: [['upload', 'Script'], ['voice', 'Voice'], ['mix', 'Mix & master'], ['rhythm', 'Speech rhythm'],
    ['lines', 'Caption lines'], ['storyboard', 'Storyboard'], ['render', 'Render'], ['package', 'Package']],
};
// Academy presenter lessons (presenter/): narration and plan, then the owner approves the narration and a budget, then the paid phase
STAGE_SETS.presenter = [['upload', 'Spec & assets'], ['voice', 'Narration'], ['timing', 'Word timing & pieces'], ['plan', 'Plan & estimate'], ['preview', 'Still presenter tracks'],
  ['graphics', 'Glass graphics'], ['approval', 'Owner approval'], ['presenter', 'Presenter lip-sync'], ['stitch', 'Presenter track'], ['render', 'Film (1080p60)'], ['validate', 'Film checks']];
STAGE_SETS.deck = [['upload', 'Spec & images'], ['draft', 'AI draft (vision + storyboard)'], ['validate', 'Validate'], ['assets', 'Images & vectors'],
  ['voice', 'Voice'], ['mix', 'Mix & master'], ['timeline', 'Timeline'], ['render', 'Render'], ['package', 'Package']];
const THEMES = [
  { name: 'civic', title: 'Civic', pitch: 'Calm institutional light with a deep blue accent. Briefings, public-facing explainers.' },
  { name: 'slate', title: 'Slate', pitch: 'Product-UI light grey. Software walkthroughs and training.' },
  { name: 'paper', title: 'Paper', pitch: 'Warm editorial serif. Stories, reports and narrative explainers.' },
  { name: 'midnight', title: 'Midnight', pitch: 'Dark, high contrast. Technical explainers and keynotes.' },
  { name: 'signal', title: 'Signal', pitch: 'Dark with a vivid accent. Launches and announcements.' }];
// library: a caller may file a video in a named collection of their own library (GET /api/v1/library lists the caller's; admins ?all=1)
// batches: a caller may group videos under a name (create_walkthrough {batch: "Max workflows wave 1"}) and follow them with one call
function setBatch(job, name) { const n = String(name || '').trim().slice(0, 80); if (n) job.batch = { name: n, added: Date.now() }; }
function setLibrary(job, lib, id) {
  if (!lib) return; const L = typeof lib === 'string' ? { collection: lib } : lib;
  job.library = { collection: String(L.collection || 'General').slice(0, 80), title: L.title ? String(L.title).slice(0, 140) : null, description: L.description ? String(L.description).slice(0, 400) : null,
    tags: Array.isArray(L.tags) ? L.tags.slice(0, 12).map((x) => String(x).slice(0, 40)) : [], published: Date.now(), by: id?.email || job.owner };
}
// video types: named, documented formats an AI can ask for (app/video-types/<slug>.json: kit, theme, template, instructions, example)
// structural checks on a spec (schema, placeholders, cues) so an agent can fix everything before it spends a build
const AJV = new Ajv2020({ allErrors: true, strict: false }), VALIDATORS = {};
// each finding: {level, rule, scene, field, path, text, fix, group: 'spec', kind}; field is the JSON key path inside the scene (or the
// spec) such as "steps[2].label", path the JSON pointer (/scenes/3/steps/2/label), text the offending value (truncated)
const ptrSeg = (k) => String(k).replace(/~/g, '~0').replace(/\//g, '~1');
const fieldOf = (segs) => segs.reduce((a, k) => (/^\d+$/.test(String(k)) ? `${a}[${k}]` : a ? `${a}.${k}` : String(k)), '');
const shortVal = (v) => { if (v === undefined) return ''; const t = typeof v === 'string' ? v : JSON.stringify(v); return t.length > 120 ? t.slice(0, 117) + '...' : t; };
function schemaFix(e) {
  const p = e.params || {};
  switch (e.keyword) {
    case 'required': return `add "${p.missingProperty}"`;
    case 'enum': return `use one of: ${(p.allowedValues || []).join(', ')}`;
    case 'const': return `use ${JSON.stringify(p.allowedValue)}`;
    case 'type': return `make it a ${p.type}`;
    case 'additionalProperties': return `remove "${p.additionalProperty}" (this scene type has no such field) or check its spelling`;
    case 'maxLength': return `shorten it to ${p.limit} characters or fewer`;
    case 'minLength': return `write at least ${p.limit} character${p.limit === 1 ? '' : 's'}`;
    case 'maxItems': return `keep ${p.limit} items or fewer`;
    case 'minItems': return `give at least ${p.limit} item${p.limit === 1 ? '' : 's'}`;
    case 'maximum': case 'minimum': case 'exclusiveMaximum': case 'exclusiveMinimum': return `use a number ${p.comparison} ${p.limit}`;
    case 'pattern': return 'change the value to match the expected format';
    default: return 'fix the value to match the schema (get_video_type returns it)';
  }
}
function specFindings(spec) {
  const sid = (i) => { const sc = (spec.scenes || [])[i - 1]; return String(i).padStart(2, '0') + '-' + ((sc && (sc.id || sc.type)) || 'scene'); };
  const out = [];
  // where: scene number (1-based) or null; segs: JSON path segments from the spec root
  const add = (level, where, msg, { segs = [], text = '', fix = '', kind = 'spec' } = {}) => {
    const inScene = segs[0] === 'scenes' && segs.length > 1, rel = inScene ? segs.slice(2) : segs;
    out.push({ level, rule: msg, scene: where ? sid(where) : 'spec', field: fieldOf(rel) || (inScene ? 'scene' : 'spec'), path: segs.length ? '/' + segs.map(ptrSeg).join('/') : '',
      text: shortVal(text), fix, group: 'spec', kind });
  };
  const at = (segs) => segs.reduce((v, k) => (v == null ? v : v[k]), spec);
  const sch = spec.kit ? path.join(ROOT, `app/schemas/kits/${spec.kit}.schema.json`) : null;
  if (spec.kit && !existsSync(sch)) add('error', null, `Unknown kit "${spec.kit}". See list_video_types.`, { segs: ['kit'], text: spec.kit, fix: 'use the kit of a video type (list_video_types), or remove "kit"', kind: 'schema' });
  else if (sch) { try { const mt = statSync(sch).mtimeMs, c = VALIDATORS[spec.kit]; const v = c && c.mt === mt ? c.v : (VALIDATORS[spec.kit] = { mt, v: new Ajv2020({ allErrors: true, strict: false }).compile(readJSON(sch)) }).v;   // recompiled when the schema file changes
    if (!v(spec)) for (const e of (v.errors || []).filter((e, i, a) => e.keyword !== 'if' && a.findIndex((x) => x.instancePath === e.instancePath && x.keyword === e.keyword) === i).slice(0, 25)) {
      const m = e.instancePath.match(/^\/scenes\/(\d+)/), segs = e.instancePath.split('/').slice(1).map((x) => x.replace(/~1/g, '/').replace(/~0/g, '~'));
      const extra = e.keyword === 'additionalProperties' ? [e.params.additionalProperty] : e.keyword === 'required' ? [e.params.missingProperty] : [];
      add('error', m ? +m[1] + 1 : null, `${e.instancePath || '/'} ${e.message}${e.params?.allowedValues ? ': ' + e.params.allowedValues.join(', ') : ''}`,
        { segs: [...segs, ...extra], text: e.keyword === 'required' ? '' : at([...segs, ...extra]), fix: schemaFix(e), kind: 'schema' }); } }
    catch (e) { add('warn', null, 'schema check skipped: ' + e.message.slice(0, 120), { fix: 'check that the kit schema loads', kind: 'schema' }); } }
  const walk = (v, where, segs) => { if (typeof v === 'string') { if (/^FILL\b/.test(v)) add('error', where, `"${segs.filter((x) => typeof x !== 'number').pop() || 'spec'}" still has a template placeholder.`, { segs, text: v, fix: 'replace the FILL: value with your text (or remove the field if it is optional)', kind: 'placeholder' }); }
    else if (Array.isArray(v)) v.forEach((x, j) => walk(x, where, [...segs, j])); else if (v && typeof v === 'object') for (const [kk, vv] of Object.entries(v)) walk(vv, where, [...segs, kk]); };
  const { scenes, ...top } = spec; walk(top, null, []);
  const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const ids = new Set(Object.keys(spec.assets || {}));
  const refs = (v, i, k, segs) => { if (Array.isArray(v)) { if ((k === 'region' || k === 'focus') && v.length === 4 && v.every((x) => typeof x === 'number')) { const [x, y, w, h] = v;
        if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 1.001 || y + h > 1.001) add('error', i, `${k} [${v.join(', ')}] is not inside the image: give [x, y, w, h] as fractions (0-1) of the source image's width and height.`,
          { segs, text: v, fix: 'give [x, y, w, h] as fractions (0 to 1) of the image width and height, with x + w and y + h at most 1', kind: 'region' }); return; }
      return v.forEach((x, j) => refs(x, i, k, [...segs, j])); }
    if (v && typeof v === 'object') return Object.entries(v).forEach(([kk, vv]) => refs(vv, i, kk, [...segs, kk]));
    if (typeof v === 'string' && ['image', 'then', 'page', 'asset', 'photo', 'portrait', 'avatar'].includes(k) && ids.size && !/^(FILL|https?:|data:)/.test(v) && !ids.has(v) && !/\.(png|jpe?g|webp|gif|svg|mp4|webm|mov)$/i.test(v))
      add('error', i, `${k} "${v}" is not an asset id. Add it to "assets" (assets: {"${v}": {"upload": "file.png"}}) or use one of: ${[...ids].slice(0, 12).join(', ')}.`,
        { segs, text: v, fix: `add "${v}" to assets (for example "${v}": {"upload": "file.png"}), or use one of: ${[...ids].slice(0, 8).join(', ')}`, kind: 'asset' }); };
  (scenes || []).forEach((sc, i) => { const base = ['scenes', i]; walk(sc, i + 1, base); refs(sc, i + 1, undefined, base);
    const said = ' ' + norm(sc?.narration || '') + ' ';
    const cues = (v, k, segs) => { if (Array.isArray(v)) return v.forEach((x, j) => cues(x, k, [...segs, j])); if (v && typeof v === 'object') return Object.entries(v).forEach(([kk, vv]) => cues(vv, kk, [...segs, kk]));
      if (typeof v === 'string' && /cue$/i.test(k || '') && !/^FILL\b/.test(v) && !/^[\d.]+$/.test(v)) { const w = norm(v.replace(/#\d+$/, ''));
        if (w && sc.narration && !said.includes(' ' + w + ' ') && !said.includes(' ' + w)) add('warn', i + 1, `${k} "${v}" is not in this scene's narration, so it falls back to an even spread.`,
          { segs, text: v, fix: 'use words this scene\'s narration says exactly, or a time in seconds', kind: 'cue' }); } };
    cues(sc, undefined, base);
    if (sc && /^goa-(agency|academy)$/.test(spec.kit || '')) {   // kit sense checks the schema cannot express
      const opts = Array.isArray(sc.options) ? sc.options : null, txt = (o) => (typeof o === 'string' ? o : o?.text || '');
      if (opts && (sc.type === 'quiz' || sc.type === 'knowledge-check') && sc.answer != null) {
        const a = String(sc.answer).trim(), n = /^[A-Fa-f]$/.test(a) ? a.toUpperCase().charCodeAt(0) - 64 : /^\d+$/.test(a) ? +a : opts.findIndex((o) => norm(txt(o)) === norm(a)) + 1;
        if (!(n >= 1 && n <= opts.length)) add('error', i + 1, `answer "${a}" is not one of the ${opts.length} options.`, { segs: [...base, 'answer'], text: a, fix: `use a letter A-${String.fromCharCode(64 + opts.length)}, a number 1-${opts.length} or the option text`, kind: 'spec' }); }
      const inText = (w, t) => !w || norm(t).includes(norm(w));
      if (sc.type === 'recap') (sc.items || []).forEach((it, j) => { if (it && typeof it === 'object' && !inText(it.highlight, it.text)) add('warn', i + 1, `highlight "${it.highlight}" is not in the card text, so nothing is marked.`, { segs: [...base, 'items', j, 'highlight'], text: it.highlight, fix: 'use exact words of the card text', kind: 'spec' }); });
      if (sc.type === 'prompt-compare') (sc.notes || []).forEach((it, j) => { if (it && typeof it === 'object' && it.anchor && !inText(it.anchor, sc.strong?.prompt)) add('warn', i + 1, `anchor "${it.anchor}" is not in the strong prompt, so the note has no underline.`, { segs: [...base, 'notes', j, 'anchor'], text: it.anchor, fix: 'use exact words of strong.prompt', kind: 'spec' }); });
    } });
  if (spec.kit === 'academy-presenter' && Array.isArray(spec.parts)) spec.parts.forEach((pt, k) => {   // lesson parts: the goa-academy checks of an academy-lesson video
    if (pt?.part !== 'lesson' || !Array.isArray(pt.scenes)) return;
    for (const f of specFindings({ kit: 'goa-academy', theme: pt.theme || 'academy-light', title: spec.title, scenes: pt.scenes, ...(pt.assets ? { assets: pt.assets } : {}) }))
      out.push({ ...f, rule: `part ${k + 1} (lesson): ${f.rule}`, scene: `part${k + 1}-${f.scene}`, path: f.path ? `/parts/${k}${f.path}` : `/parts/${k}` });
  });
  const presUnits = spec.kit === 'academy-presenter' ? (Array.isArray(spec.parts) ? spec.parts.map((p, i) => ({ p, base: ['parts', i] })).filter((x) => x.p?.part !== 'lesson') : [{ p: spec, base: [] }]) : [];
  for (const { p: unit, base: ub } of presUnits) {   // times: "P3", "5:handful-0.35", "END", "DUR"; a cue word must be said in its paragraph (the build stops otherwise)
    const paras = (unit.paragraphs || []).map((p) => (typeof p === 'string' ? p : p?.text || '')), words = paras.map((t) => norm(t).split(' ').filter(Boolean)), scenes = unit.scenes;
    const TERM = /\s*([+-])?\s*(P\d+|END|DUR|\d+:[^+\-#\s]+(?:#\d+)?|\d+(?:\.\d+)?)/y;
    const checkTime = (v, where, segs) => { if (typeof v !== 'string') return; TERM.lastIndex = 0; let pos = 0;
      while (pos < v.length) { TERM.lastIndex = pos; const m = TERM.exec(v); if (!m || TERM.lastIndex === pos) { add('error', where, `time "${v}" cannot be read from "${v.slice(pos)}"`, { segs, text: v, fix: 'seconds, or terms joined by + and -: P3, 5:handful, END, DUR, numbers', kind: 'time' }); return; }
        pos = TERM.lastIndex; const t = m[2];
        if (/^P\d+$/.test(t) && (+t.slice(1) < 1 || +t.slice(1) > paras.length + 1)) add('error', where, `${t}: there are ${paras.length} paragraphs (P1 to P${paras.length + 1})`, { segs, text: v, fix: `use P1 to P${paras.length + 1} or END`, kind: 'time' });
        const c = t.match(/^(\d+):([^#]+)(?:#(\d+))?$/);
        if (c) { const pi = +c[1], w = norm(c[2]).replace(/ /g, ''), nth = +(c[3] || 1);
          if (pi < 1 || pi > paras.length) add('error', where, `${t}: there is no paragraph ${pi}`, { segs, text: v, fix: `1 to ${paras.length}`, kind: 'cue' });
          else { const hits = words[pi - 1].filter((x) => x.replace(/'/g, '').startsWith(w.replace(/'/g, ''))).length;
            if (hits < nth) add('error', where, `${t}: paragraph ${pi} ${hits ? `says a word starting "${c[2]}" only ${hits} time(s)` : `never says a word starting "${c[2]}"`}`, { segs, text: v, fix: 'cue a word as written in that paragraph (the build stops on a cue it cannot hear)', kind: 'cue' }); } } } };
    const timeKeys = /^(from|to|at|cue|.*_cue)$/;
    const walkT = (v, where, segs, k) => { if (Array.isArray(v)) return v.forEach((x, j) => walkT(x, where, [...segs, j], k)); if (v && typeof v === 'object') return Object.entries(v).forEach(([kk, vv]) => walkT(vv, where, [...segs, kk], kk));
      if (k && timeKeys.test(k)) checkTime(v, where, segs); };
    (scenes || []).forEach((sc, i) => walkT(sc, ub.length ? null : i + 1, [...ub, 'scenes', i]));
    for (const key of ['presenter_on', 'together']) if (Array.isArray(unit[key])) unit[key].forEach((pr, i) => (pr || []).forEach((v, j) => checkTime(v, null, [...ub, key, i, j])));
    const ids = (scenes || []).map((x) => x?.id); ids.forEach((x, i) => { if (x && ids.indexOf(x) !== i) add('error', i + 1, `scene id "${x}" is used twice`, { segs: ['scenes', i, 'id'], text: x, fix: 'give each scene its own id', kind: 'spec' }); });
  }
  // variety (goa-agency / goa-academy): agents tend to reuse a few familiar screens; name others that do the same job
  const PU = readJSON(path.join(ROOT, 'app/video-types/screen-purposes.json')) || {};
  if ((PU.kits || []).includes(spec.kit) && Array.isArray(scenes)) {
    const kitTypes = new Set(Object.keys(readJSON(path.join(ROOT, `app/schemas/kits/${spec.kit}.schema.json`))?.$defs || {}));
    const free = new Set(['walk', 'quiz', 'quiz-answer', 'punch']), ty = scenes.map((x) => x?.type).filter(Boolean);
    const alts = (n) => [...new Set((PU.groups || []).filter((g) => g.screens.includes(n)).flatMap((g) => g.screens))].filter((x) => x !== n && kitTypes.has(x) && !ty.includes(x)).slice(0, 7);
    const tip = (n) => { const a = alts(n); return a.length ? `try ${a.join(', ')} (get_screens shows each)` : 'vary the screens'; };
    const sq = scenes.filter((x) => x?.type), keep = (i) => { const a = sq[i - 1], b = sq[i]; return a && b && b.type === 'picture' && a.image === b.image && (a.side || 'right') === (b.side || 'right'); };   // a run of picture scenes on one image is one picture whose words change
    for (let i = 0, run = 1; i < ty.length; i++) { run = i && ty[i] === ty[i - 1] ? run + 1 : 1;
      if (run === 3 && !free.has(ty[i]) && !(keep(i) && keep(i - 1))) add('warn', i + 1, `"${ty[i]}" three times in a row: viewers stop noticing a screen they keep seeing.`, { segs: ['scenes', i, 'type'], text: ty[i], fix: tip(ty[i]), kind: 'variety' }); }
    if (ty.length >= 10) { const c = {}; for (const n of ty) if (!free.has(n)) c[n] = (c[n] || 0) + 1;
      for (const [n, k] of Object.entries(c)) if (k > ty.length / 3) add('warn', null, `"${n}" is ${k} of the ${ty.length} scenes.`, { segs: ['scenes'], text: n, fix: tip(n), kind: 'variety' });
      const used = new Set(ty).size; if (used < Math.min(kitTypes.size, Math.ceil(ty.length * 0.5)))
        add('info', null, `${used} different screens in ${ty.length} scenes; this kit has ${kitTypes.size}.`, { segs: ['scenes'], text: [...new Set(ty)].join(', '), fix: 'look at screens_by_purpose in get_video_type: most ideas fit two or three screens', kind: 'variety' }); }
  }
  return out;
}
// counts per group: writing (Simplified Technical English + spoken narration) and spec (placeholders, schema, cues, assets, regions)
function countByGroup(findings) {
  const z = () => ({ error: 0, warn: 0, info: 0 }), g = { writing: z(), spec: z(), data: z() };   // data: classification and services outside Canada
  for (const f of findings || []) { const k = f.group === 'spec' ? 'spec' : f.group === 'data' ? 'data' : 'writing'; g[k][f.level] = (g[k][f.level] || 0) + 1; }
  return g;
}
function checkSummary(g, filling) {
  const part = (n, w) => (n ? `${n} ${w}${n === 1 ? '' : 's'}` : null);
  const spec = [part(g.spec.error, filling ? 'placeholder' : 'spec error'), part(g.spec.warn, 'spec warning')].filter(Boolean).join(', ');
  const wr = [part(g.writing.error, 'writing error'), part(g.writing.warn, 'writing warning'), part(g.writing.info, 'note')].filter(Boolean).join(', ');
  const data = [part(g.data?.error, 'data classification stop'), part(g.data?.warn, 'data notice')].filter(Boolean).join(', ');
  return [data && `Data: ${data}.`, spec && `Spec: ${spec}.`, filling ? 'Writing checks run once no FILL: values are left.' : wr ? `Writing (Simplified Technical English and spoken narration): ${wr}.` : 'Writing checks passed.'].filter(Boolean).join(' ');
}
// a type's field guide: one doc, or a list of docs and "doc.md#Section" excerpts (the "## Section" up to the next "## ")
// the top level of a spec of this type, filled from its example: what every spec carries around its scenes
function specLayout(t, full) {
  const ex = full.example || {}, sch = full.schema && typeof full.schema === 'object' ? full.schema : {}, P = sch.properties || {};
  const pick = Object.fromEntries(['kit', 'theme', 'title', 'voice', 'captions', 'classification', 'kit_options', 'terms', 'music', 'assets'].filter((k) => k in ex || k in P).map((k) => [k,
    k === 'assets' ? (ex.assets ? Object.fromEntries(Object.entries(ex.assets).slice(0, 2)) : undefined) : k === 'music' ? { asset: 'bed.mp3', volume_db: -20 } : ex[k] ?? (k === 'captions' ? false : undefined)]).filter(([, v]) => v !== undefined));
  const ko = P.kit_options?.properties ? Object.keys(P.kit_options.properties) : null;
  return { example: { ...pick, scenes: ['...'] }, kit_options_keys: ko || undefined,
    notes: 'voice: an ElevenLabs v4 voice (list_voices); keep one per series. captions: true burns them in. terms: names the acronym check should accept. assets: {id: {upload: "file.png"}} with the bytes in images[] on create_walkthrough. music: optional bed, its file in images[] too.' };
}
// fields every scene of this type takes, from the schema (a field most scene types define)
function commonFields(t) {
  const sch = t.kit ? readJSON(path.join(ROOT, `app/schemas/kits/${t.kit}.schema.json`)) : null, defs = Object.values(sch?.$defs || {}); if (defs.length < 3) return undefined;
  const c = {}; for (const d of defs) for (const k of Object.keys(d.properties || {})) c[k] = (c[k] || 0) + 1;
  return Object.fromEntries(Object.entries(c).filter(([k, n]) => n >= defs.length * 0.8 && k !== 'type').map(([k]) => { const f = defs.find((d) => d.properties?.[k])?.properties[k] || {};
    return [k, String(f.description || (f.enum ? 'one of ' + f.enum.join(', ') : f.type || '')).slice(0, 160)]; }));
}
function guideText(g) {
  return [].concat(g || []).map((ref) => { const [f, sec] = ref.split('#'), p = path.join(ROOT, f); if (!existsSync(p)) return '';
    const md = readFileSync(p, 'utf8'); if (!sec) return md;
    const m = md.split(/^(?=## )/m).find((part) => part.startsWith('## ' + sec)); return m ? m.trim() + '\n' : ''; }).filter(Boolean).join('\n\n');
}
function loadVideoTypes() {
  const d = path.join(ROOT, 'app/video-types'), out = {};
  if (existsSync(d)) for (const f of readdirSync(d)) if (f.endsWith('.json')) { const t = readJSON(path.join(d, f)); if (t && t.slug) out[t.slug] = t; }
  return out;
}
// kits: families of video looks with their own scene types (engine/kits/<slug>.js + <slug>.json manifest + app/schemas/kits/<slug>.schema.json)
function loadKits() {
  const d = path.join(ROOT, 'engine/kits'), out = {};
  if (existsSync(d)) for (const f of readdirSync(d)) if (f.endsWith('.json')) { const m = readJSON(path.join(d, f)); if (m && m.slug && existsSync(path.join(d, m.slug + '.js'))) out[m.slug] = m; }
  return out;
}
let KITS_ = null; const KITS = new Proxy({}, { get: (_, k) => (KITS_ ||= loadKits())[k], has: (_, k) => k in (KITS_ ||= loadKits()), ownKeys: () => Reflect.ownKeys(KITS_ ||= loadKits()), getOwnPropertyDescriptor: (_, k) => Object.getOwnPropertyDescriptor(KITS_ ||= loadKits(), k) });   // loaded on first use
const kitOf = (job) => job.kit || readJSON(J(job, 'content/spec.json'))?.kit || null;
const deckThemes = (job) => { const k = kitOf(job); return k && KITS[k] ? KITS[k].themes : THEMES; };
const TTS_MODEL = 'eleven_v4';   // policy: every ElevenLabs narration uses the v4 engine
// Narration providers (pipeline/classification.py is the policy): elevenlabs (default for Unclassified), google-ca (Google Cloud TTS in
// Montréal, default for Protected A/B), google (Google's global endpoint, cross-border, allowed up to Protected B).
const VOICE_PROVIDERS = ['elevenlabs', 'google-ca', 'google'];
const VOICE_PROVIDER_NOTES = { elevenlabs: 'ElevenLabs eleven_v4, outside Canada; the default for Unclassified',
  'google-ca': 'Google Cloud Text-to-Speech in Montréal (in Canada); the default for Protected A and Protected B',
  google: "Google's global endpoint (cross-border Google), allowed up to Protected B" };
const protLevel = (s) => { const t = String(s || '').toLowerCase(); return /unclassified/.test(t) ? 0 : /protected\s*c|secret|classified/.test(t) ? 3 : /protected\s*b|\bpro\s*b\b/.test(t) ? 2 : /protected\s*a|\bpro\s*a\b/.test(t) ? 1 : 0; };
// MVAI's official voices (pipeline/official_voices.json): named ElevenLabs voices with fixed settings, e.g. the Academy presenters Verity and Tristan
const OFFICIAL_VOICES = JSON.parse(readFileSync(path.join(ROOT, 'pipeline/official_voices.json'), 'utf8')).voices;
const officialVoice = (v) => { const k = String(v || '').split(' - ')[0].trim().toLowerCase(); return k ? OFFICIAL_VOICES.find((o) => o.voice_id.toLowerCase() === k || o.name.toLowerCase() === k) || null : null; };
let GOOGLE_VOICES = null;   // pipeline/voice_google.py VOICE_CHOICES, read once
function googleVoices() {
  if (!GOOGLE_VOICES) try { GOOGLE_VOICES = JSON.parse(execFileSync(PY, ['-c', 'import json, voice_google as V; print(json.dumps(V.voices()))'], { cwd: path.join(ROOT, 'pipeline'), encoding: 'utf8', timeout: 20000 })); }
    catch (e) { console.error('google voices', e.message); return []; }
  return GOOGLE_VOICES;
}
const ENT = { url: process.env.ENT_TOOLS_URL, key: process.env.ENT_TOOLS_API_KEY };
process.env.MV_CA_BUNDLE ||= path.join(ROOT, 'deploy/goa-ca-bundle.pem');   // Ent Tools uses the GoA internal CA (Node: NODE_EXTRA_CA_CERTS)
const jobs = new Map();          // id -> job (in memory)
const clients = new Map();       // id -> Set(res)  SSE
const SSE_PER_JOB = Number(process.env.MV_SSE_PER_JOB || 20), SSE_MAX_MS = Number(process.env.MV_SSE_MAX_MS || 10 * 60e3); let sseOpen = 0;

// ---------- identity: who is calling ----------
// Who is calling, in this order:
//   1. an API key (X-API-Key: mvk_…, or Authorization: Bearer mvk_… where no Google token is needed) → the key's owner
//   2. the SHELL gateway's X-Forwarded-Email → that person. MV_TRUST_FORWARDED decides when the header is believed:
//        "gateway": only when Google's verified caller (the Cloud Run ID token's e-mail) is listed in MV_GATEWAY_PRINCIPALS
//        "observe" (default while rolling out): always, but each new calling principal is logged so the gateway can be identified
//      Anyone else with run.invoke on the service could otherwise set the header and act as any person.
//   3. loopback (the headless renderer inside this server) · 4. anonymous
const TRUST_FORWARDED = process.env.MV_TRUST_FORWARDED || 'observe';
const GATEWAY_PRINCIPALS = new Set((process.env.MV_GATEWAY_PRINCIPALS || '').split(/[,;]/).map((s) => s.trim().toLowerCase()).filter(Boolean));
const seenPrincipals = new Map();   // principal -> { forwarded: count, last }
function callerPrincipal(req) {    // Cloud Run has already verified the ID token (and strips its signature): read its e-mail claim
  const tok = (String(req.headers.authorization || '').match(/^Bearer\s+([\w-]+\.[\w-]+\.[\w-]*)$/i) || [])[1]; if (!tok) return null;
  try { const c = JSON.parse(Buffer.from(tok.split('.')[1], 'base64url').toString('utf8')); return String(c.email || c.sub || '').toLowerCase() || null; } catch { return null; }
}
// Microsoft Entra ID single sign-on (stub until the app is registered): with MV_ENTRA_TENANT_ID and MV_ENTRA_CLIENT_ID set, the page signs
// the person in silently with MSAL (app/public/sso.js) and sends the ID token as Authorization: Bearer; the SHELL gateway passes it on as
// X-Original-Authorization (it puts its own Cloud Run token in Authorization). The service verifies issuer, audience, expiry and signature.
const ENTRA = { tenant: process.env.MV_ENTRA_TENANT_ID || '', client: process.env.MV_ENTRA_CLIENT_ID || '' };
const SSO_ENABLED = !!(ENTRA.tenant && ENTRA.client);
const ENTRA_JWKS = SSO_ENABLED ? createRemoteJWKSet(new URL(`https://login.microsoftonline.com/${ENTRA.tenant}/discovery/v2.0/keys`)) : null;
async function entraIdentity(req, fromGateway) {
  if (!SSO_ENABLED) return null;
  const raw = String((fromGateway ? req.headers['x-original-authorization'] : '') || '').match(/^Bearer\s+([\w-]+\.[\w-]+\.[\w-]+)$/i); if (!raw) return null;
  try {
    const { payload } = await jwtVerify(raw[1], ENTRA_JWKS, { issuer: `https://login.microsoftonline.com/${ENTRA.tenant}/v2.0`, audience: ENTRA.client });
    const email = String(payload.preferred_username || payload.email || payload.upn || '').trim().toLowerCase();
    return email.includes('@') ? { email, via: 'entra', admin: ADMINS.has(email) } : null;
  } catch { return null; }
}
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// who in Atlas asked (delegate keys only; all optional): X-Atlas-Via (ask-atlas, coding-run, team), X-Atlas-Project (the project or team
// id), X-Atlas-Project-Title and X-Atlas-Agent (for people to read). Stored on the job as job.atlas; list_videos filters on project and agent.
const hval = (v, n) => String(v || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, n);
function atlasContext(req) {
  const via = hval(req.headers['x-atlas-via'], 40).toLowerCase(), project = hval(req.headers['x-atlas-project'], 80);
  const project_title = hval(req.headers['x-atlas-project-title'], 120), agent = hval(req.headers['x-atlas-agent'], 80);
  const c = { ...(/^[a-z0-9-]+$/.test(via) ? { via } : {}), ...(/^[\w.:-]+$/.test(project) ? { project } : {}), ...(project_title ? { project_title } : {}), ...(agent ? { agent } : {}) };
  return Object.keys(c).length ? c : null;
}
async function identify(req) {
  const principal = callerPrincipal(req);
  const hk = req.headers['x-api-key'] || (String(req.headers.authorization || '').match(/^Bearer\s+(mvk_\S+)/i) || [])[1];
  if (hk) {
    const k = ENV_KEYS.get(db.hashKey(hk)) || await db.keyOwner(hk);
    if (k) {
      // a delegate key (admin-made service key for a platform such as Atlas, which signs its users in) may name the person it acts for:
      // in X-Atlas-Person (the SHELL gateway clears X-Forwarded-Email on its key route, so Atlas names people there), else X-Forwarded-Email
      // (the direct Cloud Run address). X-Atlas-* headers mean nothing without a delegate key: anyone can type them.
      if (k.delegate) {
        const base = { via: 'apikey', key: k.name, keyPrefix: k.prefix || null, keyKind: k.kind, admin: false, principal, atlas: atlasContext(req) };
        const ap = String(req.headers['x-atlas-person'] || '').trim().toLowerCase(), fwd = String(req.headers['x-forwarded-email'] || '').trim().toLowerCase();
        if (ap) return EMAIL_RE.test(ap) ? { ...base, email: ap, actingFor: k.owner } : { email: 'anonymous', via: 'anonymous', admin: false, invalidPerson: true, principal };
        if (EMAIL_RE.test(fwd)) return { ...base, email: fwd, actingFor: k.owner };
        return { ...base, email: k.owner };
      }
      return { email: k.owner, via: 'apikey', key: k.name, keyPrefix: k.prefix || null, keyKind: k.kind || 'person', admin: false, principal };
    }
    return { email: 'anonymous', via: 'anonymous', admin: false, invalidKey: true, principal };
  }
  const email = String(req.headers['x-forwarded-email'] || '').trim().toLowerCase();
  if (email) {
    const p0 = principal || '(no token)', seen = seenPrincipals.get(p0) || { forwarded: 0 };
    if (!seen.forwarded) console.log(JSON.stringify({ component: 'motion-video', event: 'forwarded_email_principal', principal: p0, trusted: TRUST_FORWARDED !== 'gateway' || GATEWAY_PRINCIPALS.has(p0) }));
    seen.forwarded++; seen.last = Date.now(); seenPrincipals.set(p0, seen);
    if (TRUST_FORWARDED !== 'gateway' || (principal && GATEWAY_PRINCIPALS.has(principal))) return { email, via: 'gateway', admin: ADMINS.has(email), principal };
  }
  // second way in for a browser: a verified Entra ID token (Microsoft Graph silent SSO), only through the gateway
  const sso = await entraIdentity(req, !!(principal && GATEWAY_PRINCIPALS.has(principal))); if (sso) return { ...sso, principal };
  const ip = req.socket.remoteAddress || '';   // the headless renderer inside this server (never a proxied request: those carry X-Forwarded-For)
  if (/^(::ffff:)?127\.0\.0\.1$|^::1$/.test(ip) && !req.headers['x-forwarded-for']) return { email: process.env.MV_LOCAL_USER || 'local', via: 'loopback', admin: true };
  return { email: 'anonymous', via: 'anonymous', admin: false, untrustedForward: !!email, principal };
}
const canAccess = (id, job) => id.admin || job.owner === id.email || (!job.owner && id.email === 'anonymous');

// ---------- job state + SSE ----------
const pushTimers = new Map();
function save(job) {
  if (job.aborted) return;   // a worker whose lease was taken over: its copy is stale
  if (WORKER) job.log_tail = { n: job.log_n || 0, lines: job.log.slice(-80) };   // the web service relays these (the log is not in the DB record)
  writeFileSync(path.join(job.dir, 'state.json'), JSON.stringify({ ...job, dir: undefined }, null, 1));
  if (remoteActive.has(job.id)) return;   // a build worker owns the record while it builds: mergeRemote() mirrors it
  db.saveJob(job, WORKER ? workerLease(job) : {});
  if (store.enabled && job.storage) { clearTimeout(pushTimers.get(job.id)); pushTimers.set(job.id, setTimeout(() => syncJob(job), 2500)); }
}
const syncing = new Map();
function syncJob(job) {   // serialised per job; errors are logged, never fatal
  const prev = syncing.get(job.id) || Promise.resolve();
  const next = prev.then(() => store.push(job)).catch((e) => console.error(JSON.stringify({ severity: 'WARNING', component: 'motion-video', event: 'sync_error', job: job.id, reason: e.message })));
  syncing.set(job.id, next); return next;
}
function emit(job, type, data) { snapCache.delete(job.id); const set = clients.get(job.id); if (!set || !set.size) return;   // any event makes the cached snapshot stale
  const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`; for (const res of set) { if (res.destroyed || res.writableEnded) { set.delete(res); continue; } try { res.write(msg); } catch { set.delete(res); } } }
function stage(job, key, status, detail = '') {
  const s = job.stages[key]; if (!s) return; const now = Date.now();
  if (status === 'running') s.started = now;
  if ((status === 'done' || status === 'error' || status === 'skipped') && s.started) s.ms = now - s.started;
  s.status = status; if (detail) s.detail = detail;
  emit(job, 'stage', { key, ...s }); save(job);
  if (status !== 'running') db.event(job, `stage_${status}`, { stage: key, detail: s.detail, ms: s.ms }, job.owner, 'pipeline');
}
function log(job, line) { job.log_n = (job.log_n || 0) + 1; job.log.push(line); if (job.log.length > 400) job.log.shift(); emit(job, 'log', { line }); }
const J = (job, ...p) => path.join(job.dir, ...p);
const absPath = (job, p) => (p ? (path.isAbsolute(p) ? p.replace(/^.*\/jobs\/[a-f0-9]{12}\//, job.dir + '/') : J(job, p)) : null);
const rel = (job, p) => (p ? path.relative(job.dir, p) : null);

function hydrate(state) { const job = { log: [], renders: {}, ...state, dir: path.join(JOBS, state.id) }; mkdirSync(job.dir, { recursive: true });
  orderStages(job);   // Postgres jsonb re-sorts object keys (by length): put the stages back in run order
  if (job.status === 'ready' && job.error) clearError(job, 'a later build succeeded');   // records saved before errors were cleared on success
  return job; }
// find a job: memory → local state.json → database (then restore its small files from storage)
const lastUsed = new Map();   // job id -> last time anything asked for it (the scratch prune evicts the least recently used)
async function getJob(id) {
  if (!/^[a-f0-9]{12}$/.test(id)) return null;
  lastUsed.set(id, Date.now());
  if (jobs.has(id)) return jobs.get(id);
  const f = path.join(JOBS, id, 'state.json'); let state = null;
  // the database record is the current one (a build worker writes it); the local state.json adds the log, which the record leaves out
  const local = existsSync(f) ? readJSON(f) : null;
  if (db.enabled) state = await db.getJob(id).catch(() => null);
  if (state && local?.log) state.log = local.log;
  if (!state) state = local;
  if (!state) return null;
  const job = hydrate(state);
  if (!existsSync(f) && store.enabled && job.storage) await store.pull(job, ['state.json', 'content/', 'audio/beats', 'audio/words', 'audio/waveform', 'audio/track.mp3', 'films/']).catch(() => {});
  for (const r of Object.values(job.renders || {})) if (['rendering', 'queued', 'packaging'].includes(r.status) && !recovering) r.status = 'interrupted';
  jobs.set(id, job); return job;
}
let recovering = false;
// JSON files read for snapshots are parsed once per change (keyed by mtime + size), not on every poll
const jsonFileCache = new Map();   // abs path -> { sig, v }
function readJSONCached(f) {
  let st; try { st = statSync(f); } catch { jsonFileCache.delete(f); return null; }
  const sig = `${st.mtimeMs}|${st.size}`, c = jsonFileCache.get(f); if (c && c.sig === sig) return c.v;
  let v = null; try { v = JSON.parse(readFileSync(f, 'utf8')); } catch { v = null; }
  jsonFileCache.set(f, { sig, v }); if (jsonFileCache.size > 2000) jsonFileCache.delete(jsonFileCache.keys().next().value); return v;
}
function snapshot(job) {
  const read = (p) => readJSONCached(J(job, p));
  return { job: { ...job, dir: undefined }, analysis: read('audio/beats.json'), waveform: read('audio/waveform.json'), lines: read('content/lines.json'), timeline: read('content/timeline.json') };
}
// the serialised snapshot + its ETag, shared by every poll of the same job within SNAP_MS (any event for the job clears it)
const snapCache = new Map(), SNAP_MS = 1000;
function snapshotBody(job) {
  const c = snapCache.get(job.id); if (c && Date.now() - c.at < SNAP_MS) return c;
  const body = JSON.stringify(snapshot(job)), e = { at: Date.now(), body, etag: `"s-${crypto.createHash('sha1').update(body).digest('base64url').slice(0, 22)}"` };
  snapCache.set(job.id, e); if (snapCache.size > 500) snapCache.delete(snapCache.keys().next().value); return e;
}

// ---------- process runner ----------
// Background work (review sheets, share copy, cover, fit check) runs niced, at most BG_PARALLEL at a time, pinned to BG_CPUS cores.
// Cloud Run sees the container's CPU, not process priorities: with maxScale 1 a saturated instance makes the front end answer
// "429 Rate exceeded / no available instance", so heavy ffmpeg passes must leave cores free for requests and builds.
const BG_PARALLEL = Math.max(1, Number(process.env.MV_BG_PARALLEL || 1));
const BG_CPUS = Math.max(1, Math.min(CPUS - 1, Number(process.env.MV_BG_CPUS || 2)));   // 2 by default: on Cloud Run CPUS reports the host's 8 cores while the quota is 4 vCPU
const TASKSET = CPUS > 1 && existsSync('/usr/bin/taskset') ? '/usr/bin/taskset' : null;
const HEAVY_BG = /engine\/(review|share)\.sh$|engine\/cover\.py$/;   // full passes over a finished film: queued; the fit check is not (a build waits for it)
let bgActive = 0; const bgWait = [];
const bgSlot = () => new Promise((ok) => { if (bgActive < BG_PARALLEL) { bgActive++; ok(); } else bgWait.push(ok); });
const bgFree = () => { const next = bgWait.shift(); if (next) next(); else bgActive--; };
async function run(job, cmd, args, opts = {}) {
  if (!opts.nice || !HEAVY_BG.test(String(args[0] || ''))) return runNow(job, cmd, args, opts);
  await bgSlot(); try { return await runNow(job, cmd, args, opts); } finally { bgFree(); }
}
let childCount = 0;   // child processes running now (mem telemetry)
const kids = new Map();   // job id -> its running child processes (a build worker kills them when its lease is taken over)
function runNow(job, cmd, args, { onLine, cwd = ROOT, nice = false, env: extra = null } = {}) {   // nice: background work yields the CPU to requests and builds
  return new Promise((resolve, reject) => {
    const env = { ...process.env, PYTHONUNBUFFERED: '1', ...(nice ? { MV_FFMPEG_THREADS: String(BG_CPUS) } : {}), ...(extra || {}) };
    const pre = nice ? ['-n', '15', ...(TASKSET ? [TASKSET, '-c', `0-${BG_CPUS - 1}`] : []), cmd, ...args] : null;
    const p = nice ? spawn('nice', pre, { cwd, env }) : spawn(cmd, args, { cwd, env }); childCount++;
    if (job?.id) { if (!kids.has(job.id)) kids.set(job.id, new Set()); kids.get(job.id).add(p); }
    p.on('close', () => { childCount--; kids.get(job?.id)?.delete(p); });
    let out = '', err = '';
    const feed = (buf, isErr) => {
      const text = buf.toString(); if (isErr) err += text; else out += text;
      for (const line of text.split('\n')) if (line.trim()) { if (onLine) onLine(line, isErr); else if (isErr) log(job, line.slice(0, 300)); }
    };
    p.stdout.on('data', (b) => feed(b, false)); p.stderr.on('data', (b) => feed(b, true));
    p.on('close', (code) => code === 0 ? resolve(out) : reject(new Error(`${path.basename(cmd)} ${args[0] ? path.basename(String(args[0])) : ''} exited ${code}: ${err.slice(-600)}`)));
  });
}

// ---------- analysis queue (parallel, bounded) ----------
// local: at most MAX_ANALYSES in this container. With build workers (REMOTE): up to MV_WORKER_MAX at once, each in its own container, and at
// most MV_WORKER_PER_PERSON for one person, so one person's batch cannot hold every worker; the rest wait here, in order.
const aQueue = []; let aActive = 0; const aActiveBy = new Map();
const WORKER_MAX = Number(process.env.MV_WORKER_MAX || 20), PER_PERSON = Number(process.env.MV_WORKER_PER_PERSON || 4);
const analyseLocal = (job) => (job.mode === 'song' ? analyse(job) : job.mode === 'deck' ? analyseDeck(job) : job.mode === 'presenter' ? analysePresenter(job) : analyseNarration(job));
function startAnalysis(job) { clearError(job, 'rebuilding'); if (!aQueue.includes(job)) aQueue.push(job); pumpAnalysis(); }
function pumpAnalysis() {
  while (aActive < (REMOTE ? WORKER_MAX : MAX_ANALYSES) && aQueue.length) {
    const i = REMOTE ? aQueue.findIndex((j) => (aActiveBy.get(j.owner) || 0) < PER_PERSON) : 0; if (i < 0) break;
    const [job] = aQueue.splice(i, 1); aActive++; aActiveBy.set(job.owner, (aActiveBy.get(job.owner) || 0) + 1);
    (REMOTE ? remoteAnalysis(job) : analyseLocal(job)).catch((e) => fail(job, e)).finally(() => { aActive--; aActiveBy.set(job.owner, aActiveBy.get(job.owner) - 1); pumpAnalysis(); });
  }
  if (REMOTE) aQueue.forEach((j, k) => { const st = Object.values(j.stages).find((x) => x.status === 'pending'); if (st && !String(st.detail || '').startsWith('waiting')) { st.detail = `waiting for a build worker (${k + 1} in line)`; emit(j, 'stage', { key: Object.keys(j.stages).find((x) => j.stages[x] === st), ...st }); } });
}
// ---------- build workers (docs/WORKERS.md) ----------
// The web service leases the job (job.remote.lease in its DB record), makes sure its inputs are in the bucket, and POSTs {job_id, lease} to
// the worker service. Cloud Run gives each request its own container (concurrency 1), starting one when none is free and stopping them
// when idle; when the pool is at its ceiling it answers 429 and the job waits and tries again. The worker pulls the job, runs the same
// analysis code, and writes progress to the DB record (stages, log_tail, a heartbeat every 10 s) and files to the bucket. The web service
// mirrors the record to the browser as it changes; at the end it refreshes its small local files and starts the renders.
// A new lease (the web service restarted, or the worker stopped beating for 2 minutes) supersedes the old one: the old worker sees it on
// its next heartbeat, kills its processes and stops writing.
let idTok = { t: null, exp: 0 };
async function workerToken() {   // a Google ID token for the worker service (Cloud Run checks it; the worker checks it names mvai-run)
  if (process.env.MV_WORKER_TOKEN) return process.env.MV_WORKER_TOKEN;   // local testing
  if (/^http:\/\/(127\.0\.0\.1|localhost)/.test(WORKER_URL)) return null;
  if (idTok.t && Date.now() < idTok.exp) return idTok.t;
  const r = await fetch(`http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=${encodeURIComponent(WORKER_URL)}`, { headers: { 'Metadata-Flavor': 'Google' } });
  if (!r.ok) throw new Error(`identity token ${r.status}`); idTok = { t: (await r.text()).trim(), exp: Date.now() + 45 * 60e3 }; return idTok.t;
}
async function dispatch(job, lease, signal) {
  for (let i = 0; ; i++) {
    let r;
    try { const tok = await workerToken(); r = await fetch(`${WORKER_URL}/_work`, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) }, body: JSON.stringify({ job_id: job.id, lease }) }); }
    catch (e) { if (signal.aborted) throw e; if (i >= 4) throw Object.assign(e, { notStarted: true }); await sleep(3000 * (i + 1)); continue; }
    // refused at the door (a new pool's permission still spreading, a misconfiguration): try for about a minute, then the job is built here
    if ([401, 403, 404].includes(r.status)) { await r.text().catch(() => {}); if (i < 6) { await sleep(10000); continue; } throw Object.assign(new Error(`build worker refused the call (${r.status})`), { notStarted: true }); }
    if ([429, 500, 503].includes(r.status) && i < 60) {   // the pool is full or a container is starting: wait, then try again (about 10 minutes in all)
      await r.text().catch(() => {}); if (i === 0) log(job, 'every build worker is busy: waiting for one'); await sleep(Math.min(15000, 2000 * (i + 1))); continue; }
    const t = await r.text(); if (!r.ok) throw new Error(`build worker answered ${r.status}: ${t.slice(0, 200)}`);
    try { return JSON.parse(t.trim()); } catch { throw new Error(`build worker: unreadable answer (${t.trim().slice(0, 120)})`); }
  }
}
// copy a worker's progress from the DB record into the web service's job and tell the browser; status waits for the final merge (the
// small local files are refreshed first)
const REMOTE_SKIP = new Set(['dir', 'log', 'log_tail', 'log_n', 'renders', 'remote', 'stages', 'status', 'aborted', '_logN']);
function mergeRemote(job, st, final = false) {
  for (const [k, v] of Object.entries(st.stages || {})) { const o = job.stages[k]; if (!o || o.status !== v.status || o.detail !== v.detail || o.pct !== v.pct) { job.stages[k] = v; emit(job, 'stage', { key: k, ...v }); } }
  const t = st.log_tail; if (t?.n > (job._logN || 0)) { for (const line of t.lines.slice(-Math.min(t.lines.length, t.n - (job._logN || 0)))) { job.log.push(line); if (job.log.length > 400) job.log.shift(); emit(job, 'log', { line }); } job._logN = t.n; }
  for (const [k, v] of Object.entries(st)) if (!REMOTE_SKIP.has(k)) job[k] = v;
  if (final) job.status = st.status;
  if (st.remote) job.remote = st.remote;
}
async function refreshLocal(job) {   // the worker's small outputs replace this container's copies; films are rebuilt from their templates
  for (const d of ['content', 'films']) rmSync(J(job, d), { recursive: true, force: true });
  for (const f of ['beats.json', 'beats.js', 'words.json', 'words.voice.json', 'waveform.json', 'track.mp3']) rmSync(J(job, 'audio', f), { force: true });
  mkdirSync(J(job, 'content'), { recursive: true }); mkdirSync(J(job, 'films'), { recursive: true });
  if (store.enabled && job.storage) await store.pull(job, ['content/', 'audio/beats', 'audio/words', 'audio/waveform', 'audio/track.mp3']);
  if (existsSync(J(job, 'content/timeline.json'))) for (const s of job.mode === 'deck' ? deckThemes(job) : listStyles()) ensureFilm(job, s.name);
  const T = readJSON(J(job, 'content/timeline.json'));
  for (const [ev, f] of [['analysis', 'audio/beats.json'], ['waveform', 'audio/waveform.json'], ['lines', 'content/lines.json'], ['spec', 'content/spec.json']]) { const v = readJSON(J(job, f)); if (v) emit(job, ev, v); }
  if (T) emit(job, 'timeline', T);
}
async function remoteAnalysis(job, attempt = 1) {
  const lease = crypto.randomBytes(9).toString('base64url');
  job.status = 'analysing'; job.remote = { lease, since: Date.now(), beat: Date.now(), attempt }; job._logN = 0;
  save(job); await db.saveJobNow(job); if (store.enabled && job.storage) await syncJob(job);   // the record leased, the inputs in the bucket
  remoteActive.add(job.id); emit(job, 'status', { status: 'analysing' });
  const ac = new AbortController(); let done = false, stale = false;
  const poll = (async () => {   // mirror the worker; a worker that stops beating for 2 minutes is given up
    while (!done) {
      await sleep(1500); if (done) break;
      const st = await db.getJob(job.id).catch(() => null); if (!st || st.remote?.lease !== lease) continue;
      mergeRemote(job, st);
      if (Date.now() - (st.remote.beat || 0) > 120e3) { stale = true; ac.abort(); break; }
    }
  })();
  let out = null, err = null;
  try { out = await dispatch(job, lease, ac.signal); } catch (e) { err = e; }
  done = true; await poll;
  const st = await db.getJob(job.id).catch(() => null);
  remoteActive.delete(job.id);
  if (st && st.remote?.lease === lease) mergeRemote(job, st, true);
  delete job.remote; delete job.log_tail; delete job._logN;
  if (err?.notStarted) {   // the pool never took the job: build it in this container, as before the workers (docs/WORKERS.md)
    console.error(JSON.stringify({ severity: 'WARNING', component: 'motion-video', event: 'worker_unavailable', job: job.id, reason: String(err.message).slice(0, 200) }));
    log(job, `build worker unavailable (${String(err.message).slice(0, 120)}): building here instead`); job.status = 'analysing'; save(job);
    return analyseLocal(job);
  }
  if (err || stale || out?.aborted || !['ready', 'drafted', 'error'].includes(job.status)) {
    const why = stale ? 'the build worker stopped responding' : String(err?.message || out?.error || `the build worker ended with status ${job.status}`);
    if (attempt < 2 && !/Data classification|not valid|Unknown voice|consent/i.test(why)) { log(job, `build worker: ${why.slice(0, 200)}; trying once more on a fresh worker`); return remoteAnalysis(job, attempt + 1); }
    return fail(job, new Error(`build worker: ${why}`));
  }
  await refreshLocal(job).catch((e) => log(job, `refresh after build: ${String(e.message).slice(0, 160)}`));
  save(job); emit(job, 'status', { status: job.status, ...(job.error ? { error: job.error } : {}) });
  if (job.status === 'ready') afterReady(job);
}
// the worker side: POST /_work {job_id, lease}, one job per container (Cloud Run concurrency 1)
const leaseLost = (job) => () => { if (job.aborted) return; job.aborted = true; console.log(JSON.stringify({ component: 'motion-video', event: 'work_lease_lost', job: job.id }));
  for (const k of kids.get(job.id) || []) try { k.kill('SIGKILL'); } catch {} };
const workerLease = (job) => ({ lease: job.remote?.lease || '-', onLost: leaseLost(job) });
let workBusy = false;
let selfCaller = null;
async function workHandler(req, res) {
  const caller = callerPrincipal(req);
  if (!WORK_CALLERS.size) { const me = await (selfCaller ||= metaText('instance/service-accounts/default/email').then((x) => x.toLowerCase())); if (me) WORK_CALLERS.add(me); else selfCaller = null; }
  if (!(caller && WORK_CALLERS.has(caller)) && !(process.env.MV_WORKER_ALLOW_LOCAL === '1' && /^(::ffff:)?127\.0\.0\.1$|^::1$/.test(req.socket.remoteAddress || ''))) return json(res, 403, { error: 'only the MVAI web service may start work here' });
  if (workBusy) return json(res, 429, { error: 'busy' });
  let b; try { b = await body(req); } catch { return json(res, 400, { error: 'bad body' }); }
  const st = await db.getJob(String(b.job_id || '')).catch(() => null);
  if (!st || !b.lease || st.remote?.lease !== b.lease) return json(res, 409, { error: 'the job is not leased to this request' });
  workBusy = true; res.writeHead(200, { 'Content-Type': 'application/json' });
  const ka = setInterval(() => res.write(' '), 20e3);   // keeps the connection busy while long steps run (the answer is one JSON line at the end)
  const job = hydrate(st); job.log = []; job.log_n = 0; jobs.set(job.id, job); let beat = null;
  for (const d of ['audio', 'content', 'films', 'out', 'src']) mkdirSync(J(job, d), { recursive: true });   // as newJob() makes them
  console.log(JSON.stringify({ component: 'motion-video', event: 'work_started', job: job.id, owner: job.owner, mode: job.mode, attempt: st.remote.attempt || 1 }));
  try {
    // the heartbeat covers the whole hand-over, the file pull and the final upload included: on a deck with thousands of files each takes
    // minutes, and a silent worker is taken over after 120 s (2026-11-03: two finished builds were cancelled this way)
    beat = setInterval(async () => {
      if (!job.aborted) { job.remote = { ...job.remote, beat: Date.now() }; save(job); }   // a lost lease shows on this write (leaseLost)
    }, 10e3);
    if (store.enabled && job.storage) await store.pull(job);
    await analyseLocal(job);
    if (!job.aborted) { job.remote = { ...job.remote, beat: Date.now(), finished: Date.now() }; if (store.enabled && job.storage) await syncJob(job); clearInterval(beat); beat = null; save(job); await db.saveJobNow(job, workerLease(job)); }
    console.log(JSON.stringify({ component: 'motion-video', event: 'work_done', job: job.id, status: job.status, aborted: !!job.aborted }));
    res.end(JSON.stringify({ status: job.status, error: job.error || null, aborted: !!job.aborted }));
  } catch (e) { res.end(JSON.stringify({ status: 'error', error: String(e.message || e).slice(0, 400) })); }
  finally { clearInterval(ka); if (beat) clearInterval(beat); clearTimeout(pushTimers.get(job.id)); jobs.delete(job.id); kids.delete(job.id); rmSync(job.dir, { recursive: true, force: true }); workBusy = false; }   // the container wipes itself for the next job
}
// an error belongs to the build that failed: a new build or a successful one moves it to the log instead of leaving it on the job
function clearError(job, why) { if (!job.error) return; log(job, `previous error (${why}): ${job.error.slice(0, 300)}`); job.error = null; }
async function ready(job) {
  clearError(job, 'a later build succeeded');
  job.status = 'ready'; save(job); emit(job, 'status', { status: 'ready' }); db.event(job, 'job_ready', { cues: ((T0) => (T0?.cues || T0?.scenes || []).length)(readJSON(J(job, 'content/timeline.json'))) }, job.owner, 'pipeline');
  syncJob(job);
  if (!WORKER) afterReady(job);
}
function afterReady(job) {   // the web service's part of a job becoming ready: start the renders it asked for
  if (job.autoRender?.styles?.length) for (const s of job.autoRender.styles) if (!job.renders[s] || ['error', 'stale'].includes(job.renders[s].status)) { ensureFilm(job, s); enqueue(job, s, job.autoRender.quality || 'smooth', 'auto'); }
}
const readJSON = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };

async function analyse(job) {
  const src = absPath(job, job.source);
  try {
    stage(job, 'decode', 'running');
    await run(job, 'ffmpeg', ['-loglevel', 'error', '-y', '-i', src, '-vn', '-c:a', 'libmp3lame', '-q:a', '2', J(job, 'audio/track.mp3')]);
    await run(job, 'ffmpeg', ['-loglevel', 'error', '-y', '-i', src, '-vn', '-ac', '1', '-ar', '22050', J(job, 'audio/track.wav')]);
    stage(job, 'decode', 'done', 'mp3 + 22 kHz mono wav');
    stage(job, 'beats', 'running', 'tempo, beats, downbeats, onsets, sections, energy');
    writeFileSync(J(job, 'audio/beats.json'), await run(job, PY, [path.join(ROOT, 'engine/beats.py'), J(job, 'audio/track.wav')]));
    const B = JSON.parse(readFileSync(J(job, 'audio/beats.json'), 'utf8'));
    job.meta = { duration: B.duration, bpm: Math.round(B.bpm), beats: B.beats.length, downbeats: B.downbeats.length, sections: B.sections.length };
    stage(job, 'beats', 'done', `${job.meta.bpm} BPM · ${job.meta.beats} beats · ${job.meta.sections} sections`);
    emit(job, 'analysis', B);
    stage(job, 'waveform', 'running');
    writeFileSync(J(job, 'audio/waveform.json'), await run(job, PY, [path.join(ROOT, 'pipeline/waveform.py'), J(job, 'audio/track.wav'), '1600']));
    emit(job, 'waveform', JSON.parse(readFileSync(J(job, 'audio/waveform.json'), 'utf8')));
    stage(job, 'waveform', 'done');
    if (job.options.model === 'none') { writeFileSync(J(job, 'audio/words.json'), '[]'); stage(job, 'transcribe', 'skipped', 'instrumental'); }
    else {
      stage(job, 'transcribe', 'running', `whisper ${job.options.model}: loading model`);
      const words = await run(job, PY, [path.join(ROOT, 'engine/transcribe.py'), J(job, 'audio/track.wav'), job.options.model], { onLine: transcribeProgress(job) });
      writeFileSync(J(job, 'audio/words.json'), words);
      stage(job, 'transcribe', 'done', `${JSON.parse(words).length} words`);
    }
    await buildContent(job); await ready(job);
  } catch (e) { fail(job, e); }
}
const transcribeProgress = (job) => (line, isErr) => {
  const m = line.match(/^PROGRESS ([\d.]+) ([\d.]+) ?(.*)$/);
  if (m) { job.stages.transcribe.pct = Math.min(100, (100 * m[1]) / m[2]); emit(job, 'stage', { key: 'transcribe', ...job.stages.transcribe, detail: `“${m[3]}”` }); }
  else if (isErr && !/warn/i.test(line)) log(job, line.slice(0, 300));
};

async function analyseNarration(job) {
  const P = (f) => path.join(ROOT, 'pipeline', f);
  try {
    for (const f of ['words.json', 'words.voice.json']) try { rmSync(J(job, 'audio', f)); } catch {}
    if (job.mode === 'voice') {
      const src = absPath(job, job.source);
      stage(job, 'decode', 'running');
      await run(job, 'ffmpeg', ['-loglevel', 'error', '-y', '-i', src, '-vn', '-c:a', 'libmp3lame', '-q:a', '2', J(job, 'audio/voice.mp3')]);
      await run(job, 'ffmpeg', ['-loglevel', 'error', '-y', '-i', src, '-vn', '-ac', '1', '-ar', '22050', J(job, 'audio/voice.wav')]);
      stage(job, 'decode', 'done', 'voice-over → mp3 + wav');
      stage(job, 'transcribe', 'running', `whisper ${job.options.model}: loading model`);
      writeFileSync(J(job, 'audio/words.json'), await run(job, PY, [path.join(ROOT, 'engine/transcribe.py'), J(job, 'audio/voice.wav'), job.options.model], { onLine: transcribeProgress(job) }));
      stage(job, 'transcribe', 'done', `${JSON.parse(readFileSync(J(job, 'audio/words.json'), 'utf8')).length} words`);
    } else {
      stage(job, 'voice', 'running', job.voice.provider || (job.voice.google_voice || protLevel(job.voice.classification) ? 'Google TTS' : `ElevenLabs ${TTS_MODEL}`));
      if (job.sample && !job.voice.voice_id) {
        if (!job.voice.consent) throw new Error('Voice cloning needs the consent box ticked.');
        stage(job, 'voice', 'running', 'cloning the voice sample (instant voice clone)');
        const r = JSON.parse((await run(job, PY, [P('clone_voice.py'), absPath(job, job.sample), job.voice.clone_name || `motion-video ${job.id}`, job.voice.classification || 'Unclassified', job.voice.external_processing_ok ? '1' : ''])).trim().split('\n').pop());
        job.voice.voice_id = r.voice_id; job.voice.voice_name = `${job.voice.clone_name || 'Cloned voice'} (clone)`; job.voice.cloned = true; job.voice.provider ||= 'elevenlabs'; log(job, `cloned voice ${r.voice_id}`);
        db.event(job, 'voice_cloned', { voice_id: r.voice_id, consent: true }, job.owner, 'pipeline');
      }
      writeFileSync(J(job, 'content/script.json'), JSON.stringify({ ...job.voice, text: job.script }, null, 1));
      const tout = await run(job, PY, [P('tts.py'), job.dir], { onLine: (line, isErr) => { const m = line.match(/^PROGRESS (\d+) (\d+) (.*)$/); if (m) { job.stages.voice.pct = (100 * m[1]) / m[2]; emit(job, 'stage', { key: 'voice', ...job.stages.voice, detail: `${job.voice.voice_name || 'voice'} · ${m[3]}` }); }
        else if (isErr && line.startsWith('NOTE ')) { (job.notes ||= []).push(line.slice(5, 400)); log(job, line.slice(0, 300)); } else if (isErr) log(job, line.slice(0, 300)); } });
      usageFromBuild(job);
      let ts = {}; try { ts = JSON.parse(tout.trim().split('\n').pop()); } catch {}
      job.voice.provider_used = ts.provider || 'elevenlabs';
      stage(job, 'voice', 'done', ts.provider && ts.provider !== 'elevenlabs' ? `${ts.voice} · ${ts.provider === 'google-ca' ? 'Google TTS, Montréal' : 'Google TTS, global'} · ${ts.model}` : `${job.voice.voice_name || job.voice.voice_id} · ElevenLabs ${TTS_MODEL}`);
    }
    const hasBed = existsSync(J(job, 'src')) && readdirSync(J(job, 'src')).some((f) => f.startsWith('bed.'));
    stage(job, 'mix', 'running', hasBed ? 'voice + ducked music bed → −16 LUFS' : 'voice → −16 LUFS');
    const mix = JSON.parse((await run(job, PY, [P('mix.py'), job.dir])).trim().split('\n').shift());
    writeFileSync(J(job, 'audio/waveform.json'), await run(job, PY, [P('waveform.py'), J(job, 'audio/track.wav'), '1600']));
    emit(job, 'waveform', JSON.parse(readFileSync(J(job, 'audio/waveform.json'), 'utf8')));
    stage(job, 'mix', 'done', `${mix.duration.toFixed(1)} s${mix.bed ? ' · music bed ducked' : ''}`);
    stage(job, 'rhythm', 'running', 'phrases, stresses and topic breaks');
    const rh = JSON.parse((await run(job, PY, [P('speech_rhythm.py'), job.dir])).trim().split('\n').pop());
    const B = JSON.parse(readFileSync(J(job, 'audio/beats.json'), 'utf8'));
    job.meta = { duration: B.duration, bpm: Math.round(B.bpm), beats: B.beats.length, downbeats: B.downbeats.length, sections: B.sections.length };
    emit(job, 'analysis', B); stage(job, 'rhythm', 'done', `${rh.phrases} phrases · ${rh.sections} sections`);
    await buildContent(job); await ready(job);
  } catch (e) { fail(job, e); }
}

// walkthrough / explainer / briefing / story: (optional AI draft) → validate → assets → voice per scene → mix → timeline
const deckStage = (job) => (line, isErr) => {
  const m = line.match(/^STAGE (\w+) ([\d.]+) ?(.*)$/);
  if (m && job.stages[m[1]]) {
    const st = job.stages[m[1]];
    if (st.status === 'pending') stage(job, m[1], 'running', m[3]);
    st.pct = +m[2]; st.detail = m[3]; emit(job, 'stage', { key: m[1], ...st });
    if (+m[2] >= 100) stage(job, m[1], 'done', m[3]);
  } else if (isErr && !/warn/i.test(line)) log(job, line.slice(0, 300));
};
async function analyseDeck(job) {
  try {
    // a job restored on a new instance has only its small files: bring back the uploads, extracted assets and voiced audio before a (re)build
    if (store.enabled && job.storage) { const n = await store.pull(job, ['src/', 'assets/', 'audio/']).catch((e) => { log(job, `restore from storage: ${String(e.message).slice(0, 160)}`); return 0; }); if (n) log(job, `restored ${n} file(s) from storage`); }
    if (job.needsDraft) {
      stage(job, 'draft', 'running', 'reading the images and the transcript');
      const rep = JSON.parse((await run(job, PY, [path.join(ROOT, 'pipeline/draft.py'), job.dir], { onLine: (line, isErr) => {
        const m = line.match(/^STAGE (\w+) ([\d.]+) ?(.*)$/); if (m) { job.stages.draft.pct = +m[2]; job.stages.draft.detail = `${m[1]}: ${m[3]}`; emit(job, 'stage', { key: 'draft', ...job.stages.draft }); } else if (isErr && !/warn/i.test(line)) log(job, line.slice(0, 300)); } })).trim().split('\n').pop());
      usageFromDraft(job);
      job.needsDraft = false; job.draftReport = rep;
      stage(job, 'draft', 'done', `${rep.scenes} scenes · ${rep.images} images matched · ${Math.round(rep.coverage * 100)}% of transcript`);
      emit(job, 'spec', readJSON(J(job, 'content/spec.json')));
      db.event(job, 'deck_drafted', { scenes: rep.scenes, images: rep.images, coverage: rep.coverage, issues: rep.remaining_issues.length }, job.owner, 'pipeline');
      if (job.options.autoBuild === false) { job.status = 'drafted'; save(job); emit(job, 'status', { status: 'drafted' }); syncJob(job); return; }
    } else if (job.stages.draft.status === 'pending') stage(job, 'draft', 'skipped', 'spec supplied');
    for (const k of ['validate', 'assets', 'voice', 'mix', 'timeline']) if (job.stages[k].status !== 'pending') job.stages[k] = { label: job.stages[k].label, status: 'pending' };
    const sum = JSON.parse((await run(job, PY, [path.join(ROOT, 'pipeline/deck_build.py'), job.dir], { onLine: deckStage(job) })).trim().split('\n').pop());
    usageFromBuild(job);
    for (const k of ['validate', 'assets', 'voice', 'mix']) if (job.stages[k].status === 'running') stage(job, k, 'done');
    const T = readJSON(J(job, 'content/timeline.json'));
    job.meta = { duration: T.duration, scenes: T.scenes.length, chapters: T.chapters.length, bpm: 0, beats: 0, sections: T.chapters.length };
    stage(job, 'timeline', 'done', `${sum.scenes} scenes · ${sum.chapters} chapters · ${fmtDur(sum.duration)}${sum.warnings.length ? ` · ${sum.warnings.length} warning(s)` : ''}`);
    for (const w of sum.warnings) log(job, `warning: ${w}`);
    writeFileSync(J(job, 'audio/waveform.json'), await run(job, PY, [path.join(ROOT, 'pipeline/waveform.py'), J(job, 'audio/track.wav'), '1600']));
    emit(job, 'waveform', readJSON(J(job, 'audio/waveform.json'))); emit(job, 'analysis', readJSON(J(job, 'audio/beats.json')));
    emit(job, 'lines', readJSON(J(job, 'content/lines.json'))); emit(job, 'timeline', T);
    writeFileSync(J(job, 'audio/beats.js'), `window.BEATS=${readFileSync(J(job, 'audio/beats.json'), 'utf8')};\nwindow.WORDS=${readFileSync(J(job, 'audio/words.json'), 'utf8')};\n`);
    for (const t of deckThemes(job)) ensureFilm(job, t.name);
    if (job.kit) await kitCheck(job, T);
    if (!job.autoRender && job.spec_theme) job.autoRender = null;
    await ready(job);
  } catch (e) { fail(job, e); }
}
// ---------- usage limits: estimated spend per person per day ----------
// Prices are estimates (env-tunable): a Cloud Run Jobs task second (2 vCPU + 4 GiB), ElevenLabs per 1,000 characters actually voiced (cache
// hits are free), a generated image, Claude per million tokens. A person past MV_LIMIT_USD_DAY (default $500) today (Edmonton day) cannot
// start new builds, drafts or renders until midnight; running work finishes. Admins and MV_LIMIT_EXEMPT are exempt; MV_LIMIT_USD_DAY_FOR sets one person's own limit.
const numEnv = (k, d) => (Number.isFinite(Number(process.env[k])) && process.env[k] !== '' && process.env[k] != null ? Number(process.env[k]) : d);
const PRICES = { task_s: numEnv('MV_PRICE_TASK_S', 0.000044), tts_1k_chars: numEnv('MV_PRICE_TTS_1K', 0.30), tts_google_1k_chars: numEnv('MV_PRICE_TTS_GOOGLE_1K', 0.02), image: numEnv('MV_PRICE_IMAGE', 0.08),
  claude_in_m: numEnv('MV_PRICE_CLAUDE_IN_M', 3), claude_out_m: numEnv('MV_PRICE_CLAUDE_OUT_M', 15) };
const LIMIT_USD_DAY = numEnv('MV_LIMIT_USD_DAY', 500);
const LIMIT_FOR = new Map((process.env.MV_LIMIT_USD_DAY_FOR || '').split(/[,;]/).map((s) => s.trim().toLowerCase().split('=')).filter(([e, v]) => e && Number(v) > 0).map(([e, v]) => [e, Number(v)]));   // a person's own daily limit: "name@example.org=2000,..."
const limitOf = (owner) => LIMIT_FOR.get(String(owner || '').toLowerCase()) ?? LIMIT_USD_DAY;
const LIMIT_EXEMPT = new Set((process.env.MV_LIMIT_EXEMPT || '').split(/[,;]/).map((s) => s.trim().toLowerCase()).filter(Boolean));
const spendCache = new Map();   // owner -> { usd, at }: the day's total, re-read at most every 20 s
function recordUsage(job, kind, parts, usd) {
  usd = Math.round(usd * 10000) / 10000; if (!(usd > 0)) return 0;
  db.event(job, 'usage', { kind, usd, ...parts }, job.owner, 'pipeline'); const c = spendCache.get(job.owner); if (c) c.usd += usd; return usd;
}
function readUsageFile(job, rel) { const f = J(job, rel); try { const u = readJSON(f); rmSync(f, { force: true }); return u; } catch { return null; } }
function usageFromBuild(job) {
  const u = readUsageFile(job, 'content/usage.json'); if (!u) return;
  recordUsage(job, 'build', { tts_chars: u.tts_chars || 0, tts_chars_google: u.tts_chars_google || 0, images: u.images || 0 },
    ((u.tts_chars || 0) / 1000) * PRICES.tts_1k_chars + ((u.tts_chars_google || 0) / 1000) * PRICES.tts_google_1k_chars + (u.images || 0) * PRICES.image);
}
function usageFromDraft(job) {
  const u = readUsageFile(job, 'content/draft-usage.json'); if (!u) return;
  recordUsage(job, 'draft', { calls: u.calls || 0, in_tokens: u.in_tokens || 0, out_tokens: u.out_tokens || 0 },
    ((u.in_tokens || 0) / 1e6) * PRICES.claude_in_m + ((u.out_tokens || 0) / 1e6) * PRICES.claude_out_m);
}
function usageFromRender(job, r) {   // machine seconds ~ machines x the slowest task's time (an upper bound)
  if (!r.machines || !r.cloudTasksMs) return;
  const ms = r.machines * (r.cloudTasksMs / 1000);
  recordUsage(job, 'render', { style: r.style || null, machines: r.machines, machine_s: Math.round(ms) }, ms * PRICES.task_s);
}
const edmontonMidnight = () => { const now = new Date(), d = new Date(now.toLocaleString('en-US', { timeZone: 'America/Edmonton' })); const off = now - d;
  const m = new Date(d); m.setHours(24, 0, 0, 0); return new Date(m.getTime() + off).toISOString(); };
async function spendOf(owner) {
  const c = spendCache.get(owner); if (c && Date.now() - c.at < 20000) return c.usd;
  const usd = await db.spendToday(owner).catch(() => 0); spendCache.set(owner, { usd, at: Date.now() }); return usd;
}
async function checkSpend(id, owner = id?.email) {
  const lim = limitOf(owner);
  if (!owner || id?.admin || LIMIT_EXEMPT.has(String(owner).toLowerCase()) || !(lim > 0)) return;
  const usd = await spendOf(owner);
  if (usd >= lim) { const e = new Error(`Daily usage limit reached: about $${usd.toFixed(2)} of $${lim} today. New builds, drafts and renders start again after midnight (Edmonton time), at ${edmontonMidnight()}. Ask an MVAI admin if you need more.`);
    e.status = 429; e.extra = { limit_usd: lim, spent_usd: Math.round(usd * 100) / 100, resets_at: edmontonMidnight() }; throw e; }
}
async function usageOf(owner, id) { return { spent_usd_today: Math.round((await spendOf(owner)) * 100) / 100, limit_usd_day: limitOf(owner), exempt: !!(id?.admin || LIMIT_EXEMPT.has(String(owner).toLowerCase())), resets_at: edmontonMidnight(), prices: PRICES }; }

// ---------- share links ----------
const isProtected = (label) => /protected|secret|classified/i.test(String(label || '')) && !/^\s*unclassified\s*$/i.test(String(label || ''));
async function shareTarget(token) {
  const sh = await db.getShare(token).catch(() => null);
  if (!sh || sh.revoked || new Date(sh.expires) < new Date()) return null;
  const job = await getJob(sh.job_id); if (!job) return null;
  const r = (sh.style && job.renders?.[sh.style]?.status === 'done' && job.renders[sh.style]) || Object.values(job.renders || {}).find((x) => x.status === 'done');
  return r ? { sh, job, r } : null;
}
async function serveShare(req, res, token, what) {
  const t = await shareTarget(token);
  if (!t) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end('<!doctype html><meta charset="utf-8"><title>Link expired</title><body style="font:16px system-ui;padding:40px">This share link has expired or was revoked. Ask the person who sent it for a new one.</body>'); }
  const { sh, job, r } = t;
  if (what) {
    const rel = what === 'video.mp4' ? r.file : what === 'poster.jpg' ? r.file.replace(/\.mp4$/, '.cover.jpg') : r.vtt; if (!rel) return notFound(res);
    const f = J(job, rel), hdr = { 'Cache-Control': 'private, max-age=300', 'X-Robots-Tag': 'noindex' };
    if (what === 'video.mp4' && !req.headers.range) db.shareViewed(token);
    if (existsSync(f)) return sendFile(req, res, f, hdr);
    if (store.enabled && STREAM_FROM_BUCKET.test(rel) && await sendObject(req, res, job, rel, hdr)) return;   // not copied into memory
    if (!existsSync(f)) await store.pullFile(job, rel).catch(() => {});
    if (!existsSync(f) && what === 'poster.jpg') await ensureCover(job, rel).catch(() => {});
    return existsSync(f) ? sendFile(req, res, f, hdr) : notFound(res);
  }
  const title = esc(job.library?.title || job.name || 'Video'), cls = esc(job.classification || 'Unclassified'), exp = new Date(sh.expires).toISOString().slice(0, 10);
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' });
  res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>:root{color-scheme:light dark}body{margin:0;font:16px/1.5 system-ui,sans-serif;background:#0b1520;color:#e8eef4}main{max-width:1100px;margin:0 auto;padding:24px 16px}
video{width:100%;aspect-ratio:16/9;background:#000;border-radius:8px}h1{font-size:22px;margin:0 0 12px}p{color:#a9b8c6;font-size:14px}.pill{display:inline-block;padding:2px 8px;border-radius:99px;background:#1d2b3a;font:12px ui-monospace,monospace;margin-left:8px}</style></head>
<body><main><h1>${title}<span class="pill">${cls.toUpperCase()}</span></h1>
<!-- most films draw their own captions, so the caption track is offered, not switched on -->
<video controls preload="metadata" poster="/share/${token}/poster.jpg" src="/share/${token}/video.mp4">${r.vtt ? `<track kind="captions" srclang="en" label="English" src="/share/${token}/captions.vtt">` : ''}</video>
<p>Shared from MVAI. This link works until ${exp}. Please do not forward it outside the people it was meant for.</p></main></body></html>`);
}
const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// cover image (engine/cover.py): the best-scoring settled scene frame, the card image in the app and the API's poster
async function makeCover(job, r, film, base) {
  const out = path.join(path.dirname(film), `${base}.cover.jpg`), meta = existsSync(J(job, 'content/timeline.json')) ? J(job, 'content/timeline.json') : J(job, 'audio/beats.json');
  try { await run(job, PY, [path.join(ROOT, 'engine/cover.py'), film, out, meta], { nice: true }); if (existsSync(out)) { r.cover = `out/${base}.cover.jpg`; if (store.enabled) await store.push(job, [r.cover]).catch(() => {}); } }
  catch (e) { log(job, `cover: ${String(e.message).slice(0, 160)}`); }
}
const coverOf = (r) => r?.cover || r?.poster || null;
const coversInFlight = new Map();   // "<job>/<rel>" -> Promise: a missing cover is made once, on first request
async function ensureCover(job, rel) {   // rel: out/<base>.cover.jpg for a finished render made before covers existed
  const key = `${job.id}/${rel}`; if (coversInFlight.has(key)) return coversInFlight.get(key);
  const r = Object.values(job.renders || {}).find((x) => x.status === 'done' && x.file && rel === x.file.replace(/\.mp4$/, '.cover.jpg')); if (!r) return false;
  const p = (async () => { const film = J(job, r.file); if (!existsSync(film)) await store.pullFile(job, r.file).catch(() => {}); if (!existsSync(film)) return false;
    for (const f of ['content/timeline.json', 'audio/beats.json']) if (!existsSync(J(job, f))) await store.pullFile(job, f).catch(() => {});
    await makeCover(job, r, film, path.basename(r.file, '.mp4')); save(job); return existsSync(J(job, rel)); })().finally(() => coversInFlight.delete(key));
  coversInFlight.set(key, p); return p;
}
// kit fit check: text a kit had to shorten or drop goes into the timeline warnings, so the caller sees it before rendering
async function kitCheck(job, T) {
  const theme = deckThemes(job)[0]?.name; if (!theme) return;
  try { const r = JSON.parse((await run(job, 'node', [path.join(ROOT, 'engine/kitcheck.mjs'), `http://127.0.0.1:${PORT}/jobs/${job.id}/films/${theme}/index.html`, J(job, 'content/timeline.json')], { nice: true })).trim().split('\n').pop());
    const add = [...r.warnings.map((w) => `fit: ${w}`), ...r.errors.map((e) => `page error: ${e}`)]; if (!add.length) return;
    T.warnings = [...(T.warnings || []).filter((w) => !/^(fit|page error): /.test(w)), ...add]; writeFileSync(J(job, 'content/timeline.json'), JSON.stringify(T));
    for (const w of add) log(job, `warning: ${w}`);
  } catch (e) { log(job, `kit fit check skipped: ${String(e.message || e).slice(0, 160)}`); }
}
// the public name of a job's mode: walkthrough jobs are built by the deck engine internally (mode 'deck') but are called walkthroughs everywhere
const modeName = (m) => (m === 'deck' ? 'walkthrough' : m === 'presenter' ? 'academy-presenter' : m);
const fmtDur = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

async function buildContent(job) {
  if (job.mode === 'deck') return analyseDeck(job);
  stage(job, 'lines', 'running');
  writeFileSync(J(job, 'audio/beats.js'), `window.BEATS=${readFileSync(J(job, 'audio/beats.json'), 'utf8')};\nwindow.WORDS=${readFileSync(J(job, 'audio/words.json'), 'utf8')};\n`);
  const lyr = J(job, 'content/lyrics.txt');
  writeFileSync(J(job, 'content/lines.json'), await run(job, PY, [path.join(ROOT, 'pipeline/auto_lines.py'), J(job, 'audio/words.json'), existsSync(lyr) ? lyr : '']));
  const lines = JSON.parse(readFileSync(J(job, 'content/lines.json'), 'utf8'));
  stage(job, 'lines', 'done', `${lines.length} lines · ${lines.filter((l) => l.chorus).length} chorus`);
  emit(job, 'lines', lines);
  const tk = job.mode === 'song' ? 'timeline' : 'storyboard';
  stage(job, tk, 'running', tk === 'storyboard' ? (ENT.key ? 'Claude storyboards sections and fact cards from the narration' : 'heuristic storyboard (no Ent Tools key)') : '');
  writeFileSync(J(job, 'content/brief.json'), JSON.stringify(job.brief, null, 1));
  const summary = JSON.parse((await run(job, PY, [path.join(ROOT, tk === 'timeline' ? 'pipeline/auto_timeline.py' : 'pipeline/storyboard.py'), job.dir])).trim().split('\n').pop());
  stage(job, tk, 'done', Object.entries(summary.by_type).map(([k, v]) => `${v} ${k}`).join(' · ') + (summary.storyboard ? ` · ${summary.storyboard}` : ''));
  emit(job, 'timeline', readJSON(J(job, 'content/timeline.json')));
  for (const s of listStyles()) ensureFilm(job, s.name);
}
function ensureFilm(job, style) {
  const d = J(job, 'films', style); mkdirSync(d, { recursive: true });
  if (job.mode === 'deck') {   // walkthrough films: the deck renderer, themed
    const html = readFileSync(path.join(ROOT, 'engine/deck.html'), 'utf8').replace('<head>', `<head><script>window.DECK_THEME=${JSON.stringify(style)};</script>`);
    return writeFileSync(path.join(d, 'index.html'), html);
  }
  writeFileSync(path.join(d, 'index.html'), readFileSync(path.join(ROOT, 'engine/film.html'), 'utf8').replace('__STYLE__', style).replace('__TIMELINE__', '../../content/timeline.js'));
}
function fail(job, e) {
  const k = Object.keys(job.stages).find((k) => job.stages[k].status === 'running');
  if (k) stage(job, k, 'error', String(e.message || e).slice(0, 400));
  job.status = 'error'; job.error = String(e.message || e); save(job); emit(job, 'status', { status: 'error', error: job.error });
  db.event(job, 'job_error', { error: job.error.slice(0, 500) }, job.owner, 'pipeline');
}

// ---------- render queue (MAX_RENDERS films at once × WORKERS browsers each) ----------
const queue = []; let active = 0;
function enqueue(job, style, quality, via = 'ui', actor = null) {
  const prevCloud = via === 'recovery' ? job.renders[style]?.cloud : null;   // a cloud execution still running after a restart is re-attached, not restarted
  job.renders[style] = { style, quality, status: 'queued', done: 0, total: 0, fps: 0, queuedAt: Date.now(), ...(prevCloud ? { cloud: prevCloud } : {}) };
  emit(job, 'render', job.renders[style]); save(job);
  db.event(job, 'render_queued', { style, quality }, actor || job.owner, via);
  queue.push([job, style]); pumpRenders();
}
// next render: the shortest film first (frames = duration x fps), so a 20 s clip never waits behind a 25-minute walkthrough;
// anything that has waited 10 minutes goes first, so long films are never starved
function nextIndex() {
  const now = Date.now(), cost = ([j, st]) => (j.meta?.duration || 600) * (j.renders[st]?.quality === 'smooth' ? 2 : j.renders[st]?.quality === 'preview' ? 0.4 : 1);
  const old = queue.findIndex(([j, st]) => now - (j.renders[st]?.queuedAt || now) > 600000); if (old >= 0) return old;
  let best = 0; queue.forEach((q, i) => { if (cost(q) < cost(queue[best])) best = i; }); return best;
}
function pumpRenders() {
  if (CLOUD) {   // Cloud Run Jobs: a film takes up to CLOUD_MAX machines (one slice each); half the pool when others are waiting
    while (queue.length && cloudBusy < CLOUD_MAX) {
      const i = nextIndex(), [job, style] = queue[i], r = job.renders[style], free = CLOUD_MAX - cloudBusy;
      const want = Math.max(1, Math.min(CLOUD_MAX, Math.ceil((job.meta?.duration || 60) / CLOUD_SLICE_S)));
      const n = r.cloud?.n || Math.min(want, free, queue.length > 1 ? Math.max(1, Math.floor(CLOUD_MAX / 2)) : CLOUD_MAX);
      if (n > free) break;
      queue.splice(i, 1); cloudBusy += n; active++; r.cloudN = n;
      // [render fix] the machines go back to the pool as soon as they finish (cloudRender calls this), not after the join on the service
      let freed = false; const release = () => { if (freed) return; freed = true; cloudBusy -= n; pumpRenders(); };
      Object.defineProperty(r, 'releaseMachines', { value: release, configurable: true, enumerable: false });
      renderOne(job, style).finally(() => { active--; release(); });
    }
    return;
  }
  while (active < MAX_RENDERS && queue.length) { const [job, style] = queue.splice(nextIndex(), 1)[0]; active++; renderOne(job, style).finally(() => { active--; pumpRenders(); }); }
}

// ---------- cloud renders (MV_RENDER_BACKEND=cloudrun): one Cloud Run Job execution per film, one task per time slice ----------
const CLOUD = process.env.MV_RENDER_BACKEND === 'cloudrun' && store.enabled && db.enabled;
const CLOUD_JOB = process.env.MV_RENDER_JOB || 'mv-render', CLOUD_MAX = Number(process.env.MV_CLOUD_MAX_TASKS || 20), CLOUD_SLICE_S = Number(process.env.MV_CLOUD_SLICE_S || 8);
// the project: MV_GCP_PROJECT, else the one the service runs in (metadata server)
let GCP_PROJECT = process.env.MV_GCP_PROJECT || '';
const gcpProject = async () => GCP_PROJECT || (GCP_PROJECT = await metaText('project/project-id'));
async function metaText(path) {
  try { const r = await fetch(`http://metadata.google.internal/computeMetadata/v1/${path}`, { headers: { 'Metadata-Flavor': 'Google' }, signal: AbortSignal.timeout(2000) }); return r.ok ? (await r.text()).trim() : ''; }
  catch { return ''; }
}
const GCP_REGION = process.env.MV_GCP_REGION || 'northamerica-northeast1';
let cloudBusy = 0, fallbackChain = Promise.resolve();
async function gcpToken() {
  if (process.env.MV_GCS_ACCESS_TOKEN) return process.env.MV_GCS_ACCESS_TOKEN;
  const r = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', { headers: { 'Metadata-Flavor': 'Google' } });
  return (await r.json()).access_token;
}
async function runApi(method, url, body) {
  const r = await fetch(url, { method, headers: { Authorization: `Bearer ${await gcpToken()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`Cloud Run API ${r.status}: ${d.error?.message || r.statusText}`); return d;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// [render fix] the film's AAC track, encoded once per track (not once per join) and while the machines render, so the join is two stream
// copies. A 5:24 track takes ~13 s of one core to encode on an idle machine, and minutes on a busy service.
const aacJobs = new Map();   // "<job>|<mtime>|<size>" -> Promise<path>
function cloudAudio(job) {
  const src = J(job, 'audio/track.mp3'); if (!existsSync(src)) return Promise.resolve(null);
  const st = statSync(src), key = `${job.id}|${st.mtimeMs}|${st.size}`, out = path.join(os.tmpdir(), 'mv-aac', `${job.id}-${Math.round(st.mtimeMs)}-${st.size}.m4a`);
  if (existsSync(out)) return Promise.resolve(out);
  if (!aacJobs.has(key)) {
    const dir = path.dirname(out), tmp = path.join(dir, `.tmp-${path.basename(out)}`); mkdirSync(dir, { recursive: true });
    aacJobs.set(key, run(job, 'ffmpeg', ['-loglevel', 'error', '-y', '-i', src, '-vn', '-c:a', 'aac', '-b:a', '192k', tmp])
      .then(() => { for (const f of readdirSync(dir)) if (f.startsWith(job.id + '-')) rmSync(path.join(dir, f), { force: true }); copyFileSync(tmp, out); rmSync(tmp, { force: true }); return out; })
      .catch(() => null).finally(() => aacJobs.delete(key)));
  }
  return aacJobs.get(key);
}
async function cloudRender(job, style, r, { film, prev, sdir, every, dur }) {
  if (!dur) throw new Error('unknown film length');
  const fps = r.quality === 'smooth' ? 60 : 30, frames = Math.round(dur * fps), n = r.cloud?.n || r.cloudN || 1;
  const aac = cloudAudio(job);   // [render fix] in parallel with the machines
  const startExec = async (rid, extra = {}, taskCount = n) => {   // [render fix] one execution; extra env for a retry of lost slices
    const env = { MV_RENDER_ID: rid, MV_JOB_ID: job.id, MV_STYLE: style, MV_BUCKET: job.storage.bucket, MV_PREFIX: job.storage.prefix, MV_FPS: String(fps), MV_DUR: String(dur),
      MV_SCALE: r.quality === 'preview' ? '0.5' : '1', MV_CRF: r.quality === 'preview' ? '24' : r.quality === 'smooth' ? '18' : '16', MV_SAMPLES: String(every), ...extra };
    const op = await runApi('POST', `https://run.googleapis.com/v2/projects/${await gcpProject()}/locations/${GCP_REGION}/jobs/${CLOUD_JOB}:run`,
      { overrides: { taskCount, timeout: '3600s', containerOverrides: [{ env: Object.entries(env).map(([name, value]) => ({ name, value })) }] } });
    return op.metadata?.name;
  };
  if (!r.cloud?.execution) {
    await syncJob(job);   // the machines read the job's inputs from its bucket
    const rid = `${job.id}-${style}-${Date.now().toString(36)}`;
    r.cloud = { rid, n, execution: await startExec(rid), started: Date.now() }; save(job);
    log(job, `[${style}] rendering on ${n} cloud machine${n > 1 ? 's' : ''} (${CLOUD_JOB}, ${(dur / n).toFixed(1)} s of film each)`);
    db.event(job, 'cloud_render_started', { style, tasks: n, execution: r.cloud.execution }, job.owner, 'pipeline');
  } else log(job, `[${style}] re-attached to cloud render ${r.cloud.execution}`);
  const { rid } = r.cloud;
  const sampleTotal = (() => { let k = 0; for (let t = 0.5; t < dur - 0.25; t += every) k++; return k; })();
  Object.assign(r, { phase: 'boot', total: frames, done: 0, sampleTotal, machines: n });
  emit(job, 'render', r);
  const seen = new Set(); let lastExec = 0, lastPrev = 0, lastDone = -1, lastChange = Date.now(), lastEmit = 0;
  mkdirSync(sdir, { recursive: true });
  for (;;) {
    await sleep(1000);
    const rows = await db.renderTasks(rid);
    const doneN = rows.reduce((a, x) => a + (x.done || 0), 0), live = rows.filter((x) => x.state === 'rendering');
    Object.assign(r, { done: Math.min(frames, doneN), fps: Math.round(live.reduce((a, x) => a + (x.fps || 0), 0) * 10) / 10,
      segs: Object.fromEntries(rows.filter((x) => x.a != null && x.state !== 'booting').map((x) => [x.task, [x.a / fps, x.b / fps, x.state === 'done' ? x.b / fps : (x.playhead ?? x.a / fps)]])) });
    r.eta = r.fps ? Math.round((frames - r.done) / r.fps) : null;
    for (const x of await db.renderSamples(rid, [...seen])) { seen.add(x.t); writeFileSync(path.join(sdir, `${x.t.toFixed(1)}.jpg`), x.jpg); r.samples.push(Math.round(x.t * 10) / 10); }
    r.phase = !live.length && !rows.some((x) => x.state === 'done') ? 'boot' : seen.size < sampleTotal && r.done < frames * 0.2 ? 'design' : 'render';
    if (Date.now() - lastPrev > 1500) { lastPrev = Date.now(); const pv = await db.renderPreview(rid); if (pv?.preview) { writeFileSync(prev, pv.preview); r.previewT = pv.preview_t; r.previewV = Date.now(); } }
    if (Date.now() - lastEmit > 700) { lastEmit = Date.now(); emit(job, 'render', r); }
    if (rows.length === n && rows.every((x) => x.state === 'done')) { r.cloudTasksMs = Date.now() - r.cloud.started; r.releaseMachines?.(); break; }
    if (r.done !== lastDone) { lastDone = r.done; lastChange = Date.now(); } else if (Date.now() - lastChange > 300000) throw new Error('no progress from the cloud machines for 5 minutes');
    if (Date.now() - lastExec > 8000 && r.cloud.execution) {
      lastExec = Date.now(); const st = await runApi('GET', `https://run.googleapis.com/v2/${r.cloud.execution}`).catch(() => null);
      if (st?.completionTime || st?.failedCount) { const again = await db.renderTasks(rid); if (!(again.length === n && again.every((x) => x.state === 'done')) && (st.completionTime || (st.failedCount && !st.runningCount && !st.retriedCount))) {
        // [render fix] lost slices are re-rendered in the cloud once (one browser each), not the whole film on the service
        const lost = [...Array(n).keys()].filter((k) => again.find((x) => x.task === k)?.state !== 'done');
        if (!r.cloud.retried && lost.length && lost.length <= Math.max(1, Math.ceil(n / 2))) {
          r.cloud.retried = lost.length; r.cloud.execution = await startExec(rid, { MV_SLICES: lost.join(','), MV_SLICE_COUNT: String(n), MV_WORKERS: '1', MV_VIDEO_WORKERS: '1' }, lost.length); save(job);
          log(job, `[${style}] ${lost.length} cloud slice${lost.length > 1 ? 's' : ''} failed (${(again.find((x) => x.error)?.error || '').split('\n').find((l) => /Error|crash/i.test(l))?.trim().slice(0, 120) || 'error'}); rendering them again on ${lost.length} machine${lost.length > 1 ? 's' : ''}`);
          db.event(job, 'cloud_render_retry', { style, tasks: lost.length, slices: lost.join(',').slice(0, 300), execution: r.cloud.execution }, job.owner, 'pipeline');
          lastChange = Date.now(); continue;
        }
        throw new Error(`cloud execution ended with ${st.failedCount || 0} failed task(s): ${again.filter((x) => x.error).map((x) => x.error).join(' | ').slice(0, 300)}`); } }
    }
  }
  // join the slices (stream copy) and add the audio once, exactly as render.mjs does for its own parts
  r.phase = 'package'; emit(job, 'render', r);
  const rows = (await db.renderTasks(rid)).filter((x) => x.seg).sort((a, b) => a.task - b.task), tmp = film + '.cloud';
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  const tj = Date.now();
  const parts = rows.map((x) => path.join(tmp, `${String(x.task).padStart(3, '0')}.mp4`));
  { let i = 0; await Promise.all(Array.from({ length: Math.min(16, rows.length) }, async () => { while (i < rows.length) { const k = i++; await store.downloadObject(job.storage.bucket, rows[k].seg, parts[k]); } })); }   // [render fix] 16 at a time
  const tdl = Date.now();
  writeFileSync(path.join(tmp, 'list.txt'), parts.map((f) => `file '${f}'`).join('\n'));
  await run(job, 'ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-c', 'copy', path.join(tmp, 'silent.mp4')]);
  const track = await aac;   // [render fix] encoded while the machines rendered: the mux is a stream copy (fallback: encode here, as before)
  await run(job, 'ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(tmp, 'silent.mp4'), '-i', track || J(job, 'audio/track.mp3'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
    ...(track ? ['-c:a', 'copy'] : ['-c:a', 'aac', '-b:a', '192k']), '-shortest', '-movflags', '+faststart', film]);
  rmSync(tmp, { recursive: true, force: true }); r.joinMs = Date.now() - tj;
  store.removePrefix(job.storage.bucket, `${job.storage.prefix}render-segs/${rid.replace(/[^\w.-]/g, '_')}/`).catch(() => {}); db.renderCleanup(rid).catch(() => {});
  r.cloudSeconds = Math.round((Date.now() - r.cloud.started) / 1000);
  log(job, `[${style}] ${n} cloud slice${n > 1 ? 's' : ''} joined: ${frames} frames in ${r.cloudSeconds} s (machines ${((r.cloudTasksMs || 0) / 1000).toFixed(1)} s, download ${((tdl - tj) / 1000).toFixed(1)} s, join ${(r.joinMs / 1000).toFixed(1)} s)`);
  db.event(job, 'cloud_render_done', { style, tasks: n, seconds: r.cloudSeconds, frames, tasks_s: Math.round((r.cloudTasksMs || 0) / 100) / 10, download_s: Math.round((tdl - tj) / 100) / 10, join_s: Math.round(r.joinMs / 100) / 10, retried: r.cloud.retried || 0, aac_copy: !!track }, job.owner, 'pipeline');
}
async function cancelCloud(r) { if (r.cloud?.execution) await runApi('POST', `https://run.googleapis.com/v2/${r.cloud.execution}:cancel`, {}).catch(() => {}); }
async function renderOne(job, style) {
  const r = job.renders[style]; r.status = 'rendering'; r.started = Date.now();
  if (job.stages.render.status !== 'running') stage(job, 'render', 'running', CLOUD ? `cloud: up to ${CLOUD_MAX} machines` : `${WORKERS} workers per film · ${MAX_RENDERS} film(s) at once`);
  emit(job, 'render', r);
  const outDir = J(job, 'out'); mkdirSync(outDir, { recursive: true });
  const base = `${style}${r.quality === 'preview' ? '-preview' : r.quality === 'smooth' ? '-60fps' : ''}`;
  const film = path.join(outDir, `${base}.mp4`), prev = path.join(outDir, `${style}.live.jpg`);
  const url = `http://127.0.0.1:${PORT}/jobs/${job.id}/films/${style}/index.html`;
  // design pass: a keyframe every 5 s (2.5 s for films under a minute) is drawn first, so the UI can show the whole storyboard at once
  const dur = job.meta?.duration || readJSON(J(job, 'audio/beats.json'))?.duration || 0, every = dur && dur < 60 ? 2.5 : 5;
  const sdir = path.join(outDir, `${style}.samples`); rmSync(sdir, { recursive: true, force: true });
  Object.assign(r, { duration: dur, phase: 'design', samples: [], sampleEvery: every, sampleTotal: 0, segs: {}, sampleDir: `out/${style}.samples` });
  const args = [path.join(ROOT, 'engine/render.mjs'), url, '--out', film, '--workers', String(WORKERS), '--audio', J(job, 'audio/track.mp3'), '--progress', '--preview', prev,
    '--samples', String(every), '--samples-dir', sdir];
  if (r.quality === 'preview') args.push('--scale', '0.5', '--fps', '30', '--crf', '24');
  else if (r.quality === 'smooth') args.push('--fps', '60', '--crf', '18');
  else args.push('--fps', '30');
  let lastEmit = 0; const throttled = () => { if (Date.now() - lastEmit > 350) { lastEmit = Date.now(); emit(job, 'render', r); } };
  const localRender = () => run(job, 'node', args, {
      onLine: (line) => {
        let m;
        if ((m = line.match(/^PROGRESS (\d+) (\d+) ([\d.]+)/))) {
          Object.assign(r, { done: +m[1], total: +m[2], fps: +m[3], eta: Math.round((+m[2] - +m[1]) / Math.max(0.1, +m[3])), phase: 'render' });
          throttled();
        } else if ((m = line.match(/^SAMPLES (\d+)/))) { r.sampleTotal = +m[1]; emit(job, 'render', r); }
        else if ((m = line.match(/^SAMPLE ([\d.]+) (\d+)\/(\d+)/))) { r.samples.push(+m[1]); throttled(); }
        else if ((m = line.match(/^SEG (\d+) ([\d.]+) ([\d.]+) ([\d.]+)/))) { r.segs[m[1]] = [+m[2], +m[3], +m[4]]; throttled(); } else if ((m = line.match(/^PREVIEW (\d+) ([\d.]+)/))) { r.previewT = +m[2]; r.previewV = Date.now(); emit(job, 'render', r); }
        else if (/rendered \d+ frames/.test(line)) log(job, `[${style}] ${line.replace(/→.*/, '').trim()}`);
        else log(job, `[${style}] ${line.slice(0, 240)}`);
      },
    });
  try {
    if (CLOUD && job.storage) {
      try { await cloudRender(job, style, r, { film, prev, sdir, every, dur }); }
      catch (e) { log(job, `[${style}] cloud render failed (${String(e.message || e).slice(0, 240)}); rendering on the service instead`); db.event(job, 'cloud_render_failed', { style, error: String(e.message).slice(0, 300) }, job.owner, 'pipeline');
        await cancelCloud(r); r.cloud = null; r.releaseMachines?.(); Object.assign(r, { phase: 'design', samples: [], segs: {}, machines: 1, note: 'The cloud render failed; rendering on the service (slower).' });
        // [render fix] machines: the service; fallback renders on the service run one at a time (several at once starved each other: 4.3 fps)
        const before = fallbackChain; let done; fallbackChain = new Promise((ok) => (done = ok)); await before; try { await localRender(); } finally { done(); } delete r.note; }
    } else await localRender();
    // the film is downloadable as soon as it exists; review sheets and the share copy follow in parallel (they never hold a render slot)
    r.done = r.total; r.phase = 'package'; r.status = 'packaging'; emit(job, 'render', r); stage(job, 'package', 'running', store.enabled ? `${style}: copy to storage` : style);
    const size = statSync(film).size; r.size = size;
    for (const ext of ['vtt', 'srt']) if (existsSync(J(job, `content/captions.${ext}`))) { copyFileSync(J(job, `content/captions.${ext}`), path.join(outDir, `${base}.${ext}`)); r[ext] = `out/${base}.${ext}`; }
    if (existsSync(J(job, 'content/chapters.vtt'))) { copyFileSync(J(job, 'content/chapters.vtt'), path.join(outDir, `${base}.chapters.vtt`)); r.chapters = `out/${base}.chapters.vtt`; }
    Object.assign(r, { status: 'done', phase: 'done', file: `out/${base}.mp4`, ms: Date.now() - r.started, extras: 'pending' });   // served from this instance at once; the bucket copy follows
    syncJob(job);
    stage(job, 'package', 'done', `${style} ready${store.enabled ? ' · stored' : ''}`);
    usageFromRender(job, { ...r, style });
    db.event(job, 'render_done', { style, quality: r.quality, ms: r.ms, size: r.size, fps: r.fps, machines: r.machines || null, cloud_s: r.cloudSeconds || null }, job.owner, 'pipeline');
    Promise.all([
      run(job, 'bash', [path.join(ROOT, 'engine/review.sh'), film, J(job, 'audio/beats.json')], { nice: true }).finally(() => { for (const [k, f] of [['poster', 'poster'], ['contact', 'contact']]) if (existsSync(path.join(outDir, `${base}.${f}.png`))) r[k] = `out/${base}.${f}.png`; }),
      makeCover(job, r, film, base),
      size > 25 * 1024 * 1024 ? run(job, 'bash', [path.join(ROOT, 'engine/share.sh'), film, outDir + '/share'], { nice: true }).then(() => { r.share = `out/share/${base}.mp4`; r.shareSize = statSync(path.join(outDir, 'share', `${base}.mp4`)).size; }) : null,
    ]).catch((e) => log(job, `[${style}] review sheets / share copy: ${String(e.message).slice(0, 200)}`))
      .finally(async () => { r.extras = 'done'; await syncJob(job); emit(job, 'render', r); save(job); });
  } catch (e) { r.status = 'error'; r.error = String(e.message || e).slice(0, 400); log(job, `[${style}] ${r.error}`); db.event(job, 'render_error', { style, error: r.error }, job.owner, 'pipeline'); }
  if (!Object.values(job.renders).some((x) => ['queued', 'rendering', 'packaging'].includes(x.status))) stage(job, 'render', Object.values(job.renders).some((x) => x.status === 'done') ? 'done' : 'error', `${Object.values(job.renders).filter((x) => x.status === 'done').length} film(s)`);
  emit(job, 'render', r); save(job);
}

// ---------- styles ----------
let styleCache = null;
function listStyles() {
  if (styleCache) return styleCache;
  const dir = path.join(ROOT, 'engine/styles'), FILM = ['swiss', 'signal', 'morph', 'riot', 'aurora'];
  styleCache = readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => {
    const name = f.slice(0, -3), md = existsSync(path.join(dir, name + '.md')) ? readFileSync(path.join(dir, name + '.md'), 'utf8') : '';
    const title = (md.match(/^#\s+(.+)$/m) || [, name])[1].replace(/^\w+\s+—\s+/, '').replace(/["“”]/g, '').replace(/^./, (c) => c.toUpperCase());
    const body = md.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    const pitch = (body[0] || '').replace(/^\W*(one-line )?pitch\W*/i, '').replace(/\*\*/g, '');
    const use = (body.find((l) => /^\W*use (it )?for/i.test(l)) || '').replace(/^\W*use (it )?for\W*/i, '').replace(/\*\*/g, '');
    const hex = [...new Set(md.match(/#[0-9A-Fa-f]{6}\b/g) || [])].slice(0, 6);
    const g = (p) => (existsSync(path.join(ROOT, 'gallery', p)) ? `/gallery/${p}` : null);
    const ported = /lemo-opuscar|huashu-art-motion/i.test(md);   // ported from one of the two libraries (credited anywhere in its .md)
    return { name, title, pitch, use, hex, film: FILM.includes(name), ported, thumb: existsSync(path.join(PUB, 'styles', name + '.jpg')) ? `/styles/${name}.jpg` : null,
      clip: g(`web/${name}.mp4`), stills: ['6.5', '62.8', '11', '89.6', '206'].map((t) => g(`thumbs/${name}-${t}.jpg`)).filter(Boolean) };
  }).sort((a, b) => (b.film - a.film) || (a.film ? FILM.indexOf(a.name) - FILM.indexOf(b.name) : a.name.localeCompare(b.name)));
  return styleCache;
}

// ---------- job creation (multipart from the UI, JSON from the API/MCP) ----------
function orderStages(job) {
  const set = STAGE_SETS[job.mode || 'song'], st = job.stages; if (!set || !st || typeof st !== 'object') return;
  const order = set.map(([k]) => k), keys = Object.keys(st);
  const sorted = [...order.filter((k) => k in st), ...keys.filter((k) => !order.includes(k))];
  if (sorted.join() !== keys.join()) job.stages = Object.fromEntries(sorted.map((k) => [k, st[k]]));
}
function setStages(job) { job.stages = Object.fromEntries(STAGE_SETS[job.mode].map(([k, label]) => [k, { label, status: 'pending' }])); }
function newJob(owner, who = null) {
  const id = crypto.randomBytes(6).toString('hex'), dir = path.join(JOBS, id);
  for (const d of ['audio', 'content', 'films', 'out', 'src']) mkdirSync(path.join(dir, d), { recursive: true });
  const job = { id, dir, owner, created: Date.now(), status: 'analysing', mode: 'song', name: 'untitled', options: {}, brief: {}, source: null, stages: {}, renders: {}, log: [] };
  if (who?.key) job.api_key = { name: who.key, prefix: who.keyPrefix, ...(who.actingFor ? { on_behalf_via: who.actingFor } : {}) };   // which agent made it (filter: GET /api/v1/jobs?key=)
  if (who?.atlas) job.atlas = who.atlas;   // which Atlas project or agent asked (filter: ?project=, ?agent=)
  setStages(job); jobs.set(id, job); return job;
}
const MODELS = ['none', 'tiny', 'base', 'small', 'medium', 'large-v3'];
// fields: mode, brief(obj), model, lyrics, script, voice_id, voice_name, clone_name, consent, speed, style; files: {audio, bed, sample} (abs paths + filename)
async function finishJob(job, fields, files, ident, via) {
  const mode = ['song', 'voice', 'script'].includes(fields.mode) ? fields.mode : 'song';
  if (mode !== 'script' && !files.audio) throw new Error(mode === 'song' ? 'Attach a song (mp3, wav, m4a, flac or ogg).' : 'Attach the voice-over recording.');
  if (mode === 'script' && !(fields.script || '').trim()) throw new Error('Paste the script to narrate.');
  const vprov = VOICE_PROVIDERS.includes(fields.voice_provider) ? fields.voice_provider : null;
  const gpick = googleVoices().find((v) => v.name.toLowerCase() === String(fields.voice_id || fields.voice_name || '').split(' - ')[0].trim().toLowerCase());
  const googleVoice = (vprov && vprov !== 'elevenlabs') || gpick || (!vprov && protLevel(fields.classification) && !files.sample);
  if (mode === 'script' && !fields.voice_id && !files.sample && !googleVoice) throw new Error('Choose a voice, or attach a voice sample to clone.');
  if (mode === 'script' && files.sample && !fields.consent) throw new Error('Tick the consent box to clone a voice.');
  job.mode = mode; setStages(job);
  job.source = rel(job, files.audio?.path); job.sample = rel(job, files.sample?.path); job.bed = rel(job, files.bed?.path);
  job.brief = fields.brief || {};
  job.name = String(files.audio?.filename || job.brief.title || 'Narrated explainer').replace(/[^\w .,'()&-]/g, '').slice(0, 80);
  job.options = { model: MODELS.includes(fields.model) ? fields.model : 'medium' };
  if (mode === 'script') job.script = String(fields.script).slice(0, 40000), job.voice = { voice_id: gpick ? null : fields.voice_id || null, voice_name: gpick ? gpick.name : fields.voice_name || '', clone_name: String(fields.clone_name || '').slice(0, 60), consent: !!fields.consent,
    classification: String(fields.classification || 'Unclassified').slice(0, 40), provider: vprov || (gpick ? 'google-ca' : null), google_voice: gpick?.name || null,
    model: googleVoice ? (String(fields.voice_model || '').slice(0, 60) || null) : TTS_MODEL, external_processing_ok: fields.external_processing_ok === true || fields.external_processing_ok === 'true' || fields.external_processing_ok === 'yes', cloned: false,
    stability: +fields.stability || 0.5, similarity: 0.75, style: +fields.style || 0.2, speed: Math.min(1.2, Math.max(0.7, +fields.speed || 1)) };
  const ov = mode === 'script' && officialVoice(job.voice.voice_id);   // an official voice keeps its own settings unless the request names speed or style
  if (ov) { job.voice.voice_name = ov.name; if (ov.settings && !+fields.speed) job.voice.speed = ov.settings.speed ?? null; if (ov.settings && !+fields.style) job.voice.style = ov.settings.style ?? null; }
  if (fields.lyrics && String(fields.lyrics).trim() && mode !== 'script') writeFileSync(J(job, 'content/lyrics.txt'), String(fields.lyrics));
  if (fields.styles?.length) job.autoRender = { styles: fields.styles.filter((s) => listStyles().some((x) => x.name === s)), quality: ['preview', 'smooth', 'full'].includes(fields.quality) ? fields.quality : 'smooth' };
  job.storage = await store.locate(job.owner, job.id);   // throws (503) when the owner's private bucket is unavailable: never filed elsewhere
  const sz = Object.values(files).reduce((a, f) => a + statSync(f.path).size, 0);
  stage(job, 'upload', 'done', mode === 'script' ? `${job.script.split(/\s+/).length} words${files.bed ? ' · bed' : ''}${files.sample ? ' · voice sample' : ''}` : `${(sz / 1048576).toFixed(1)} MB${files.bed ? ' · with bed' : ''}`);
  db.event(job, 'job_created', { mode, name: job.name, storage: job.storage?.kind || 'local', auto_render: job.autoRender || null }, ident.email, via);
  startAnalysis(job);
  return job;
}
// ---------- walkthrough jobs ----------
const safeName = (n) => path.basename(String(n || 'image')).replace(/[^\w.-]/g, '_').slice(0, 80);
// rough length before voicing: ElevenLabs reads about 2.4 words a second at speed 1; each scene adds 0.35 s lead + 0.75 s tail (deck_build.py)
function estimateDeck(spec) {
  const wps = 2.3 * (spec.voice?.speed || 1), scenes = (spec.scenes || []).map((sc, i) => { const w = String(sc.narration || '').split(/\s+/).filter(Boolean).length;
    return { scene: sc.id || `${String(i + 1).padStart(2, '0')}-${sc.type}`, words: w, seconds: Math.round(10 * (w ? 0.35 + w / wps + 0.75 + (sc.hold ?? (sc.type === 'quiz' ? (sc.seconds || 10) + 1.2 : 0)) : sc.type === 'quiz' ? Math.max(sc.duration || 0, (sc.seconds || 10) + 4) : sc.duration || 2.5)) / 10 }; });
  const total = scenes.reduce((a, x) => a + x.seconds, 0);
  return { total_s: Math.round(total), minutes: Math.round(total / 6) / 10, scenes, note: 'Estimate from word counts; the real length comes from the voiced narration.' };
}
// spec: a walkthrough spec (build directly) or null (draft from `draft` input); files: [{name, path}] attached images in ORDER
// ---------- Academy presenter lessons: the glass-panel track (presenter/), a second renderer beside the deck engine ----------
// A spec with kit "academy-presenter" makes a presenter job. Phase 1 (a build worker, no Higgsfield spending): narration with the official
// voices, word timing and pieces, the plan and its cost estimate, still presenter tracks, the glass graphics and the HyperFrames check.
// Then the job waits: the owner listens to the narration and approves it with a budget (approve_presenter). Phase 2, the paid one, runs in
// the Cloud Run Job mv-presenter (app/presenter-worker.mjs): lip-sync with the four gates and re-rolls under that budget, stitch, render at
// 1080p60, validate. The film becomes the job's "glass" render, in the library like any other video.
const PRES_KIT = 'academy-presenter', PRES_DIR = path.join(ROOT, 'presenter');
const PRES_PY = process.env.PRESENTER_PYTHON || PY;   // the presenter track's own Python 3.12 environment in the image (Dockerfile.base)
const PRES_MAX_USD = numEnv('MV_PRESENTER_MAX_USD', 150);                            // the most one job may be given
const PRES_JOB = process.env.MV_PRESENTER_JOB || 'mv-presenter';                      // Cloud Run Job of the paid phase (with storage on)
const HF_BIN = existsSync(path.join(ROOT, 'node_modules/.bin/hyperframes')) ? path.join(ROOT, 'node_modules/.bin/hyperframes') : null;   // hyperframes@0.9.49, pinned in package.json
const presenterProfiles = () => Object.fromEntries(readdirSync(path.join(PRES_DIR, 'presenters')).filter((n) => !n.startsWith('_')).map((n) => [n, readJSON(path.join(PRES_DIR, 'presenters', n, 'presenter.json'))]).filter(([, p]) => p));
// a mixed lesson (the owner, 2026-11-16): spec.parts = [{part: "presenter", paragraphs, scenes, presenter_on?, presenter?}, {part: "lesson", scenes (goa-academy),
// theme?, voice?, kit_options?, captions?}, ...]. Presenter parts are this track (glass); a lesson part is a talking-only section in the Academy deck
// style (goa-academy), voiced by the last speaker unless it names a voice. Without parts the spec itself is one presenter part.
const PRES_TOP = ['title', 'badge', 'gap', 'end_hold', 'classification', 'language', 'level', 'gate_mode', 'auto_fix_edge_px', 'pose_continuity', 'seam', 'seam_check', 'max_piece_seconds', 'join_short_sentences', 'max_takes'];   // the lesson-wide settings every presenter part takes (a part may set its own)
function presenterParts(spec) {
  if (!Array.isArray(spec.parts)) return null;
  let last = spec.presenter || 'verity';
  return spec.parts.map((p, i) => {
    if (p?.part === 'lesson') return { kind: 'lesson', index: i + 1, spec: p, voice: p.voice || { name: last.charAt(0).toUpperCase() + last.slice(1) } };   // the last speaker's official voice
    const paras = (p?.paragraphs || []).map((x) => (typeof x === 'string' ? { text: x } : x)); let who = p?.presenter || last;
    const named = paras.map((x) => (who = x.presenter || who)); const first = p?.presenter || last; last = named.length ? named[named.length - 1] : first;
    const sub = { kit: PRES_KIT, ...Object.fromEntries(PRES_TOP.filter((k) => spec[k] != null).map((k) => [k, spec[k]])), ...p, presenter: first }; delete sub.part;
    return { kind: 'presenter', index: i + 1, spec: sub, dir: `lesson/part${i + 1}` };
  });
}
function presenterSpecErrors(spec) {
  if (Array.isArray(spec.parts)) {
    const errs = []; if (!spec.parts.length) return ['parts: at least one part'];
    if (!spec.parts.some((p) => p?.part !== 'lesson')) errs.push('parts: at least one presenter part (a lesson without a presenter is an academy-lesson video)');
    for (const pt of presenterParts(spec)) {
      if (pt.kind === 'lesson') { if (!Array.isArray(pt.spec.scenes) || !pt.spec.scenes.length) errs.push(`parts[${pt.index - 1}] (lesson): scenes, the goa-academy screens of this section (get_video_type academy-lesson)`);
        else if (pt.spec.scenes.some((x) => !String(x?.narration || '').trim() && !x?.duration)) errs.push(`parts[${pt.index - 1}] (lesson): every scene needs narration (or a duration)`); }
      else for (const e of presenterSpecErrors({ ...pt.spec, parts: undefined })) errs.push(`parts[${pt.index - 1}]: ${e}`);
    }
    return errs;
  }
  const errs = presenterOptionErrors(spec), P = presenterProfiles(), names = Object.keys(P).filter((n) => P[n].status === 'ready');
  const paras = Array.isArray(spec.paragraphs) ? spec.paragraphs : [];
  if (!paras.length) errs.push('paragraphs: the narration, one entry per paragraph ("text" or {presenter, text})');
  if (paras.length > 200) errs.push('paragraphs: at most 200');
  const def = spec.presenter || 'verity'; if (!names.includes(def)) errs.push(`presenter "${def}": one of ${names.join(', ')}`);
  let chars = 0;
  let last = def;   // a paragraph that names nobody: the last speaker
  paras.forEach((p, i) => { const t = typeof p === 'string' ? p : p?.text, who = (last = (typeof p === 'object' && p?.presenter) || last); chars += String(t || '').length;
    if (!String(t || '').trim()) errs.push(`paragraphs[${i}]: empty`); if (!names.includes(who)) errs.push(`paragraphs[${i}].presenter "${who}": one of ${names.join(', ')}`);
    else if ((P[who].language || 'en') !== (spec.language || 'en')) errs.push(`paragraphs[${i}].presenter "${who}" speaks ${P[who].language === 'fr' ? 'French' : 'English'}: set "language": "${P[who].language || 'en'}" for this lesson, or choose ${names.filter((n) => (P[n].language || 'en') === (spec.language || 'en')).join(' or ')}`); });
  if (chars > 40000) errs.push(`the narration is ${chars} characters; at most 40,000 for one lesson`);
  if (!Array.isArray(spec.scenes) || !spec.scenes.length) errs.push('scenes: at least one scene (get_video_type academy-presenter)');
  return errs;
}
function presenterOptionErrors(sp) {   // the optional take and piece settings (presenter/academy/mvai_opts.py): defaults are today's behaviour
  const e = [], num = (k, lo, hi) => { if (sp[k] != null && !(typeof sp[k] === 'number' && sp[k] >= lo && sp[k] <= hi)) e.push(`${k}: a number from ${lo} to ${hi}`); };
  if (sp.gate_mode != null && !['strict', 'review'].includes(sp.gate_mode)) e.push('gate_mode: "strict" (default) or "review"');
  if (sp.pose_continuity != null && !['starter', 'previous'].includes(sp.pose_continuity)) e.push('pose_continuity: "starter" (default) or "previous"');
  if (sp.seam_check != null && !['report', 'retake'].includes(sp.seam_check)) e.push('seam_check: "report" (default) or "retake"');
  num('auto_fix_edge_px', 0, 150); num('max_piece_seconds', 2, 13); num('max_takes', 1, 8);
  if (sp.language != null && !['en', 'fr'].includes(sp.language)) e.push('language: "en" (default) or "fr" (the French presenters Marie-Pierre and Michel)');
  if (sp.level != null && ![1, 2, 3, 4].includes(sp.level)) e.push('level: the Academy level, 1 (default), 2, 3 or 4: it picks each presenter\'s look for the level');
  if (sp.join_short_sentences != null && typeof sp.join_short_sentences !== 'boolean') e.push('join_short_sentences: true (default) or false');
  if (sp.seam != null) { if (typeof sp.seam !== 'object' || Array.isArray(sp.seam)) e.push('seam: {"tilt_deg": 5, "scale_pct": 5, "shift_px": 30} (any of them)');
    else for (const [k, v] of Object.entries(sp.seam)) if (!['tilt_deg', 'scale_pct', 'shift_px'].includes(k) || !(typeof v === 'number' && v > 0 && v <= 200)) e.push(`seam.${k}: tilt_deg, scale_pct or shift_px, a number above 0`); }
  return e;
}
function presenterSaid(sp) {   // what a presenter lesson says, as scenes for the writing checks: paragraphs, and the narration of lesson parts
  const paras = (list, pre) => (list || []).map((x, i) => ({ id: `${pre}paragraph-${i + 1}`, type: 'paragraph', narration: typeof x === 'string' ? x : x?.text || '' }));
  if (!Array.isArray(sp.parts)) return paras(sp.paragraphs, '');
  return sp.parts.flatMap((pt, k) => (pt?.part === 'lesson' ? (pt.scenes || []).map((x, i) => ({ id: `part${k + 1}-${x.id || i + 1}`, type: x.type || 'scene', narration: x.narration || '' })) : paras(pt?.paragraphs, `part${k + 1}-`)));
}
function estimatePresenter(spec) {   // measured on MVAI's narration with the official voices: 2.8 words a second (reference script 2.74, duo test 3.09)
  if (Array.isArray(spec.parts)) {   // a mixed lesson: the presenter parts cost lip-sync; lesson parts are deck sections (no lip-sync)
    const E = spec.parts.map((pt) => (pt?.part === 'lesson' ? { seconds: estimateDeck({ ...pt, kit: 'goa-academy', voice: { speed: 0.92 } }).total_s || 0, words: 0, presenter_pieces: 0, generated_seconds: 0, estimate_usd: 0, with_rerolls_usd: 0 } : estimatePresenter({ ...pt, gap: spec.gap })));
    const sum = (k) => Math.round(E.reduce((a, x) => a + (typeof x[k] === 'number' ? x[k] : 0), 0) * 100) / 100;
    return { seconds: Math.round(sum('seconds')), presenter_pieces: sum('presenter_pieces'), generated_seconds: sum('generated_seconds'), estimate_usd: sum('estimate_usd'), with_rerolls_usd: sum('with_rerolls_usd'), by_part: E,
      note: 'a rough estimate; the exact pieces and cost come after create (presenter.plan), before anything is paid' };
  }
  const paras = (spec.paragraphs || []).map((p) => (typeof p === 'string' ? p : p?.text || '')), w = paras.join(' ').split(/\s+/).filter(Boolean).length;
  const speech = w / 2.8, total = speech + paras.length * (spec.gap ?? 1.0), on = spec.presenter_on && spec.presenter_on !== 'always' ? 0.6 : 1;   // a lesson with gaps: about 60% on screen (the reference: 53%)
  const pieces = Math.max(1, Math.round((speech * on) / 5.4)), gen = pieces * 8;   // a 5.4 s piece is generated as 8 s (length + 1.7, rounded up)
  return { seconds: Math.round(total), words: w, presenter_pieces: pieces, generated_seconds: gen, estimate_usd: Math.round(gen * 0.13 * 100) / 100, with_rerolls_usd: Math.round(gen * 0.13 * 1.28 * 100) / 100,
    note: 'a rough estimate from the word count; the exact pieces and cost come after create (presenter.plan), before anything is paid' };
}
async function createPresenter(job, { spec, files = [] }, ident, via) {
  job.mode = 'presenter'; setStages(job); job.kit = PRES_KIT;
  const errs = presenterSpecErrors(spec); if (errs.length) throw Object.assign(new Error('The presenter spec is not valid: ' + errs.join('; ')), { status: 400 });
  writeFileSync(J(job, 'content/spec.json'), JSON.stringify(spec, null, 1)); job.needsDraft = false;
  job.classification = String(spec.classification || 'Unclassified').slice(0, 40);
  job.name = String(spec.title || 'Academy lesson').replace(/[^\w .,'()&:·-]/g, '').slice(0, 80);
  job.options = { autoBuild: true }; job.autoRender = null;
  job.presenter = { state: 'preparing', runs: 0 };
  job.storage = await store.locate(job.owner, job.id);
  await presenterChildren(job, spec, files, ident, via);
  const pp = presenterParts(spec), npar = pp ? pp.reduce((a, p) => a + (p.kind === 'presenter' ? p.spec.paragraphs.length : 0), 0) : spec.paragraphs.length, nsc = pp ? pp.reduce((a, p) => a + p.spec.scenes.length, 0) : spec.scenes.length;
  stage(job, 'upload', 'done', `spec · ${pp ? `${pp.length} parts · ` : ''}${npar} paragraphs · ${nsc} scenes${files.length ? ` · ${files.length} asset(s)` : ''}`);
  db.event(job, 'job_created', { mode: 'presenter', parts: pp ? pp.map((p) => p.kind) : null, paragraphs: npar, scenes: nsc, assets: files.length }, ident.email, via);
  startAnalysis(job); return job;
}
// the lesson parts of a mixed lesson: each is its own goa-academy deck job (built and rendered by MVAI's deck engine, 1080p60), owned by the same
// person and linked to this job; the presenter run waits for their films and joins everything into one programme
async function presenterChildren(job, spec, files, ident, via) {
  const parts = presenterParts(spec); if (!parts) { delete job.presenter.parts; return; }
  const old = job.presenter.parts || [];
  job.presenter.parts = [];
  for (const pt of parts) {
    if (pt.kind === 'presenter') { job.presenter.parts.push({ kind: 'presenter', dir: pt.dir }); continue; }
    const theme = pt.spec.theme || 'academy-light', cs = { kit: 'goa-academy', theme, title: `${spec.title || job.name} · part ${pt.index}`, voice: pt.voice, classification: spec.classification || 'Unclassified',
      ...(pt.spec.kit_options ? { kit_options: pt.spec.kit_options } : {}), ...(pt.spec.captions != null ? { captions: pt.spec.captions } : {}), ...(pt.spec.terms ? { terms: pt.spec.terms } : {}), ...(pt.spec.assets ? { assets: pt.spec.assets } : {}), scenes: pt.spec.scenes };
    const sig = crypto.createHash('sha1').update(JSON.stringify(cs)).digest('hex').slice(0, 12), prev = old.find((o) => o.kind === 'lesson' && o.index === pt.index);
    if (prev && prev.sig === sig) { job.presenter.parts.push(prev); continue; }   // unchanged: keep its film
    let child;
    if (prev) { child = await getJob(prev.job); if (child) await api.updateSpec(child.id, { spec: cs, themes: [theme], quality: 'smooth' }, ident, via).catch((e) => { log(job, `part ${pt.index}: ${e.message}`); child = null; }); }
    if (!child) {
      child = newJob(job.owner, ident); child.parent = job.id;
      const cf = files.map((f) => { const dest = J(child, 'src', 'assets', path.basename(f.path)); mkdirSync(path.dirname(dest), { recursive: true }); copyFileSync(f.path, dest); return { name: f.name, path: dest }; });
      await createDeck(child, { spec: cs, files: cf, styles: [theme], quality: 'smooth' }, ident, via);
    }
    job.presenter.parts.push({ kind: 'lesson', index: pt.index, job: child.id, style: theme, file: `out/${theme}-60fps.mp4`, voice: pt.voice, sig });
    log(job, `part ${pt.index}: lesson section ${child.id} (${theme}, voice ${pt.voice.name || pt.voice.voice_id})`);
  }
}
async function analysePresenter(job) {
  const L = (...a) => J(job, 'lesson', ...a);
  try {
    if (store.enabled && job.storage) { const n = await store.pull(job, ['src/', 'lesson/']).catch((e) => { log(job, `restore from storage: ${String(e.message).slice(0, 160)}`); return 0; }); if (n) log(job, `restored ${n} file(s) from storage`); }
    for (const [k, st] of Object.entries(job.stages)) if (k !== 'upload' && st.status !== 'pending') job.stages[k] = { label: st.label, status: 'pending' };
    mkdirSync(L('film/assets'), { recursive: true });
    const spec = readJSON(J(job, 'content/spec.json')), parts = presenterParts(spec);
    const dirs = parts ? parts.filter((p) => p.kind === 'presenter').map((p) => ({ rel: p.dir, spec: p.spec })) : [{ rel: 'lesson', spec }];
    for (const d of dirs) { const D = J(job, d.rel); mkdirSync(path.join(D, 'film/assets'), { recursive: true }); writeFileSync(path.join(D, 'spec.json'), JSON.stringify(d.spec, null, 1));
      if (existsSync(J(job, 'src/assets'))) for (const f of readdirSync(J(job, 'src/assets'))) copyFileSync(J(job, 'src/assets', f), path.join(D, 'film/assets', f)); }
    let sum;
    if (store.enabled && job.storage) sum = await prepareInPresenterImage(job);   // the presenter image: the bundle's ffmpeg, Python and packages
    else if (!parts) { const out = await run(job, PRES_PY, ['-m', 'academy.mvai_job', L(), 'prepare'], { cwd: PRES_DIR, onLine: deckStage(job), env: HF_BIN ? { ACADEMY_HF_BIN: HF_BIN } : null });
      sum = JSON.parse(out.trim().split('\n').filter((l) => l.startsWith('{')).pop()); }
    else sum = await prepareLocalParts(job);   // a workstation: the worker's own code, on this job's folder
    const chars = sum.narration?.tts_chars || 0; if (chars) recordUsage(job, 'build', { tts_chars: chars }, (chars / 1000) * PRICES.tts_1k_chars);
    copyFileSync(L('out/narration.mp3'), J(job, 'audio/track.mp3'));
    await run(job, 'ffmpeg', ['-loglevel', 'error', '-y', '-i', L('work/vo/master.wav'), '-ac', '1', '-ar', '22050', J(job, 'audio/track.wav')]);
    writeFileSync(J(job, 'audio/waveform.json'), await run(job, PY, [path.join(ROOT, 'pipeline/waveform.py'), J(job, 'audio/track.wav'), '1600']));
    job.meta = { duration: sum.narration.duration, scenes: parts ? parts.reduce((a, p) => a + p.spec.scenes.length, 0) : spec.scenes.length, pieces: sum.plan.pieces, bpm: 0, beats: 0, sections: sum.narration.paragraphs, ...(parts ? { parts: parts.length } : {}) };
    const P = job.presenter || {};
    job.presenter = { ...P, state: sum.check.ok ? 'awaiting_approval' : 'needs_fix', plan: sum.plan, check: sum.check, narration_sha: sum.narration_sha, prepared: Date.now(),
      superseded: sum.superseded || null, narration: { duration: sum.narration.duration, paragraphs: sum.narration.paragraphs, file: 'audio/track.mp3' } };
    if (sum.superseded) log(job, sum.superseded);
    for (const c of sum.check.contrast || []) log(job, `contrast: "${c.text}" ${c.ratio}:1 at ${c.time} s (WCAG AA asks ${c.requiredRatio}:1; the approved glass design does the same)`);
    stage(job, 'approval', 'pending', sum.check.ok ? `waiting for the owner: listen to the narration, then approve it with a budget (estimate $${sum.plan.estimate_usd.toFixed(2)}, about $${sum.plan.estimate_with_rerolls_usd.toFixed(2)} with re-rolls)`
      : `fix the spec first: ${sum.check.errors.slice(0, 2).join('; ')}`);
    db.event(job, 'presenter_prepared', { pieces: sum.plan.pieces, on_screen: sum.plan.on_screen, estimate_usd: sum.plan.estimate_usd, check: sum.check.ok }, job.owner, 'pipeline');
    await ready(job);
  } catch (e) { fail(job, e); }
}
// phase 1 in the Cloud Run Job mv-presenter (its image matches the bundle's environment: the pieces of audio Higgsfield gets are cut by the
// same ffmpeg the gates later measure with), followed here like a paid run; then the narration and the lesson's files come back from storage
async function prepareInPresenterImage(job) {
  await syncJob(job); const run = `p${Date.now().toString(36)}`, env = { MV_JOB_ID: job.id, MV_PRES_RUN: run, MV_PRES_PHASE: 'prepare', ...(job.presenter.parts ? { MV_PRES_PARTS: JSON.stringify(job.presenter.parts) } : {}) };
  await db.presenterRunSet(job.id, run, { state: 'queued', stage: 'voice', pct: 0, detail: 'starting a presenter machine' });
  const op = await runApi('POST', `https://run.googleapis.com/v2/projects/${await gcpProject()}/locations/${GCP_REGION}/jobs/${PRES_JOB}:run`,
    { overrides: { taskCount: 1, timeout: '3600s', containerOverrides: [{ env: Object.entries(env).map(([name, value]) => ({ name, value })) }] } });
  log(job, `preparing on ${PRES_JOB} (${op.metadata?.name || 'execution'})`); let seen = 0; const t0 = Date.now();
  for (;;) {
    await sleep(4000); const r = await db.presenterRun(job.id, run).catch(() => null); if (!r) continue;
    if (r.updated_s !== seen) { seen = r.updated_s; if (r.stage && job.stages[r.stage]) { const st = job.stages[r.stage]; if (st.status === 'pending') stage(job, r.stage, 'running', r.detail || ''); st.pct = r.pct; st.detail = r.detail; emit(job, 'stage', { key: r.stage, ...st }); if (r.pct >= 100) stage(job, r.stage, 'done', r.detail || ''); } }
    if (r.state === 'done') { for (const f of ['lesson/out/narration.mp3', 'lesson/work/vo/master.wav', 'lesson/spec.json']) await store.pullFile(job, f); return r.summary; }
    if (r.state === 'failed') throw new Error(`preparing the lesson: ${r.error || 'the presenter machine failed'}`);
    if (Date.now() - t0 > 3600e3) throw new Error('preparing the lesson took over an hour');
  }
}
async function prepareLocalParts(job) {   // no storage: run the presenter worker here, as the cloud job would
  const run = `p${Date.now().toString(36)}`;
  await new Promise((ok, no) => { const p = spawn('node', [path.join(ROOT, 'app/presenter-worker.mjs')], { cwd: ROOT, env: { ...process.env, MV_JOB_ID: job.id, MV_PRES_RUN: run, MV_PRES_PHASE: 'prepare', MV_LOCAL_DIR: job.dir, MV_PRES_PARTS: JSON.stringify(job.presenter.parts || []) }, stdio: ['ignore', 'pipe', 'pipe'] });
    p.stdout.on('data', (b) => { for (const l of String(b).split('\n')) if (l.trim()) try { const e = JSON.parse(l); if (e.event === 'log' || e.event === 'stderr') log(job, `[presenter] ${e.line}`); } catch {} });
    p.on('close', (c) => (c === 0 ? ok() : no(new Error(`preparing the lesson failed (exit ${c}): ${readJSON(J(job, 'lesson', `run-${run}.json`))?.error || ''}`)))); });
  return readJSON(J(job, 'lesson', `run-${run}.json`))?.summary;
}
const presenterView = (job, req) => {   // what the API shows of a presenter job
  const P = job.presenter; if (!P) return null; const b = publicBase(req);
  return { state: P.state, narration_url: `${b}/jobs/${job.id}/audio/track.mp3`, narration_seconds: P.narration?.duration, plan: P.plan, check: P.check,
    budget_usd: P.budget_usd ?? null, spent_usd: P.spent_usd ?? 0, progress: P.progress || null, needs_review: P.needs_review || [], missing: P.missing || [], flagged: P.flagged || [], seams: P.seams || null, retake: P.retake || null, pieces: P.pieces || [], validate: P.validate || null,
    audio_offset: P.audio_offset || null, error: P.error || null, approved_by: P.approved_by || null, runs: P.runs || 0,
    parts: P.parts ? P.parts.map((p, i) => (p.kind === 'presenter' ? { part: i + 1, kind: 'presenter (glass)' } : { part: i + 1, kind: 'lesson (Academy deck style)', job_id: p.job, voice: p.voice, theme: p.style,
      narration_url: `${b}/jobs/${p.job}/audio/track.mp3`, status_url: `${b}/api/v1/jobs/${p.job}` })) : undefined,
    next: P.state === 'awaiting_approval' ? 'listen to narration_url; then approve_presenter {job_id, narration_approved: true, budget_usd}' : P.state === 'needs_fix' ? 'fix the spec (check.errors) and send it again with update_walkthrough'
      : ['queued', 'running'].includes(P.state) ? 'poll get_video every 30-60 s' : P.state === 'done' ? (P.needs_review?.length ? 'watch the pieces in needs_review: no take passed every gate' : 'watch the film') : null };
};
async function startPresenterRun(job) {
  const P = job.presenter, env = { MV_JOB_ID: job.id, MV_PRES_RUN: P.run, MV_PRES_BUDGET_USD: String(P.budget_usd), MV_PRES_PHASE: P.phase || 'produce', ...(P.parts ? { MV_PRES_PARTS: JSON.stringify(P.parts) } : {}), ...(P.phase === 'retake' && P.retake_request ? { MV_PRES_RETAKE: JSON.stringify(P.retake_request) } : {}) };
  await db.presenterRunSet(job.id, P.run, { state: 'queued', stage: 'setup', pct: 0, detail: 'starting a presenter machine', budget_usd: P.budget_usd }).catch(() => {});
  rmSync(J(job, 'lesson', `run-${P.run}.json`), { force: true });
  if (store.enabled && job.storage) {
    await syncJob(job);   // the machine reads the lesson from the job's bucket
    const op = await runApi('POST', `https://run.googleapis.com/v2/projects/${await gcpProject()}/locations/${GCP_REGION}/jobs/${PRES_JOB}:run`,
      { overrides: { taskCount: 1, timeout: '21600s', containerOverrides: [{ env: Object.entries(env).map(([name, value]) => ({ name, value })) }] } });
    P.execution = op.metadata?.name || null; log(job, `presenter run ${P.run} on ${PRES_JOB} (budget $${P.budget_usd})`);
  } else {   // local (a workstation): the same worker as a child process, on this job's folder
    const p = spawn('node', [path.join(ROOT, 'app/presenter-worker.mjs')], { cwd: ROOT, env: { ...process.env, ...env, MV_LOCAL_DIR: job.dir }, stdio: ['ignore', 'pipe', 'pipe'] });
    p.stdout.on('data', (b) => { for (const l of String(b).split('\n')) if (l.trim()) try { const e = JSON.parse(l); if (e.event === 'log' || e.event === 'stderr') log(job, `[presenter] ${e.line}`); } catch {} });
    P.execution = `local:${p.pid}`;
  }
  save(job); watchPresenter(job);
}
const presWatch = new Set();
async function watchPresenter(job) {
  if (presWatch.has(job.id)) return; presWatch.add(job.id);
  try {
    let seen = 0;
    for (;;) {
      await sleep(5000); const P = job.presenter; if (!P || !['queued', 'running'].includes(P.state)) return;
      const r = (await db.presenterRun(job.id, P.run).catch(() => null)) || readJSON(J(job, 'lesson', `run-${P.run}.json`)); if (!r) continue;   // the file: a local run without a database
      if (r.updated_s !== seen) { seen = r.updated_s;
        if (r.state === 'running' || r.state === 'pulling') P.state = 'running';
        P.progress = { stage: r.stage, pct: r.pct, detail: r.detail, at: Date.now() }; P.spent_usd = db.enabled ? await db.presenterSpent(job.id).catch(() => P.spent_usd || 0) : (r.spent_usd ?? P.spent_usd ?? 0);
        if (r.stage && job.stages[r.stage]) { const st = job.stages[r.stage]; if (st.status === 'pending') stage(job, r.stage, 'running', r.detail || ''); st.pct = r.pct; st.detail = r.detail; emit(job, 'stage', { key: r.stage, ...st }); if (r.pct >= 100) stage(job, r.stage, 'done', r.detail || ''); }
        save(job); }
      if (r.state === 'done') return await finishPresenter(job, r);
      if (r.state === 'failed') { P.state = 'stopped'; P.error = r.error; Object.assign(P, pieceLists(r.summary)); stage(job, r.stage && job.stages[r.stage] ? r.stage : 'presenter', 'error', String(r.error || '').slice(0, 200));
        log(job, `presenter run ${P.run} stopped: ${r.error}`); db.event(job, 'presenter_stopped', { run: P.run, error: String(r.error).slice(0, 300), spent_usd: P.spent_usd }, job.owner, 'pipeline'); save(job); emit(job, 'status', { status: job.status }); return; }
      if (P.execution && !P.execution.startsWith('local:') && Date.now() / 1000 - r.updated_s > 900) {   // 15 min without a word: ask Cloud Run
        const ex = await runApi('GET', `https://run.googleapis.com/v2/${P.execution}`).catch(() => null);
        if (ex && (ex.completionTime || (ex.failedCount || 0) > 0)) await db.presenterRunSet(job.id, P.run, { state: 'failed', error: `the presenter machine ended without a result (${ex.failedCount ? 'failed' : 'finished'}); approve again to resume: paid takes are kept` });
      }
    }
  } catch (e) { log(job, `presenter watch: ${String(e.message).slice(0, 200)}`); const P = job.presenter;   // never leave a run looking busy
    if (P && ['queued', 'running'].includes(P.state)) { P.state = 'stopped'; P.error = `the run's result could not be filed: ${String(e.message).slice(0, 200)}; approve again (paid takes are kept)`; save(job); emit(job, 'status', { status: job.status }); } }
  finally { presWatch.delete(job.id); }
}
const TAKE_KEYS = ['take', 'ok', 'flag', 'failed', 'error', 'audio_corr', 'audio_lag', 'drift', 'conf', 'seen', 'face', 'face_peak', 'face_luma', 'take_s', 'zoom', 'image', 'mouth_open_share'];
const takeRow = (t) => { const o = {}; for (const k of TAKE_KEYS) if (t?.[k] != null) o[k] = t[k]; if (t?.edges) o.edge_px = t.edges.px, o.edge_streak = t.edges.streak; return o; };
const pieceLists = (s) => (s ? { needs_review: s.needs_review || [], missing: s.missing || [], flagged: s.flagged || [], seams: s.seams || null, retake: s.retake || null,
  pieces: (s.pieces || []).map((p) => ({ id: p.id, ...(p.part ? { part: p.part } : {}), presenter: p.presenter, listening: p.listening || undefined, start: p.start, len: p.len, passed: p.passed, chosen_take: p.chosen_take ?? null, flag: p.flag || null,
    takes: (p.takes || []).length, take_gates: (p.takes || []).map(takeRow) })) } : {});
async function finishPresenter(job, r) {
  const P = job.presenter, s = r.summary || {};
  if (store.enabled && job.storage) for (const f of ['lesson/out/lesson.mp4', 'lesson/out/narration.mp3']) await store.pullFile(job, f);
  const src = J(job, 'lesson/out/lesson.mp4'); if (!existsSync(src)) { P.state = 'stopped'; P.error = 'the run ended but its film is not in storage'; save(job); return; }
  const base = 'glass', film = J(job, 'out', `${base}.mp4`); mkdirSync(J(job, 'out'), { recursive: true }); copyFileSync(src, film);   // the local scratch may have been cleared
  const rr = job.renders[base] = { style: base, quality: 'smooth', status: 'done', phase: 'done', file: `out/${base}.mp4`, size: statSync(film).size, started: P.approved_at, ms: Date.now() - P.approved_at, extras: 'pending', engine: 'hyperframes@0.9.49' };
  Object.assign(P, { state: 'done', error: null, spent_usd: r.spent_usd, validate: s.validate ? { ok: s.validate.ok, leaks: (s.validate.leaks || []).length, leak_samples: s.validate.leak_samples_checked, leak_check: s.validate.leak_check, edges: s.validate.edges } : null,
    audio_offset: s.audio_offset || null, preview: !!s.preview, finished: Date.now(), ...pieceLists(s) });
  for (const k of ['presenter', 'stitch', 'graphics', 'render']) if (job.stages[k] && !['done', 'skipped'].includes(job.stages[k].status)) stage(job, k, 'done', k === 'render' ? 'film ready' : job.stages[k].detail || '');
  stage(job, 'validate', s.validate?.ok ? 'done' : 'error', s.validate?.ok ? 'no presenter leaks; cards land cleanly' : 'validate found problems: see presenter.validate');
  if (P.needs_review.length) log(job, `pieces with no take that passed every gate (the best take is in the film; watch them): ${P.needs_review.join(', ')}`);
  db.event(job, 'presenter_done', { run: P.run, spent_usd: r.spent_usd, needs_review: P.needs_review, validate: s.validate?.ok ?? null }, job.owner, 'pipeline');
  db.event(job, 'render_done', { style: base, quality: 'smooth', size: rr.size, engine: 'hyperframes' }, job.owner, 'pipeline');
  const delta = (r.spent_usd || 0) - (P.recorded_usd || 0); if (delta > 0) { recordUsage(job, 'presenter', { higgsfield_usd: Math.round(delta * 100) / 100, run: P.run }, delta); P.recorded_usd = r.spent_usd; }   // Higgsfield, in the person's spend
  save(job); await syncJob(job); emit(job, 'render', rr); emit(job, 'status', { status: job.status });
  Promise.all([run(job, 'bash', [path.join(ROOT, 'engine/review.sh'), film], { nice: true }).finally(() => { for (const [k, f] of [['poster', 'poster'], ['contact', 'contact']]) if (existsSync(J(job, 'out', `${base}.${f}.png`))) rr[k] = `out/${base}.${f}.png`; }),
    makeCover(job, rr, film, base)]).catch((e) => log(job, `review sheets: ${String(e.message).slice(0, 160)}`)).finally(async () => { rr.extras = 'done'; await syncJob(job); emit(job, 'render', rr); save(job); });
}
async function createDeck(job, { spec, draft, files = [], styles, quality, autoBuild = true }, ident, via) {
  job.mode = 'deck'; setStages(job);
  if (!spec && !(draft && String(draft.transcript || '').trim())) throw new Error('Send a walkthrough spec, or a transcript (and images) to draft one.');
  if (spec) {
    if (!Array.isArray(spec.scenes) || !spec.scenes.length) throw new Error('The spec needs at least one scene (see GET /api/v1/walkthrough/template).');
    writeFileSync(J(job, 'content/spec.json'), JSON.stringify(spec, null, 1)); job.needsDraft = false;
  } else {
    writeFileSync(J(job, 'content/draft-input.json'), JSON.stringify({ transcript: String(draft.transcript).slice(0, 200000), type: draft.type || 'walkthrough', theme: draft.theme || 'civic',
      title: draft.title || '', subtitle: draft.subtitle || '', voice: draft.voice || 'Matilda', footer: draft.footer || null, edit: draft.edit === 'plain' ? 'plain' : 'verbatim', classification: draft.classification || 'Unclassified', images: files.map((f, i) => ({ name: f.name, note: (draft.notes || [])[i] || '' })) }, null, 1));
    job.needsDraft = true;
  }
  job.classification = String(spec?.classification || draft?.classification || 'Unclassified').slice(0, 40);
  job.kit = spec?.kit && KITS[spec.kit] ? spec.kit : null; const TH = job.kit ? KITS[job.kit].themes : THEMES;
  const t = spec?.theme || draft?.theme || (job.kit ? KITS[job.kit].defaultTheme : 'civic');
  job.name = String(spec?.title || draft?.title || 'Walkthrough').replace(/[^\w .,'()&:-]/g, '').slice(0, 80);
  job.options = { autoBuild };
  const themes = (styles || [t]).filter((x) => TH.some((th) => th.name === x));
  job.autoRender = themes.length ? { styles: themes, quality: ['preview', 'smooth', 'full'].includes(quality) ? quality : 'full' } : null;
  job.storage = await store.locate(job.owner, job.id);
  stage(job, 'upload', 'done', `${spec ? `spec · ${spec.scenes.length} scenes` : `transcript · ${String(draft.transcript).split(/\s+/).length} words`}${files.length ? ` · ${files.length} image(s)` : ''}`);
  db.event(job, 'job_created', { mode: 'deck', draft: !spec, images: files.length, auto_render: job.autoRender }, ident.email, via);
  startAnalysis(job); return job;
}
async function saveAssetList(job, list = []) {   // [{name, url | base64 | data}] → src/assets
  const out = []; mkdirSync(J(job, 'src', 'assets'), { recursive: true });
  for (const a of list) {
    const name = safeName(a.name || `image${out.length + 1}.png`), dest = J(job, 'src', 'assets', name);
    if (a.url) await fetchTo(a.url, dest, /\.(mp4|webm|mov|m4v)$/i.test(name) ? 300 * 1024 * 1024 : 40 * 1024 * 1024);   // video segments may be large
    else if (a.base64 || a.data) writeFileSync(dest, Buffer.from(String(a.base64 || a.data).replace(/^data:[^,]+,/, ''), 'base64'));
    else throw new Error(`Image ${name} needs url or base64`);
    out.push({ name, path: dest });
  }
  return out;
}

// fetch a remote audio file for API/MCP callers (https only; no loopback, link-local or metadata addresses)
async function fetchTo(url, dest, max = 300 * 1024 * 1024) {
  const u = new URL(url); if (!/^https?:$/.test(u.protocol)) throw new Error('audio_url must be http(s)');
  if (/^(localhost|127\.|0\.|10\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1|metadata\.google)/i.test(u.hostname)) throw new Error('audio_url host not allowed');
  const r = await fetch(url, { redirect: 'follow' }); if (!r.ok) throw new Error(`audio_url returned ${r.status}`);
  const len = +r.headers.get('content-length') || 0; if (len > max) throw new Error('audio file too large (300 MB max)');
  const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > max) throw new Error('audio file too large'); await writeFile(dest, buf); return buf.length;
}
const extOf = (n, d = '.mp3') => (path.extname(n || '').toLowerCase().match(/^\.(mp3|wav|m4a|aac|flac|ogg|mp4|mov|webm)$/) || [d])[0];

// ---------- API surface shared by REST v1 and MCP ----------
// the address the caller used: the SHELL gateway passes the original host in X-Original-Host (e.g. mvai.example.org), so links in
// API answers point back through the gateway (API-key callers can fetch /jobs/ files there too)
// hosts the sign-in gateway may name in X-Original-Host (links then point back through it)
// (none unless set)
const GATEWAY_HOST = process.env.MV_GATEWAY_HOST_RE ? new RegExp(process.env.MV_GATEWAY_HOST_RE) : /(?!)/;
const publicBase = (req) => { if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL; const oh = String(req.headers['x-original-host'] || '').toLowerCase();
  return GATEWAY_HOST.test(oh) ? `https://${oh}` : `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers['x-forwarded-host'] || req.headers.host}`; };
// how a caller connects: shown when a key is made (POST /api/v1/keys) and at GET /api/v1/connect
// MV_APP_URL is the app's own address; unset, the address of the latest request. Agents use it once the SHELL gateway passes API-key requests on
// /mcp and /api/* through without the browser sign-in (MV_GATEWAY_KEYS=1); until then they call the Cloud Run URL with a Google ID token.
let lastBase = 'http://127.0.0.1:' + (process.env.PORT || 8080);
const appUrl = () => (process.env.MV_APP_URL || lastBase).replace(/\/$/, '');
const directUrl = () => (process.env.MV_DIRECT_URL || lastBase).replace(/\/$/, '');
const GATEWAY_KEYS = process.env.MV_GATEWAY_KEYS === '1';
// the CA bundle for an internal certificate authority (deploy/goa-ca-bundle.pem): offered only when the image has it
const CA_FILE = path.join(ROOT, 'deploy/goa-ca-bundle.pem'), HAS_CA = existsSync(CA_FILE);
function connectInfo(req, key = null) {
  const app = appUrl(), direct = directUrl(), ca = HAS_CA ? '--cacert goa-ca-bundle.pem ' : '';
  const k = key || 'mvk_…your key…', base = GATEWAY_KEYS ? app : direct;
  const auth = GATEWAY_KEYS ? '' : ' -H "Authorization: Bearer $(gcloud auth print-identity-token)"';
  const headers = GATEWAY_KEYS ? { 'X-API-Key': k } : { 'X-API-Key': k, Authorization: 'Bearer <Google ID token of the calling service account or user (Cloud Run front door)>' };
  return {
    app: app, base, direct_url: direct, gateway_keys: GATEWAY_KEYS, ca_bundle: HAS_CA ? `${app}/ca/goa-ca-bundle.pem` : null,
    rest: { base: `${base}/api/v1`, openapi: `${base}/api/v1/openapi.json`, index: `${base}/api/v1` },
    mcp: { url: `${base}/mcp`, transport: 'Streamable HTTP (stateless JSON-RPC over POST)', first_tool: 'list_video_types' },
    headers,
    notes: [
      'Send the key in X-API-Key on every REST and MCP request. Videos made with it belong to the key owner and go to their private bucket.',
      GATEWAY_KEYS ? `The app address ${app} accepts API-key requests on /mcp and /api/v1 directly; no browser sign-in or Google token is needed.`
        : `The app address ${app}/mcp is being opened to API-key callers. Until then, agents call the Cloud Run address above and also send a Google ID token for it in Authorization (gcloud auth print-identity-token, or the metadata server on Google Cloud). The key is never sent in Authorization.`,
      'Start with GET /api/v1 (the index) or the OpenAPI document; agents should start with the MCP tool list_video_types.',
      'Keys never create or revoke keys; manage them in the app under API keys.',
      ...(HAS_CA ? [`The address uses the GoA certificate authority. Where it is not trusted, download the bundle from ${app}/ca/goa-ca-bundle.pem (signed in, or from the repo deploy/goa-ca-bundle.pem) and use it: curl --cacert goa-ca-bundle.pem, NODE_EXTRA_CA_CERTS=goa-ca-bundle.pem for Node clients (Claude Code), REQUESTS_CA_BUNDLE / SSL_CERT_FILE for Python. Do not turn certificate checks off.`] : []),
    ],
    examples: {
      curl: `curl -s ${ca}${base}/api/v1/openapi.json${auth} -H "X-API-Key: ${k}"`,
      whoami: `curl -s ${ca}${base}/api/v1/me${auth} -H "X-API-Key: ${k}"`,
      claude_code: `${HAS_CA ? 'NODE_EXTRA_CA_CERTS=$PWD/goa-ca-bundle.pem ' : ''}claude mcp add --transport http motion-video ${base}/mcp --header "X-API-Key: ${k}"${GATEWAY_KEYS ? '' : ' --header "Authorization: Bearer $(gcloud auth print-identity-token)"'}`,
      mcp_json: { mcpServers: { 'motion-video': { type: 'http', url: `${base}/mcp`, headers: GATEWAY_KEYS ? { 'X-API-Key': k } : { 'X-API-Key': k, Authorization: 'Bearer ${GOOGLE_ID_TOKEN}' } } } },
      atlas: 'Settings → Your connections → Motion video → Add a key: paste the key (Atlas sends it as X-API-Key with its own Google sign-in).',
    },
  };
}
let VECTORS = null;
const api = {
  abs: (req, p) => (p ? publicBase(req) + p : null),
  readJSON: (rel) => readJSON(path.join(ROOT, rel)),
  themes: () => THEMES,
  checkWalkthrough(spec) {   // writing checks without a build: Simplified Technical English + plain spoken narration (pipeline/narration_check.py)
    if (!spec || !(Array.isArray(spec.scenes) || (spec.kit === PRES_KIT && Array.isArray(spec.parts)))) return Promise.reject(new Error('Send {spec} with a scenes array (an academy-presenter lesson may send parts instead).'));
    return new Promise((resolve, reject) => {
      const p = spawn(PY, [path.join(ROOT, 'pipeline/narration_check.py'), '--json'], { cwd: ROOT }); let out = '', err = '';
      p.stdout.on('data', (b) => (out += b)); p.stderr.on('data', (b) => (err += b));
      p.on('close', (code) => { try { if (code) throw new Error(err.slice(-400)); const r = JSON.parse(out);
        const sf = specFindings(spec), filling = sf.some((f) => f.kind === 'placeholder');
        if (filling) { const data = (r.findings || []).filter((f) => f.group === 'data');   // classification notices apply even to an unfilled template
          r.findings = [...data, ...sf.filter((f) => f.kind === 'placeholder')]; r.counts = { error: 0, warn: 0, info: 0 }; for (const f of r.findings) r.counts[f.level]++;
          r.note = 'Replace every FILL: value first. The schema and writing checks run once no placeholders are left.'; }
        else for (const f of sf) { (r.findings ||= []).push(f); r.counts[f.level] = (r.counts[f.level] || 0) + 1; }
        // counts stays the total (older callers); by_group splits writing from spec findings so a placeholder is never called a writing error
        r.by_group = countByGroup(r.findings); r.summary = checkSummary(r.by_group, filling);
        const lv = (l) => (r.findings || []).filter((f) => f.level === l);   // the same findings split by level, for callers that read errors / warnings
        resolve({ ...r, ok: r.counts.error === 0, errors: lv('error'), warnings: lv('warn'), estimate: spec.kit === PRES_KIT ? estimatePresenter(spec) : estimateDeck(spec),
        rules: 'ASD-STE100 Simplified Technical English (sentences <= 25 words, instructions <= 20, active voice, approved simple words, no dashes or semicolon splices) and plain spoken narration (no fragments, softeners, hype or rhetorical questions; numbers as words; "select" not "click"; acronyms spelled out once). error = fix before voicing; warn = should fix; info = check.' }); } catch (e) { reject(e); } });
      p.stdin.end(JSON.stringify(spec.kit === PRES_KIT ? { ...spec, parts: undefined, scenes: presenterSaid(spec) } : spec));   // presenter: the writing checks read what is said   // presenter: the writing checks read the paragraphs
    });
  },
  videoTypes(req) {
    return Object.values(loadVideoTypes()).map((t) => ({ slug: t.slug, title: t.title, description: t.description, use_for: t.use_for, kit: t.kit, themes: (KITS[t.kit] || {}).themes || THEMES,
      length: t.length, template_url: `${publicBase(req)}/api/v1/video-types/${t.slug}/template`, example_video: t.example_video || (t.example_job ? `${publicBase(req)}/api/v1/video-types/${t.slug}/example.mp4` : null), poster_url: t.example_job ? `${publicBase(req)}/api/v1/video-types/${t.slug}/example.jpg` : null,
      example_page: t.example_job ? `${publicBase(req)}/#${t.example_job}` : null, poster: t.poster || null }));
  },
  // the screens of a type: every scene type its kit defines (or the template's), each with a one-line purpose and its required fields
  videoTypeScreens(t) {
    const sch = t.kit ? readJSON(path.join(ROOT, `app/schemas/kits/${t.kit}.schema.json`)) : readJSON(path.join(ROOT, 'app/schemas/walkthrough.schema.json'));
    const defs = (sch && sch.$defs) || {}, P = readJSON(path.join(ROOT, 'app/video-types/screen-purposes.json')) || {}, grouped = (P.kits || []).includes(t.kit);
    const names = grouped ? Object.keys(defs).filter((k) => defs[k]?.properties?.type) : (t.scene_types || []);
    const parts = guideText(t.guide).split(/^(?=#{2,3} )/m), head = (x) => (x.match(/^#{2,3} `?([a-z][\w-]*)`?/) || [])[1];
    const section = (n) => parts.find((x) => head(x) === n) || '';
    const what = (n) => { const d = defs[n]?.description || section(n).split('\n').slice(1).join(' ').replace(/\s+/g, ' ').trim(); let f = (d.split(/(?<=\.)\s/)[0] || '').trim(); if (f.length > 200) f = f.slice(0, 200).replace(/[\s,;:]+\S*$/, '') + '…'; return f && !/[.…]$/.test(f) ? f + '.' : f; };
    return { names, defs, section, what, grouped, P };
  },
  // get_video_type for an MCP caller: small enough for any client's tool-result limit; the details come per screen from videoTypeScreensGuide
  videoTypeBrief(slug, req) {
    const t = loadVideoTypes()[slug]; if (!t) throw new Error(`Unknown video type "${slug}". See list_video_types.`);
    const full = this.videoType(slug, req), { names, defs, what, grouped, P } = this.videoTypeScreens(t);
    const line = (n) => { const r = (defs[n]?.required || []).filter((k) => k !== 'type'); return what(n) + (r.length ? ` Needs: ${r.join(', ')}.` : ''); };
    const screens = Object.fromEntries(names.map((n) => [n, line(n)]));
    const by_purpose = grouped ? P.groups.map((g) => ({ purpose: g.purpose, use_when: g.use_when, screens: g.screens.filter((n) => names.includes(n)) })).filter((g) => g.screens.length) : null;
    const small = (v, max) => (v && JSON.stringify(v).length <= max ? v : undefined);
    const base = `${publicBase(req)}/api/v1/video-types/${slug}`;
    return { slug, title: t.title, description: t.description, use_for: t.use_for, kit: t.kit, theme: t.theme, themes: full.themes, length: t.length, order: t.order,
      screen_count: names.length,
      read_this_first: `This type has ${names.length} screens, all listed in "screens"${by_purpose ? ' and grouped by what they are for in "screens_by_purpose"' : ''}. ${grouped ? P.variety : 'Pick the screen that fits each idea.'} ` +
        'Then call get_screens with the screens you plan to use (up to 10 a call) for their full field guide, schema and a working example scene of each.',
      spec_layout: specLayout(t, full), common_scene_fields: commonFields(t),
      screens_by_purpose: by_purpose || undefined, screens, instructions: full.instructions,
      template: small(full.template, 30000), example: small(full.example, 25000),
      more: { get_screens: 'get_screens {slug, screens: [...]}: field guide, schema and example scenes per screen',
        template: small(full.template, 30000) ? undefined : `get_video_type {slug, part: "template"} (${Math.round(JSON.stringify(full.template || '').length / 1000)} KB: every screen once with FILL values)`,
        example: small(full.example, 25000) ? undefined : `get_video_type {slug, part: "example"} (${Math.round(JSON.stringify(full.example || '').length / 1000)} KB: a complete working spec)`,
        guide: `get_video_type {slug, part: "guide"} (${Math.round(String(full.guide || '').length / 1000)} KB: the whole field guide; get_screens is the same guide one screen at a time)`,
        schema: `get_video_type {slug, part: "schema"} (the JSON Schema; check_walkthrough applies it for you)`, full_http: base },
      example_video: t.example_video || (t.example_job ? `${base}/example.mp4` : null), poster_url: t.example_job ? `${base}/example.jpg` : null,
      example_assets: full.example_assets, create: full.create };
  },
  videoTypePart(slug, part, req) {
    const full = this.videoType(slug, req); if (!['template', 'example', 'guide', 'schema', 'instructions'].includes(part)) throw new Error('part is one of template, example, guide, schema, instructions');
    return { slug, part, [part]: full[part] };
  },
  videoTypeScreensGuide(slug, screens = [], req, o = {}) {
    const t = loadVideoTypes()[slug]; if (!t) throw new Error(`Unknown video type "${slug}". See list_video_types.`);
    const { names, defs, section } = this.videoTypeScreens(t), tp = (t.template && readJSON(path.join(ROOT, t.template))) || {};
    // example scenes: the type's example first, then the other example specs of the same kit (the Agency sizzle has punch, for one)
    const exDir = t.example ? path.dirname(path.join(ROOT, t.example)) : null, exFiles = [t.example && path.join(ROOT, t.example), ...(exDir && existsSync(exDir) ? readdirSync(exDir).filter((f) => f.endsWith('.json')).map((f) => path.join(exDir, f)) : [])].filter(Boolean);
    const exScenes = [...new Set(exFiles)].flatMap((f) => ((readJSON(f) || {}).scenes || [])).flatMap((x) => [x, ...(Array.isArray(x?.blocks) ? x.blocks : [])]);   // academy-presenter: a panel's blocks are examples too
    const want = [...new Set((screens || []).map(String))].slice(0, 10), unknown = want.filter((n) => !names.includes(n));
    return { slug, screens: want.filter((n) => names.includes(n)).map((n) => { const e = exScenes.filter((x) => x.type === n).slice(0, 2);
        return { screen: n, guide: section(n).trim() || null, example: e, template: e.length ? undefined : (tp.scenes || []).find((x) => x.type === n) || null,
          required: (defs[n]?.required || []).filter((k) => k !== 'type'), schema: o.schema ? defs[n] || null : undefined }; }),
      unknown: unknown.length ? unknown : undefined, all_screens: unknown.length ? names : undefined,
      note: [(screens || []).length > 10 ? 'Only the first 10 screens are returned; ask again for the rest.' : '', o.schema ? '' : 'Add schema: true for each screen\'s JSON Schema; check_walkthrough applies it for you.'].filter(Boolean).join(' '),
      rules: `The rules for every scene of this type (zones, motion, cues, narration) are in get_video_type's instructions${t.guide ? ' and the first part of the guide (part "guide")' : ''}.` };
  },
  videoType(slug, req, o = {}) {
    const t = loadVideoTypes()[slug]; if (!t) throw new Error(`Unknown video type "${slug}". See list_video_types.`);
    const rd = (rel) => (rel ? readJSON(path.join(ROOT, rel)) : null), txt = (rel) => (rel && existsSync(path.join(ROOT, rel)) ? readFileSync(path.join(ROOT, rel), 'utf8') : null);
    const base = `${publicBase(req)}/api/v1/video-types/${slug}`;
    return { ...t, example_assets_dir: undefined, instructions: txt(t.instructions), guide: o.guide === false ? `${base}?guide=1` : guideText(t.guide), template: rd(t.template), example: rd(t.example),
      example_assets: (t.example_assets || []).map((f) => ({ name: f, url: `${base}/assets/${f}` })), template_url: `${base}/template`,
      schema: o.schema === false ? `${base}?schema=1` : t.kit ? rd(`app/schemas/kits/${t.kit}.schema.json`) : rd('app/schemas/walkthrough.schema.json'),
      themes: (KITS[t.kit] || {}).themes || THEMES, create: `POST ${publicBase(req)}/api/v1/walkthroughs {spec, images[], themes?, quality?, library?: {collection, title}} (MCP: create_walkthrough)` };
  },
  async library(collection, req, id = null, { all = false } = {}) {   // your own library; an admin may ask for everyone's (all)
    const owner = id && !(all && id.admin) ? id.email : null;
    let states = await db.libraryJobs(collection || null, 500, owner).catch(() => null);
    if (!states) states = [...jobs.values()].filter((j) => j.library && (!collection || j.library.collection === collection) && (!owner || j.owner === owner));
    const base = publicBase(req);
    return states.map((j) => { const rs = Object.values(j.renders || {}), done = rs.find((r) => r.status === 'done');
      return { job_id: j.id, title: j.library.title || j.name, collection: j.library.collection, description: j.library.description, tags: j.library.tags || [], published: j.library.published,
        by: j.library.by, kit: j.kit || null, classification: j.classification || 'Unclassified', duration: j.meta?.duration || null, status: done ? 'done' : rs.some((r) => ['queued', 'rendering', 'packaging'].includes(r.status)) ? 'rendering' : j.status,
        video: done?.file ? `${base}/jobs/${j.id}/${done.file}` : null, download: done?.file ? `${base}/jobs/${j.id}/${done.file}?download` : null,
        poster: done?.file ? `${base}/jobs/${j.id}/${done.file.replace(/\.mp4$/, '.cover.jpg')}` : null, captions: done?.vtt ? `${base}/jobs/${j.id}/${done.vtt}` : null, page: `${base}/#${j.id}` }; });
  },
  async jobSpec(jobId, id) {
    const job = await getJob(jobId); if (!job || !canAccess(id, job)) throw new Error('No such job');
    return { job_id: job.id, status: job.status, spec: readJSON(J(job, 'content/spec.json')), draft_report: readJSON(J(job, 'content/draft-report.json')), writing: readJSON(J(job, 'content/style-report.json')), warnings: readJSON(J(job, 'content/timeline.json'))?.warnings || [] };
  },
  examples(req) {
    const dir = path.join(ROOT, 'examples/walkthroughs'); if (!existsSync(dir)) return [];
    const ORDER = ['walkthrough', 'explainer', 'briefing', 'story'];
    return readdirSync(dir).filter((d) => existsSync(path.join(dir, d, 'spec.json'))).sort((a, b) => ORDER.indexOf(a.split('-')[0]) - ORDER.indexOf(b.split('-')[0])).map((d) => {
      const sp = readJSON(path.join(dir, d, 'spec.json')); const words = sp.scenes.reduce((a, x) => a + (x.narration || '').split(/\s+/).filter(Boolean).length, 0);
      const g = (f) => (existsSync(path.join(ROOT, 'gallery/walkthroughs', f)) ? `/gallery/walkthroughs/${f}` : null);
      return { name: d, type: sp.type, theme: sp.theme, title: sp.title, subtitle: sp.subtitle, scenes: sp.scenes.length, words, est_minutes: Math.round(words / 150 * 10) / 10,
        spec_url: `${publicBase(req)}/api/v1/walkthrough/examples/${d}`, assets_base: `${publicBase(req)}/api/v1/walkthrough/examples/${d}/assets/`,
        video: g(`${d}.mp4`), poster: g(`${d}.jpg`), ...(readJSON(path.join(ROOT, 'gallery/walkthroughs', `${d}.json`)) || {}), readme: existsSync(path.join(dir, d, 'README.md')) ? readFileSync(path.join(dir, d, 'README.md'), 'utf8') : '' };
    });
  },
  vectors(q, limit = 40) {
    VECTORS ||= readJSON(path.join(ROOT, 'app/public/vectors.json'));
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const score = (n, t) => words.reduce((a, w) => a + (n === w ? 4 : n.split(/[-:]/).includes(w) ? 3 : t.split(/\s+/).includes(w) ? 1 : n.includes(w) ? 1 : 0), 0);
    const spots = VECTORS.spots.map((x) => ({ name: x.name, kind: 'spot', tags: x.tags, score: words.length ? score(x.name.slice(5), x.tags) + 1 : 1 }));
    const icons = VECTORS.icons.map((x) => ({ name: x.name, kind: 'icon', tags: x.tags, score: words.length ? score(x.name, x.tags) : 0 }));
    const hits = [...spots, ...icons].filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, limit);
    return { query: q, licence: VECTORS.licence, total: { icons: VECTORS.icons.length, spots: VECTORS.spots.length },
      usage: 'Asset: {"vector": "spot:security"} or {"vector": "icon:shield-check"}. Inline: "icon": "shield-check" on bullets, steps, stats, diagram nodes, title/chapter/cta.',
      results: hits.map(({ score, ...x }) => ({ ...x, preview: x.kind === 'icon' ? `/api/v1/vectors/icon/${x.name}.svg` : `/spots/${x.name.slice(5)}.svg` })) };
  },
  async createWalkthrough(b, id, via, req) {
    await checkSpend(id);
    const job = newJob(id.email, id); setLibrary(job, b.library, id); setBatch(job, b.batch);
    try {
      const files = await saveAssetList(job, b.images || b.assets_files || []);
      if (b.spec?.kit === PRES_KIT) {   // an Academy presenter lesson: its own track (no themes, no auto render; the owner approves the paid phase)
        await createPresenter(job, { spec: b.spec, files }, id, via);
        return { job_id: job.id, status: job.status, phase: 'building', mode: 'academy-presenter', library: job.library ? { collection: job.library.collection, title: job.library.title || job.name, posted: true } : null,
          next: 'poll status_url every 20-30 s until phase is "awaiting_approval"; listen to presenter.narration_url; then approve_presenter {job_id, narration_approved: true, budget_usd} starts the lip-sync (paid)',
          status_url: `${publicBase(req)}/api/v1/jobs/${job.id}`, spec_url: `${publicBase(req)}/api/v1/jobs/${job.id}/spec`, app_url: `${publicBase(req)}/#${job.id}` };
      }
      await createDeck(job, { spec: b.spec || null, draft: b.spec ? null : { transcript: b.transcript, type: b.type, theme: b.theme, title: b.title, subtitle: b.subtitle, voice: b.voice, footer: b.footer, edit: b.edit, classification: b.classification, notes: (b.images || []).map((x) => x.note || '') },
        files, styles: b.auto_render === false ? [] : b.themes || (b.theme ? [b.theme] : null), quality: b.quality, autoBuild: b.auto_build !== false }, id, via);
      return { job_id: job.id, status: job.status, phase: !b.spec ? 'drafting' : 'building', mode: 'walkthrough', library: job.library ? { collection: job.library.collection, title: job.library.title || job.name, posted: true, note: 'listed now; the video link fills in when the first render is done' } : null, drafting: !b.spec, auto_build: b.auto_build !== false, [b.spec || b.auto_build !== false ? 'auto_render' : 'renders_after_build']: job.autoRender,
        next: !b.spec && b.auto_build === false ? 'poll status_url until phase is "drafted", review GET spec_url, then POST spec_url {spec} to build and render' : 'poll status_url every 20-30 s until phase is "done"',
        status_url: `${publicBase(req)}/api/v1/jobs/${job.id}`, spec_url: `${publicBase(req)}/api/v1/jobs/${job.id}/spec`, app_url: `${publicBase(req)}/#${job.id}` };
    } catch (e) { rmSync(job.dir, { recursive: true, force: true }); jobs.delete(job.id); throw e; }
  },
  async updatePresenter(job, b, id, via) {   // a new spec for a presenter lesson: prepared again; unchanged paragraphs are not voiced again
    if (job.status === 'analysing') throw new Error('The job is still being prepared.');
    if (['queued', 'running'].includes(job.presenter?.state)) throw new Error('The presenter run is going; wait for it to finish or stop.');
    if (!b.spec) throw new Error('Send {spec}.');
    const errs = presenterSpecErrors(b.spec); if (errs.length) throw Object.assign(new Error('The presenter spec is not valid: ' + errs.join('; ')), { status: 400 });
    writeFileSync(J(job, 'content/spec.json'), JSON.stringify(b.spec, null, 1));
    if (b.images) { const saved = await saveAssetList(job, b.images); if (store.enabled && job.storage && saved.length) await store.push(job, saved.map((f) => rel(job, f.path))).catch(() => {}); }
    for (const r of Object.values(job.renders || {})) if (r.status === 'done') { r.status = 'stale'; r.note = 'made from the previous spec; approve a new run (render only, if the narration did not change) for the new one'; }
    job.classification = String(b.spec.classification || 'Unclassified').slice(0, 40); job.name = String(b.spec.title || job.name).replace(/[^\w .,'()&:·-]/g, '').slice(0, 80);
    job.presenter = { ...(job.presenter || {}), state: 'preparing', error: null };
    await presenterChildren(job, b.spec, existsSync(J(job, 'src/assets')) ? readdirSync(J(job, 'src/assets')).map((f) => ({ name: f, path: J(job, 'src/assets', f) })) : [], id, via);
    job.status = 'analysing'; save(job); emit(job, 'status', { status: 'analysing' }); db.event(job, 'spec_updated', { scenes: b.spec.scenes?.length, paragraphs: b.spec.paragraphs?.length }, id.email, via);
    startAnalysis(job); return { job_id: job.id, status: 'analysing', mode: 'academy-presenter', next: 'poll until phase is "awaiting_approval"; clips made for narration that did not change are kept' };
  },
  async approvePresenter(jobId, b, id, via) {   // the owner listened to the narration and sets the most this job may spend on Higgsfield
    const job = await getJob(jobId); if (!job || !canAccess(id, job)) throw new Error('No such job');
    const bad = (m) => Object.assign(new Error(m), { status: 400 });
    if (job.mode !== 'presenter') throw bad('Only academy-presenter jobs are approved this way.');
    if (job.status !== 'ready') throw bad(`The job is ${job.status}; approve it once phase is "awaiting_approval".`);
    if (job.owner !== id.email && !id.admin) throw Object.assign(new Error('Only the owner of the lesson can approve its spending.'), { status: 403 });
    const P = job.presenter || {};
    if (['queued', 'running'].includes(P.state)) throw bad('A presenter run is already going.');
    if (P.check && !P.check.ok) throw bad('The graphics check failed: fix the spec first (presenter.check.errors).');
    if (b.narration_approved !== true) throw bad('Listen to the narration (presenter.narration_url) first, then send narration_approved: true. Lip-sync is made from that exact audio.');
    const phase = ['render', 'retone', 'retake'].includes(b.phase) ? b.phase : 'produce', budget = Number(b.budget_usd), spent = await db.presenterSpent(job.id).catch(() => P.spent_usd || 0);
    let retake = null;
    if (phase === 'retake') {   // new takes for named pieces of a lesson already made: every other piece keeps its take and its payment
      const r = b.retake || {}, list = P.plan?.piece_list || [], ids = Array.isArray(r.pieces) ? r.pieces.map(String) : [];
      if (!ids.length || ids.length > 20) throw bad('retake.pieces: the pieces to make again, e.g. ["w02"] (a lesson with parts: "part1:w02"); see presenter.plan.piece_list');
      if (!P.runs) throw bad('retake: the lesson has no paid run yet; approve it with phase "produce" first.');
      const n = Number(r.max_new_takes ?? 4); if (!(Number.isInteger(n) && n >= 0 && n <= 8)) throw bad('retake.max_new_takes: 0 to 8 (default 4; 0 judges the takes already made again under the lesson\'s current settings, e.g. a new auto_fix_edge_px, and generates nothing)');
      if (r.reason != null && !['pose', 'gates'].includes(r.reason)) throw bad('retake.reason: "pose" (default: keep looking while a seam fails) or "gates" (stop at the first take that passes)');
      if (r.pose_continuity != null && !['starter', 'previous'].includes(r.pose_continuity)) throw bad('retake.pose_continuity: "starter" or "previous"');
      const key = (p) => (p.part ? `part${p.part}:${p.id}` : p.id), known = new Map(list.map((p) => [key(p), p])), single = !list.some((p) => p.part);
      const miss = ids.filter((x) => !known.has(x) && !(single && known.has(x.replace(/^[^:]*:/, ''))));
      if (list.length && miss.length) throw bad(`retake.pieces: no such piece ${miss.join(', ')} (pieces: ${[...known.keys()].join(', ')})`);
      const worst = n === 0 ? 0 : ids.reduce((a, x) => a + (known.get(x)?.est_usd || known.get(x.replace(/^[^:]*:/, ''))?.est_usd || 2) * n, 0);
      if (!(budget > 0 || (n === 0 && budget >= 0))) throw bad(`budget_usd: the most this lesson may spend in total, including the $${spent.toFixed(2)} already spent (a retake of these pieces costs up to $${worst.toFixed(2)})`);
      if (budget > PRES_MAX_USD) throw bad(`budget_usd: at most $${PRES_MAX_USD} for one lesson (MV_PRESENTER_MAX_USD).`);
      if (protLevel(job.classification) > 0 && b.external_processing_ok !== true) throw bad(`Data classification "${job.classification}": a retake sends the audio and a presenter picture to Higgsfield (outside Canada); Academy content is Unclassified.`);
      retake = { pieces: ids, max_new_takes: n, reason: r.reason || 'pose', ...(r.pose_continuity ? { pose_continuity: r.pose_continuity } : {}), worst_usd: Math.round(worst * 100) / 100 };
    }
    if (phase === 'produce') {
      if (!(budget > 0)) throw bad('budget_usd: the most this lesson may spend on Higgsfield in total (see presenter.plan.estimate_usd and estimate_with_rerolls_usd).');
      if (budget > PRES_MAX_USD) throw bad(`budget_usd: at most $${PRES_MAX_USD} for one lesson (MV_PRESENTER_MAX_USD).`);
      if (budget < spent + (P.plan?.estimate_usd || 0) * (spent ? 0 : 1)) throw bad(`budget_usd $${budget} is below the first-take estimate $${P.plan?.estimate_usd} (already spent $${spent.toFixed(2)}).`);
      if (protLevel(job.classification) > 0 && b.external_processing_ok !== true)   // Higgsfield gets the narration audio and the presenter image (outside Canada)
        throw bad(`Data classification "${job.classification}": Academy content is Unclassified, and Higgsfield (lip-sync, outside Canada) is approved for Unclassified Academy content under the AI Usage Policy (the owner, 2026-11-16). Set "classification": "Unclassified" if the lesson is Academy content.`);
    }
    job.presenter = { ...P, state: 'queued', phase, retake_request: retake, budget_usd: ['produce', 'retake'].includes(phase) ? budget : P.budget_usd || 0, approved_by: id.email, approved_at: Date.now(), runs: (P.runs || 0) + 1, run: `r${(P.runs || 0) + 1}`, error: null, progress: null };
    for (const k of ['presenter', 'stitch', 'graphics', 'render', 'validate']) if (job.stages[k]) job.stages[k] = { label: job.stages[k].label, status: 'pending' };   // a new run starts these afresh
    if (phase === 'render') stage(job, 'presenter', 'skipped', 'render only: the clips already made are used');
    if (phase === 'retone') stage(job, 'presenter', 'running', 're-toning the takes already made (no generation)');
    if (phase === 'retake') stage(job, 'presenter', 'running', `new takes for ${retake.pieces.join(', ')} only (up to ${retake.max_new_takes} each)`);
    stage(job, 'approval', 'done', `${phase === 'produce' ? `approved by ${id.email}: budget $${budget}` : phase === 'retake' ? `retake of ${retake.pieces.join(', ')} approved by ${id.email}: budget $${budget}` : phase === 'retone' ? 're-tone and render (no generation)' : 'render only (no generation)'}`);
    db.event(job, 'presenter_approved', { run: job.presenter.run, phase, retake, budget_usd: job.presenter.budget_usd, estimate_usd: P.plan?.estimate_usd, spent_before_usd: spent, narration_sha: P.narration_sha }, id.email, via);
    save(job); await startPresenterRun(job);
    return { job_id: job.id, presenter: { state: job.presenter.state, run: job.presenter.run, budget_usd: job.presenter.budget_usd, spent_before_usd: spent },
      next: 'poll get_video every 45 s; presenter.progress shows the stage. A piece whose takes all fail a gate is listed in needs_review.' };
  },
  async updateSpec(jobId, b, id, via) {
    await checkSpend(id);
    const job = await getJob(jobId); if (!job || !canAccess(id, job)) throw new Error('No such job');
    if (job.mode === 'presenter') return this.updatePresenter(job, b, id, via);
    if (job.mode !== 'deck') throw new Error('Only walkthrough jobs have a spec.');
    if (job.status === 'analysing') throw new Error('The job is still being built.');
    if (Object.values(job.renders || {}).some((r) => ['queued', 'rendering', 'packaging'].includes(r.status))) throw new Error('A render is running; wait for it to finish.');
    if (b.spec) writeFileSync(J(job, 'content/spec.json'), JSON.stringify(b.spec, null, 1));
    if (b.images) {   // same name, new bytes: the upload is replaced; deck_build keys its extraction cache on the file's content, so the rebuild uses it
      const saved = await saveAssetList(job, b.images); log(job, `attached ${saved.map((f) => f.name).join(', ')}`.slice(0, 300));
      if (store.enabled && job.storage && saved.length) await store.push(job, saved.map((f) => rel(job, f.path))).catch((e) => log(job, `upload to storage: ${String(e.message).slice(0, 160)}`)); }
    for (const r of Object.values(job.renders || {})) if (r.status === 'done') { r.status = 'stale'; r.note = 'made from the previous spec; render again for the new one'; }   // never hand out a video of an old spec as current
    if (!b.themes && !job.autoRender?.styles?.length) { const st = Object.values(job.renders || {}).filter((r) => r.status === 'stale'); if (st.length) job.autoRender = { styles: st.map((r) => r.style), quality: st[0].quality || 'full' }; }
    if (b.spec) job.kit = b.spec.kit && KITS[b.spec.kit] ? b.spec.kit : null;
    if (b.spec) job.classification = String(b.spec.classification || 'Unclassified').slice(0, 40);
    if (b.themes) job.autoRender = { styles: b.themes.filter((x) => deckThemes(job).some((t) => t.name === x)), quality: b.quality || 'full' };
    job.needsDraft = false; job.status = 'analysing'; setStages(job); job.stages.upload = { label: 'Spec & images', status: 'done', detail: 'spec updated' }; job.stages.draft = { label: job.stages.draft.label, status: 'skipped', detail: 'spec supplied' };
    save(job); emit(job, 'status', { status: 'analysing' }); db.event(job, 'spec_updated', { scenes: b.spec?.scenes?.length }, id.email, via);
    startAnalysis(job); return { job_id: job.id, status: 'analysing' };
  },
  styles: listStyles,
  async voices() {
    // Ent Tools' ElevenLabs account first; if it cannot list voices, the fallback account (ELEVENLABS_API_KEY, pipeline/eleven.py)
    let d = {};
    try { if (!ENT.url || !ENT.key) throw new Error('no Ent Tools'); const r = await fetch(`${ENT.url}/v1/proxy/elevenlabs/v1/voices`, { headers: { 'X-API-Key': ENT.key } }); if (!r.ok) throw new Error(`Ent Tools ${r.status}`); d = await r.json(); }
    catch (e) { console.error('voices', e.message);
      if (process.env.ELEVENLABS_API_KEY) try { const r = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY.trim() } }); if (r.ok) d = await r.json(); } catch (e2) { console.error('voices (fallback)', e2.message); } }
    // (either way ElevenLabs unreachable: the Google voices still work)
    const off = OFFICIAL_VOICES.map((o) => ({ id: o.voice_id, name: o.name, category: 'official', official: true, provider: o.provider, model: o.model, settings: o.settings || 'standard',
      presenter: o.presenter || null, use_for: o.use_for || [], default_for: o.defaults_for || [], labels: { description: o.about } }));
    const el = [...off, ...(d.voices || []).filter((v) => !OFFICIAL_VOICES.some((o) => o.voice_id === v.voice_id)).map((v) => ({ id: v.voice_id, name: v.name, category: v.category, labels: v.labels || {}, preview: v.preview_url, provider: 'elevenlabs' }))];
    const g = googleVoices().map((v) => ({ id: v.name, name: `${v.name} - Google`, category: 'google', labels: { gender: v.gender, description: v.style }, providers: v.providers, provider: 'google-ca' }));
    return { model: TTS_MODEL, providers: VOICE_PROVIDER_NOTES, voices: [...el, ...g] };
  },
  async feedback(b, id, req) {   // a tester's report: stored, logged as an event (alerts can watch it), and acknowledged with its number
    const message = String(b.message || '').trim().slice(0, 5000); if (message.length < 3) throw Object.assign(new Error('Write a few words of feedback.'), { status: 400 });
    const kind = ['bug', 'idea', 'question', 'praise', 'comment'].includes(b.kind) ? b.kind : 'comment';
    const jobId = /^[a-f0-9]{12}$/.test(String(b.job_id || '')) ? b.job_id : null;
    const row = await db.addFeedback({ owner: id.email, via: id.key ? `apikey:${id.key}` : id.via, kind, message, job_id: jobId, page: String(b.page || '').slice(0, 300) || null,
      build: BUILD, agent: String(req.headers['user-agent'] || '').slice(0, 160) });
    db.event(jobId ? { id: jobId, owner: id.email } : null, 'feedback', { kind, id: row?.id || null, chars: message.length }, id.email, id.via);
    return { id: row?.id || null, received: true, note: 'Thank you. The MVAI team reads every report.' };
  },
  async batch(name, id, req) {   // one summary for a batch: each video's state, length, warnings and estimated cost, plus totals
    const base = publicBase(req), all = !!id.admin;
    let rows = await db.batchJobs(id.email, name, { all }).catch(() => null);
    if (!rows) rows = [...jobs.values()].filter((j) => j.batch?.name === name && (all || j.owner === id.email));
    if (!rows.length) throw Object.assign(new Error(`No batch "${name}". Name a batch with create_walkthrough {batch: "${name}"}.`), { status: 404 });
    const spend = await db.jobSpend(rows.map((j) => j.id)).catch(() => ({}));
    const items = rows.map((j) => {
      const rs = Object.values(j.renders || {}), done = rs.find((r) => r.status === 'done'), busy = rs.some((r) => ['queued', 'rendering', 'packaging'].includes(r.status));
      const failed = j.status === 'error' || (rs.length && rs.every((r) => r.status === 'error'));
      const T = readJSON(path.join(j.dir || path.join(JOBS, j.id), 'content/timeline.json')), warns = T?.warnings || [];   // DB rows carry no dir
      return { job_id: j.id, title: j.library?.title || j.name, phase: failed ? 'error' : done && !busy ? 'done' : busy ? 'rendering' : j.status === 'ready' ? 'ready' : 'building',
        error: failed ? (j.error || rs.find((r) => r.error)?.error || null) : null, duration_s: j.meta?.duration || null, warnings: warns.length, first_warnings: warns.slice(0, 3),
        cost_usd: Math.round((spend[j.id] || 0) * 1000) / 1000, video: done?.file ? `${base}/jobs/${j.id}/${done.file}` : null, page: `${base}/#${j.id}`, created: j.created };
    });
    const n = (ph) => items.filter((x) => x.phase === ph).length;
    return { batch: name, videos: items.length, done: n('done'), rendering: n('rendering'), building: n('building'), ready_not_rendered: n('ready'), failed: n('error'),
      total_duration_s: Math.round(items.reduce((a, x) => a + (x.duration_s || 0), 0)), total_cost_usd: Math.round(items.reduce((a, x) => a + x.cost_usd, 0) * 100) / 100,
      warnings: items.reduce((a, x) => a + x.warnings, 0), finished: items.every((x) => ['done', 'error'].includes(x.phase)), poll_after_s: 30, items };
  },
  async batches(id) { return (await db.batches(id.email, { all: !!id.admin }).catch(() => [])).map((b) => ({ name: b.name, videos: b.videos, first: b.first, last: b.last })); },
  async createBatch(b, id, via, req) {   // several videos in one call (each counts as a normal create; images per item, within the request size limit)
    const name = String(b.name || b.batch || '').trim(); if (!name) throw Object.assign(new Error('Give the batch a name.'), { status: 400 });
    const items = Array.isArray(b.items) ? b.items.slice(0, 60) : []; if (!items.length) throw Object.assign(new Error('items: [{spec, images?, library?}] (at most 60).'), { status: 400 });
    const out = [];
    for (const [i, it] of items.entries()) {
      try { const r = await api.createWalkthrough({ ...it, batch: name }, id, via, req); out.push({ index: i, job_id: r.job_id, title: it.library?.title || it.spec?.title || null }); }
      catch (e) { out.push({ index: i, error: e.message }); if (e.status === 429) break; }
    }
    return { batch: name, created: out.filter((x) => x.job_id).length, failed: out.filter((x) => x.error).length, items: out, follow: `get_batch {name: "${name}"} / GET ${publicBase(req)}/api/v1/batches/${encodeURIComponent(name)}` };
  },
  async share(jobId, b, id) {   // a link anyone can open, for an Unclassified finished video, for 1-30 days (default 7)
    const job = await getJob(jobId); if (!job || !canAccess(id, job)) throw Object.assign(new Error('No such job'), { status: 404 });
    if (isProtected(job.classification)) throw Object.assign(new Error(`This video is marked ${job.classification}. Share links are for Unclassified videos only; share the job with people who can sign in instead.`), { status: 403 });
    const style = b.style && job.renders?.[b.style]?.status === 'done' ? b.style : Object.entries(job.renders || {}).find(([, r]) => r.status === 'done')?.[0];
    if (!style) throw Object.assign(new Error('The video is not rendered yet. Share it once a render is done.'), { status: 409 });
    const days = Math.max(1, Math.min(30, Math.round(Number(b.days) || 7))), token = crypto.randomBytes(24).toString('base64url');
    const expires = new Date(Date.now() + days * 86400e3);
    await db.addShare({ token, job_id: job.id, style, owner: job.owner, expires });
    db.event(job, 'share_created', { style, days }, id.email, id.via);
    return { url: `${appUrl()}/share/${token}`, video: `${appUrl()}/share/${token}/video.mp4`, token, style, expires: expires.toISOString(), days,
      note: 'Anyone on the GoA network with this link can watch the video until it expires. Revoke it with DELETE /api/v1/shares/<token>.' };
  },
  async shares(jobId, id) {
    const job = await getJob(jobId); if (!job || !canAccess(id, job)) throw Object.assign(new Error('No such job'), { status: 404 });
    return (await db.listShares(job.id)).map((x) => ({ ...x, url: `${appUrl()}/share/${x.token}`, active: !x.revoked && new Date(x.expires) > new Date() }));
  },
  async whoami(id) {
    const st = store.enabled && (id.email.includes('@') || id.email.startsWith('service:')) ? await store.locate(id.email, '_').catch(() => null) : null;
    const usage = await usageOf(id.email, id).catch(() => null);
    return { user: id.email, via: id.via, admin: !!id.admin, usage, api_key: id.key ? { name: id.key, prefix: id.keyPrefix, kind: id.keyKind, acting_for_you_via: id.actingFor || null } : null, ...(id.atlas ? { atlas: id.atlas } : {}), storage: st ? { bucket: st.bucket, kind: st.kind, console: store.consoleUrl({ bucket: st.bucket, prefix: st.prefix.replace(/jobs\/_\/$/, 'jobs/') }) } : (store.enabled ? 'shared bucket' : 'local disk'), database: db.enabled };
  },
  async createFromSpec(a, id, via, req) {
    await checkSpend(id);
    const job = newJob(id.email, id); setLibrary(job, a.library, id); setBatch(job, a.batch);
    try {
      const files = {};
      if (a.audio_url || a.audio_base64) { const f = J(job, 'src', 'source' + extOf(a.filename || (a.audio_url && new URL(a.audio_url).pathname)));
        if (a.audio_url) await fetchTo(a.audio_url, f); else writeFileSync(f, Buffer.from(a.audio_base64, 'base64'));
        files.audio = { path: f, filename: a.filename || path.basename(new URL(a.audio_url || 'file:///audio.mp3').pathname) }; }
      if (a.music_bed_url) { const f = J(job, 'src', 'bed' + extOf(new URL(a.music_bed_url).pathname)); await fetchTo(a.music_bed_url, f); files.bed = { path: f, filename: 'bed' }; }
      let voice_id = null, voice_name = '';
      if (a.mode === 'script') {
        const v = String(a.voice || '').trim(), gp = a.voice_provider && a.voice_provider !== 'elevenlabs';
        if (!v && !gp && !protLevel(a.classification)) throw new Error('voice is required for script mode (see list_voices)');
        const gv = googleVoices().find((x) => x.name.toLowerCase() === v.split(' - ')[0].toLowerCase());
        if (gv || gp || (!v && protLevel(a.classification))) { voice_id = gv?.name || null; voice_name = gv?.name || v; }
        else {
        const list = (await api.voices()).voices.filter((x) => x.provider === 'elevenlabs'); const hit = list.find((x) => x.id === v) || list.find((x) => x.name.toLowerCase().split(' - ')[0] === v.toLowerCase()) || list.find((x) => x.name.toLowerCase().includes(v.toLowerCase()));
        if (!hit) throw new Error(`Unknown voice "${v}". Use list_voices.`); voice_id = hit.id; voice_name = hit.name.split(' - ')[0];
        }
      }
      await finishJob(job, { mode: a.mode, brief: a.brief || {}, model: a.transcription_model, lyrics: a.lyrics, script: a.script, voice_id, voice_name,
        voice_provider: a.voice_provider, voice_model: a.voice_model, classification: a.classification, external_processing_ok: a.external_processing_ok,
        styles: a.auto_render === false ? null : a.styles, quality: a.quality }, files, id, via);
      return { job_id: job.id, status: job.status, mode: modeName(job.mode), auto_render: job.autoRender || null, status_url: `${publicBase(req)}/api/v1/jobs/${job.id}`, app_url: `${publicBase(req)}/#${job.id}` };
    } catch (e) { rmSync(job.dir, { recursive: true, force: true }); jobs.delete(job.id); throw e; }
  },
  async summary(jobId, id, req) {
    const job = await getJob(jobId); if (!job || !canAccess(id, job)) throw new Error('No such job');
    const T = readJSON(J(job, 'content/timeline.json')), base = publicBase(req);
    const rs = Object.values(job.renders || {}), busy = rs.some((r) => ['queued', 'rendering', 'packaging'].includes(r.status));
    let phase = job.status === 'error' ? 'error' : job.status === 'drafted' ? 'drafted' : job.status === 'analysing' ? (job.needsDraft ? 'drafting' : 'building') : busy ? 'rendering' : rs.length && rs.every((r) => r.status === 'done') ? 'done' : rs.some((r) => r.status === 'error') ? 'error' : 'ready';
    const ahead = queue.findIndex(([j]) => j.id === job.id);
    const PV = job.mode === 'presenter' && job.status === 'ready' ? presenterView(job, req) : null;   // presenter lessons: approval, then the paid run
    if (PV && PV.state !== 'done') phase = PV.state === 'awaiting_approval' ? 'awaiting_approval' : PV.state === 'needs_fix' ? 'needs_fix' : ['queued', 'running'].includes(PV.state) ? 'generating' : 'stopped';
    const out = { job_id: job.id, name: job.name, mode: modeName(job.mode), classification: job.classification || 'Unclassified', status: job.status, phase, all_renders_done: phase === 'done', poll_after_s: ['done', 'error', 'drafted', 'ready'].includes(phase) ? null : 20,
      queue: ahead >= 0 ? { position: ahead + 1, rendering_now: active } : null, error: job.error || null, owner: job.owner, meta: job.meta || null,
      stages: Object.fromEntries(Object.entries(job.stages).map(([k, s]) => [k, s.status + (s.detail ? `: ${s.detail}` : '')])),
      cues: T ? (T.cues || T.scenes || []).length : 0, storyboard: T?.storyboard || (T?.mode === 'deck' ? 'walkthrough spec' : null), warnings: T?.warnings || [],
      renders: Object.values(job.renders || {}).map((r) => ({ style: r.style, quality: r.quality, status: r.status, ...(r.note ? { note: r.note } : {}), machines: r.machines || null, phase: r.phase || null, progress: r.total ? Math.round((100 * r.done) / r.total) : 0, fps: r.fps, eta_s: r.eta,
        download: r.file ? `${base}/jobs/${job.id}/${r.file}?download` : null, captions_vtt: r.vtt ? `${base}/jobs/${job.id}/${r.vtt}` : null, captions_srt: r.srt ? `${base}/jobs/${job.id}/${r.srt}` : null, share_copy: r.share ? `${base}/jobs/${job.id}/${r.share}?download` : null, contact_sheet: r.contact ? `${base}/jobs/${job.id}/${r.contact}` : null, poster: r.file && r.status === 'done' ? `${base}/jobs/${job.id}/${r.file.replace(/\.mp4$/, '.cover.jpg')}` : null, frame_85: r.poster ? `${base}/jobs/${job.id}/${r.poster}` : null, chapters_vtt: r.chapters ? `${base}/jobs/${job.id}/${r.chapters}` : null, extras: r.extras || null, error: r.error || null })),
      live_preview: `${base}/#${job.id}`, storage: job.storage ? { kind: job.storage.kind, console: store.consoleUrl(job.storage) } : null,
      api_key: job.api_key || null, atlas: job.atlas || null, ...(job.mode === 'presenter' ? { presenter: presenterView(job, req) } : {}) };
    if (PV && ['queued', 'running'].includes(PV.state)) out.poll_after_s = 45;
    // the hand-back, said plainly: ready_to_download once a render's file is there; download is its address (same origin as the call,
    // fetched with the same X-API-Key and X-Atlas-Person; Range requests work)
    const ready = out.renders.filter((r) => r.status === 'done' && r.download);
    out.ready_to_download = ready.length > 0; out.download = ready[0]?.download || null;
    if (PV && PV.state !== 'done') { out.next = PV.next; return out; }
    out.next = ready.length ? `Ready: download ${ready.length > 1 ? 'renders[].download' : 'download'} with the same headers.` : phase === 'error' ? 'Failed: see error and stages.' : phase === 'drafted' ? 'Drafted, not built: review get_walkthrough_spec, then update_walkthrough to build it.' : phase === 'ready' ? 'Built, not rendering: call render_video.' : `Working: call get_video again in about ${out.poll_after_s || 20} s.`;
    return out;
  },
  async render(jobId, styles, quality, id, via) {
    await checkSpend(id);
    const job = await getJob(jobId); if (!job || !canAccess(id, job)) throw new Error('No such job');
    if (job.status !== 'ready') throw new Error(`The job is ${job.status}; renders can start once it is ready.`);
    const names = new Set(job.mode === 'deck' ? deckThemes(job).map((t) => t.name) : listStyles().map((s) => s.name)), ok = styles.filter((s) => names.has(s));
    if (!ok.length) throw new Error(job.mode === 'deck' ? `Unknown theme(s); this video uses: ${deckThemes(job).map((t) => t.name).join(', ')}.` : 'Unknown style(s); use list_styles.');
    for (const s of ok) if (!['queued', 'rendering', 'packaging'].includes(job.renders[s]?.status)) { ensureFilm(job, s); enqueue(job, s, ['preview', 'smooth', 'full'].includes(quality) ? quality : 'smooth', via, id.email); }
    return { job_id: job.id, queued: ok, position: queue.length };
  },
  async list(id, { key = null, project = null, agent = null } = {}) {   // key: only jobs made with that API key (name or mvk_ prefix); project, agent: job.atlas
    const rows0 = (await db.listJobs(id.email, { all: id.admin, key, project, agent })) ||
      readdirSync(JOBS).filter((d) => /^[a-f0-9]{12}$/.test(d) && existsSync(path.join(JOBS, d, 'state.json'))).map((d) => readJSON(path.join(JOBS, d, 'state.json'))).filter((j) => j && (id.admin || (j.owner || 'anonymous') === id.email));
    const rows = rows0.filter((j) => (!key || (j.api_key && (j.api_key.name === key || j.api_key.prefix === key))) && (!project || j.atlas?.project === project) && (!agent || j.atlas?.agent === agent));
    return rows.sort((a, b) => b.created - a.created).slice(0, 50).map((j) => ({ id: j.id, name: j.name, mode: modeName(j.mode), owner: j.owner, api_key: j.api_key || null, atlas: j.atlas || null, created: j.created, status: j.status, meta: j.meta,
      cover: ((r) => (r ? `/jobs/${j.id}/${r.file.replace(/\.mp4$/, '.cover.jpg')}` : null))(Object.values(j.renders || {}).find((r) => r.status === 'done' && r.file)), renders: Object.fromEntries(Object.entries(j.renders || {}).map(([k, r]) => [k, r.status])) }));
  },
  async storyboard(jobId, id) {
    const job = await getJob(jobId); if (!job || !canAccess(id, job)) throw new Error('No such job');
    const T = readJSON(J(job, 'content/timeline.json')); if (!T) throw new Error('No storyboard yet');
    if (T.mode === 'deck') return { duration: T.duration, chapters: T.chapters, scenes: T.scenes.map((c) => ({ id: c.id, type: c.type, t0: c.t0, t1: c.t1, title: c.title, chapter: c.chapter, image: c.image?.src || null, narration: (c.words || []).map((w) => w.w).join(' ') })), warnings: T.warnings };
    return { duration: T.duration, storyboard: T.storyboard || 'auto', cues: T.cues.map((c) => ({ type: c.type, t0: c.t0, t1: c.t1, text: c.type === 'lyric' ? c.lines.map((l) => l.text).join(' / ') : c.type === 'facts' ? c.items.map((i) => i.big).join(' · ') : [c.big, c.text, c.label].filter(Boolean).join(' — ') })) };
  },
  async updateContent(jobId, { lyrics, brief }, id, via) {
    const job = await getJob(jobId); if (!job || !canAccess(id, job)) throw new Error('No such job');
    if (job.status === 'analysing') throw new Error('Analysis is still running.');
    if (typeof lyrics === 'string') writeFileSync(J(job, 'content/lyrics.txt'), lyrics);
    if (brief) job.brief = brief;
    await buildContent(job); save(job); db.event(job, 'content_updated', { lyrics: typeof lyrics === 'string', brief: !!brief }, id.email, via);
    return { job_id: job.id, cues: (readJSON(J(job, 'content/timeline.json'))?.cues || []).length };
  },
};

// ---------- http ----------
const MIME = { '.webmanifest': 'application/manifest+json', '.vtt': 'text/vtt; charset=utf-8', '.srt': 'application/x-subrip; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.md': 'text/markdown; charset=utf-8' };
function sendFile(req, res, file, extra = {}) {
  let st; try { st = statSync(file); } catch { return notFound(res); } if (!st.isFile()) return notFound(res);
  const size = st.size, type = MIME[path.extname(file)] || 'application/octet-stream';
  // validators: a poll or reload of an unchanged file costs a 304, not the whole body (no-cache still revalidates every time)
  const etag = `W/"${size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`, lm = new Date(Math.floor(st.mtimeMs / 1000) * 1000).toUTCString();
  extra = { ETag: etag, 'Last-Modified': lm, ...extra };
  const inm = req.headers['if-none-match'], ims = req.headers['if-modified-since'];
  if (!req.headers.range && (inm ? inm.split(/\s*,\s*/).includes(etag) : ims && Date.parse(ims) >= Date.parse(lm))) {
    res.writeHead(304, { ETag: etag, 'Last-Modified': lm, 'Cache-Control': extra['Cache-Control'] || 'no-cache' }); return res.end(); }
  const range = req.headers.range && req.headers.range.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    // bytes=-N is the last N bytes; a range that starts at or past the end is 416 (players probe the end): it used to throw and the
    // request hung until Cloud Run's 60-minute timeout (2026-10-27/28)
    const a = range[1] ? +range[1] : range[2] ? Math.max(0, size - +range[2]) : 0;
    if (a >= size || (range[1] && range[2] && +range[2] < a)) { res.writeHead(416, { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' }); return res.end(); }
    const b = Math.min(range[1] && range[2] ? +range[2] : size - 1, a + 16 * 1024 * 1024 - 1, size - 1);
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1, ...extra });
    return pipeTo(createReadStream(file, { start: a, end: b }), res, () => res.destroy());
  }
  // Cloud Run caps non-streamed responses at 32 MiB: send big files chunked (no Content-Length) so they stream, and cap range replies
  const big = size > 30 * 1024 * 1024;
  res.writeHead(200, { 'Content-Type': type, ...(big ? {} : { 'Content-Length': size }), 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache', ...extra });
  pipeTo(createReadStream(file), res, () => res.destroy());
}
// stream a file into a response. pipeline() also closes the source when the browser drops the request (a video seek or a closed tab);
// .pipe() left those reads open: a dropped bucket read kept its download and socket stuck until Google timed it out
const pipeTo = (src, res, onError) => pipeline(src, res, (e) => { if (e) onError(e); });
// big job files that are not on the local scratch (videos, audio, covers) are streamed from the bucket with the same headers and ranges as
// sendFile, instead of being copied into memory first (store.readStream)
const STREAM_FROM_BUCKET = /\.(mp4|m4a|mp3|wav|jpg|png|webm)$/;
async function sendObject(req, res, job, rel, extra = {}) {
  const st = await store.stat(job, rel).catch(() => null); if (!st) return false;
  const size = st.size, type = MIME[path.extname(rel)] || 'application/octet-stream', etag = `W/"${size.toString(36)}-${String(st.etag || '').replace(/\W/g, '')}"`;
  extra = { ETag: etag, 'Last-Modified': new Date(st.updated).toUTCString(), ...extra };
  if (!req.headers.range && req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag }); res.end(); return true; }
  const range = req.headers.range && req.headers.range.match(/bytes=(\d*)-(\d*)/);
  const fail = () => { if (!res.headersSent) { res.writeHead(502, { 'Content-Type': 'text/plain' }); res.end('storage read failed'); } else res.destroy(); };
  if (range) {
    const a = range[1] ? +range[1] : range[2] ? Math.max(0, size - +range[2]) : 0;
    if (a >= size || (range[1] && range[2] && +range[2] < a)) { res.writeHead(416, { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' }); res.end(); return true; }
    const b = Math.min(range[1] && range[2] ? +range[2] : size - 1, a + 16 * 1024 * 1024 - 1, size - 1);
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1, ...extra });
    pipeTo(store.readStream(job, rel, { start: a, end: b }), res, fail); return true;
  }
  const big = size > 30 * 1024 * 1024;
  res.writeHead(200, { 'Content-Type': type, ...(big ? {} : { 'Content-Length': size }), 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache', ...extra });
  pipeTo(store.readStream(job, rel), res, fail); return true;
}
const notFound = (res) => { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found'); };
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
// a JSON body with an ETag: 304 when the caller already has it (If-None-Match)
function sendJSONBody(req, res, body, etag, cacheControl = 'no-cache') {
  if (String(req.headers['if-none-match'] || '').split(/\s*,\s*/).includes(etag)) { res.writeHead(304, { ETag: etag, 'Cache-Control': cacheControl }); return res.end(); }
  res.writeHead(200, { 'Content-Type': 'application/json', ETag: etag, 'Cache-Control': cacheControl }); res.end(body);
}
// hot read-only GETs (styles, video types, themes): built once per ttl, serialised once, and revalidated with a 304
const hotCache = new Map();
function cachedJSON(req, res, key, ttlMs, build, cacheControl = 'private, max-age=60') {
  let c = hotCache.get(key);
  if (!c || Date.now() - c.at > ttlMs) { const body = JSON.stringify(build()); c = { at: Date.now(), body, etag: `"h-${crypto.createHash('sha1').update(body).digest('base64url').slice(0, 22)}"` }; hotCache.set(key, c); }
  return sendJSONBody(req, res, c.body, c.etag, cacheControl);
}
const safeJoin = (base, r) => { const p = path.resolve(base, '.' + path.sep + decodeURIComponent(r)); return p.startsWith(base + path.sep) || p === base ? p : null; };
const readBody = (req, max = 400e6) => new Promise((ok, no) => { const c = []; let n = 0; req.on('data', (d) => { n += d.length; if (n > max) { req.destroy(); no(new Error('body too large')); } else c.push(d); }); req.on('end', () => ok(Buffer.concat(c))); req.on('error', no); });
// JSON bodies up to 30 MB (Cloud Run caps a request at 32 MiB; bigger clips go by url)
const body = async (req) => { const b = await readBody(req, 30e6); return b.length ? JSON.parse(b.toString()) : {}; };

const server = http.createServer(async (req, res) => {
  if (req.method === 'HEAD') req.method = 'GET';   // HEAD = GET without a body (the response already knows it answers a HEAD and drops the body)
  const u = new URL(req.url, 'http://x'); let p = u.pathname, m0;
  if (!process.env.MV_APP_URL && req.headers.host) lastBase = publicBase(req);
  if (p.startsWith('/api/v1/')) p = '/api/' + p.slice(8);           // /api/v1/* is the stable alias of /api/*
  if (p === '/api/v1') p = '/api';
  try {
    if (WORKER) {   // a build worker serves /_work (the web service) and, for its own build steps, loopback requests only
      if (req.method === 'POST' && p === '/_work') return workHandler(req, res);
      if (req.method === 'GET' && p === '/healthz') return json(res, 200, { ok: true, role: 'worker', busy: workBusy });
      if (!(/^(::ffff:)?127\.0\.0\.1$|^::1$/.test(req.socket.remoteAddress || '') && !req.headers['x-forwarded-for'])) return json(res, 404, { error: 'build worker' });
    }
    if (req.method === 'GET' && (p === '/healthz' || p === '/health')) return json(res, 200, { ok: !db.enabled || dbReady, db: dbReady, storage: store.enabled ? 'gcs' : 'local', jobs: jobs.size, analysing: aActive, rendering: active, sse: sseOpen, background: { running: bgActive, waiting: bgWait.length, cpus: BG_CPUS }, queued: queue.length + aQueue.length, cpus: CPUS, max_renders: MAX_RENDERS, render_workers: WORKERS, max_analyses: MAX_ANALYSES });
    // PWA (before identify(): works without a key and for the signed-in browser). The worker's cache version is this build.
    if (req.method === 'GET' && p === '/sw.js') { let src; try { src = readFileSync(path.join(PUB, 'sw.js'), 'utf8'); } catch { return notFound(res); }
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache', 'Service-Worker-Allowed': '/' }); return res.end(src.replaceAll('__BUILD__', BUILD)); }
    if (req.method === 'GET' && p === '/app.webmanifest') return sendFile(req, res, path.join(PUB, 'app.webmanifest'), { 'Content-Type': 'application/manifest+json' });
    if (req.method === 'GET' && p === '/favicon.ico' && existsSync(path.join(PUB, 'icons/icon-32.png'))) return sendFile(req, res, path.join(PUB, 'icons/icon-32.png'), { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' });
    if (req.method === 'GET' && p === '/favicon.ico') { res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); return res.end('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="8" height="8" fill="#E8412C"/><rect x="8" width="8" height="8" fill="#121417"/><rect y="8" width="8" height="8" fill="#121417"/><rect x="8" y="8" width="8" height="8" fill="#E8412C"/></svg>'); }
    if (req.method === 'GET' && (p === '/' || p === '/index.html')) return sendFile(req, res, path.join(PUB, 'index.html'));
    if (req.method === 'GET' && p.startsWith('/fonts/')) { const f = safeJoin(path.join(ROOT, 'node_modules/@fontsource'), p.slice(7)); return f ? sendFile(req, res, f, { 'Cache-Control': 'max-age=86400' }) : notFound(res); }
    if (req.method === 'GET' && p.startsWith('/gallery/')) { const f = safeJoin(path.join(ROOT, 'gallery'), p.slice(9)); return f ? sendFile(req, res, f, { 'Cache-Control': 'max-age=3600' }) : notFound(res); }
    if (req.method === 'GET' && p.startsWith('/community/') && /\.(jpg|png|md)$/.test(p)) { const f = safeJoin(path.join(ROOT, 'community'), p.slice(11)); return f ? sendFile(req, res, f, { 'Cache-Control': 'max-age=86400' }) : notFound(res); }
    // the CA chain that signs the app's address (MV_CA_BUNDLE): machines that don't trust them add this bundle
    // share links: /share/<token> (a watch page), /share/<token>/video.mp4 | poster.jpg | captions.vtt — no account or key, until the link
    // expires or is revoked. The SHELL gateway passes /share/ through without its sign-in.
    if ((m0 = p.match(/^\/share\/([A-Za-z0-9_-]{20,64})(?:\/(video\.mp4|poster\.jpg|captions\.vtt))?\/?$/)) && req.method === 'GET') return serveShare(req, res, m0[1], m0[2]);
    if (req.method === 'GET' && HAS_CA && (p === '/ca/goa-ca-bundle.pem' || p === '/api/ca')) return sendFile(req, res, CA_FILE, { 'Content-Type': 'application/x-pem-file', 'Content-Disposition': 'attachment; filename="goa-ca-bundle.pem"', 'Cache-Control': 'max-age=86400' });
    if (req.method === 'GET' && p === '/api/sso/config') return json(res, 200, SSO_ENABLED
      ? { enabled: true, tenant_id: ENTRA.tenant, client_id: ENTRA.client, authority: `https://login.microsoftonline.com/${ENTRA.tenant}`, scopes: ['openid', 'profile', 'email'] }
      : { enabled: false, note: 'Microsoft Entra single sign-on is not configured yet (MV_ENTRA_TENANT_ID, MV_ENTRA_CLIENT_ID); the SHELL gateway signs people in.' });
    if (req.method === 'GET' && p === '/api/openapi.json') return sendFile(req, res, path.join(ROOT, 'app/openapi.json'));
    if (req.method === 'GET' && p === '/api/styles') return cachedJSON(req, res, 'styles', 3600e3, listStyles, 'public, max-age=300');
    if (req.method === 'GET' && p === '/api/example-brief') return sendFile(req, res, path.join(ROOT, 'examples/maximalists/brief.json'));

    const id = await identify(req);
    const isApi = p.startsWith('/api/') || p === '/mcp';
    // a wrong, revoked or expired key is refused on every route, whatever MV_REQUIRE_KEY says: the gateway lets any request that carries
    // X-API-Key past the sign-in on /mcp, /api/ and /jobs/, so this check is the app's half of that contract (the gateway's settings)
    if (id.invalidKey) return p === '/mcp' ? json(res, 401, { jsonrpc: '2.0', error: { code: -32001, message: 'Invalid or revoked API key.' }, id: null }) : json(res, 401, { error: 'Invalid or revoked API key.' });
    if (id.invalidPerson) { const m = 'X-Atlas-Person must be one e-mail address (the person this delegate key acts for).';
      return p === '/mcp' ? json(res, 401, { jsonrpc: '2.0', error: { code: -32001, message: m }, id: null }) : json(res, 401, { error: m }); }
    // lockdown (MV_REQUIRE_KEY=1): MCP needs an API key, always; the REST API needs a key or a person signed in through the gateway (the web
    // app); job files, films, the tour and examples need an identified caller. Only the static app shell is open (and the gateway puts SSO in front).
    if (REQUIRE_KEY && p === '/mcp' && !['apikey', 'loopback'].includes(id.via)) return json(res, 401, { jsonrpc: '2.0', error: { code: -32001, message: id.invalidKey ? 'Invalid or revoked API key.' : 'MCP needs an API key: send X-API-Key: mvk_… (create one in the app under API keys).' }, id: null });
    if (REQUIRE_KEY && id.via === 'anonymous' && /^\/(jobs|films|tour\.)/.test(p)) return json(res, 401, { error: 'Sign in through the app, or send an API key (X-API-Key).' });
    if (isApi && REQUIRE_KEY && (id.via === 'anonymous')) return json(res, 401, { error: id.invalidKey ? 'Invalid or revoked API key.' : id.untrustedForward ? 'X-Forwarded-Email is only accepted from the SHELL gateway. Send an API key: X-API-Key: mvk_…' : 'An API key is required: X-API-Key: mvk_… (create one in the app under API keys).' });
    // ---- API keys: managed by a signed-in person (never by a key); admins may create service keys and see every key ----
    if (p === '/api/keys' || p.startsWith('/api/keys/')) {
      if (!['gateway', 'entra', 'loopback'].includes(id.via)) return json(res, 403, { error: 'API keys are managed by a signed-in person in the app, not with an API key.' });
      try {
        if (req.method === 'GET' && p === '/api/keys') return json(res, 200, { keys: await db.listKeys(id.email, { all: id.admin && u.searchParams.has('all') }) });
        if (req.method === 'POST' && p === '/api/keys') {
          const b = await body(req), name = String(b.name || '').trim().slice(0, 60), service = String(b.service || '').trim().toLowerCase();
          if (!/^[\w .@-]{2,60}$/.test(name)) return json(res, 400, { error: 'Give the key a name (2-60 letters, digits, spaces, . _ @ -), e.g. the agent or service that will use it.' });
          if (service && !id.admin) return json(res, 403, { error: 'Only an admin can create a service key.' });
          if (service && !/^[a-z][a-z0-9-]{2,40}$/.test(service)) return json(res, 400, { error: 'service: 3-41 lowercase letters, digits and hyphens.' });
          const delegate = !!b.delegate && !!service, owner = service ? `service:${service}` : id.email, k = await db.createKey(owner, name, { kind: service ? 'service' : 'person', createdBy: id.email, delegate });
          db.event({ id: null }, 'api_key_created', { name, owner, prefix: k.prefix }, id.email, 'ui');
          return json(res, 201, { key: k.key, prefix: k.prefix, name, owner, kind: service ? 'service' : 'person', delegate, connect: connectInfo(req, k.key),
            note: 'Copy the key now: it is not shown again. Send it as the X-API-Key header. Videos made with it belong to ' + (delegate ? `the person it names in X-Forwarded-Email (their private bucket), or to the service "${service}" when it names nobody` : service ? `the service "${service}" (its own private bucket)` : 'you (your private bucket)') + '.' });
        }
        const m1 = p.match(/^\/api\/keys\/(mvk_[\w-]{8})$/);
        if (req.method === 'DELETE' && m1) { const n = await db.revokeKey(m1[1], id.email, { all: id.admin }); if (n) db.event({ id: null }, 'api_key_revoked', { prefix: m1[1] }, id.email, 'ui'); return n ? json(res, 200, { revoked: m1[1] }) : json(res, 404, { error: 'No such key (or not yours).' }); }
      } catch (e) { return json(res, e.status || 400, { error: e.message, ...(e.extra || {}) }); }
      return notFound(res);
    }
    if (req.method === 'GET' && p === '/api/connect') return json(res, 200, connectInfo(req));
    if (req.method === 'GET' && p === '/api/batches') return json(res, 200, { batches: await api.batches(id) });
    if ((m0 = p.match(/^\/api\/jobs\/([a-f0-9]{12})\/share$/)) && req.method === 'POST') { try { return json(res, 201, await api.share(m0[1], await body(req), id)); } catch (e) { return json(res, e.status || 400, { error: e.message }); } }
    if ((m0 = p.match(/^\/api\/jobs\/([a-f0-9]{12})\/shares$/)) && req.method === 'GET') { try { return json(res, 200, { shares: await api.shares(m0[1], id) }); } catch (e) { return json(res, e.status || 400, { error: e.message }); } }
    if ((m0 = p.match(/^\/api\/shares\/([A-Za-z0-9_-]{20,64})$/)) && req.method === 'DELETE') { const n = await db.revokeShare(m0[1], id.email, { all: id.admin }); return n ? json(res, 200, { revoked: true }) : json(res, 404, { error: 'No such link (or not yours).' }); }
    if (req.method === 'POST' && p === '/api/batches') { try { return json(res, 201, await api.createBatch(await body(req), id, id.via === 'gateway' ? 'ui-api' : 'api', req)); } catch (e) { return json(res, e.status || 400, { error: e.message, ...(e.extra || {}) }); } }
    if ((m0 = p.match(/^\/api\/batches\/(.+)$/)) && req.method === 'GET') { try { return json(res, 200, await api.batch(decodeURIComponent(m0[1]), id, req)); } catch (e) { return json(res, e.status || 400, { error: e.message }); } }
    // ---- feedback: anyone identified may send; you see your own, admins see all and set a status ----
    if (p === '/api/feedback') {
      if (id.via === 'anonymous') return json(res, 401, { error: 'Sign in or send an API key to give feedback.' });
      if (req.method === 'POST') { try { const b = await body(req); const r = await api.feedback(b, id, req); return json(res, 201, r); } catch (e) { return json(res, e.status || 400, { error: e.message }); } }
      if (req.method === 'GET') return json(res, 200, { feedback: await db.listFeedback({ owner: id.admin && u.searchParams.has('all') ? null : id.email }) });
    }
    if ((m0 = p.match(/^\/api\/feedback\/(\d+)$/)) && req.method === 'POST') { if (!id.admin) return json(res, 403, { error: 'Admins only.' });
      const b = await body(req); const st = String(b.status || ''); if (!['new', 'seen', 'doing', 'done', 'wontfix'].includes(st)) return json(res, 400, { error: 'status: new, seen, doing, done or wontfix' });
      return json(res, 200, { updated: await db.setFeedbackStatus(+m0[1], st) }); }
    if (req.method === 'GET' && p === '/api/admin/principals') { if (!id.admin) return json(res, 403, { error: 'Admins only.' });
      return json(res, 200, { trust_forwarded: TRUST_FORWARDED, gateway_principals: [...GATEWAY_PRINCIPALS], seen: Object.fromEntries(seenPrincipals) }); }

    if (p === '/mcp') {
      if (req.method !== 'POST') { res.writeHead(405, { Allow: 'POST', 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ jsonrpc: '2.0', error: { code: -32000, message: 'Use POST (stateless Streamable HTTP).' }, id: null })); }
      const parsed = await body(req); return handleMcp(req, res, parsed, api, id);
    }
    if (req.method === 'GET' && p === '/api/me') return json(res, 200, await api.whoami(id));
    // ---- walkthrough authoring: schema, blank template, worked examples, themes, vector inventory ----
    if (req.method === 'GET' && p === '/api/walkthrough/schema') return sendFile(req, res, path.join(ROOT, 'app/schemas/walkthrough.schema.json'));
    if (req.method === 'GET' && p === '/api/walkthrough/template') return sendFile(req, res, path.join(ROOT, 'app/schemas/walkthrough.template.json'), u.searchParams.has('download') ? { 'Content-Disposition': 'attachment; filename="walkthrough.template.json"' } : {});
    if (req.method === 'GET' && (p === '/api' || p === '/api/')) { const b = publicBase(req) + '/api/v1'; return json(res, 200, { service: 'AIDE motion-video', openapi: `${b}/openapi.json`, mcp: `${publicBase(req)}/mcp`,
      start_here: { walkthrough_template: `${b}/walkthrough/template`, walkthrough_examples: `${b}/walkthrough/examples`, check_writing: `POST ${b}/walkthrough/check`, create_walkthrough: `POST ${b}/walkthroughs`,
        create_film: `POST ${b}/jobs`, styles: `${b}/styles`, voices: `${b}/voices`, job_status: `${b}/jobs/{id}` },
      notes: ['Poll job_status every 20-30 s; the video is finished when phase is "done".', 'Walkthrough narration is checked against Simplified Technical English; see check_writing.'] }); }
    if (req.method === 'GET' && p === '/api/walkthrough/themes') return cachedJSON(req, res, 'themes', 3600e3, () => THEMES, 'public, max-age=300');
    if (req.method === 'GET' && p === '/api/video-types') return cachedJSON(req, res, 'video-types|' + publicBase(req), 10e3, () => api.videoTypes(req));   // files re-read at most every 10 s
    // the home page tour: app/tour.json {job_id} names the job whose finished render plays at /tour.mp4 (+ /tour.jpg, /tour.vtt), for every user
    if ((m0 = p.match(/^\/tour\.(mp4|jpg|vtt)$/)) && req.method === 'GET') {
      const tj = readJSON(path.join(ROOT, 'app/tour.json')), job = tj?.job_id ? await getJob(tj.job_id) : null;
      const r = job && Object.values(job.renders || {}).find((x) => x.status === 'done'); if (!r) return notFound(res);
      const rel = m0[1] === 'mp4' ? r.file : m0[1] === 'jpg' ? r.file.replace(/\.mp4$/, '.cover.jpg') : r.vtt; if (!rel) return notFound(res);
      const f = J(job, rel); if (!existsSync(f)) await store.pullFile(job, rel).catch(() => {});
      if (!existsSync(f) && m0[1] === 'jpg') await ensureCover(job, rel).catch(() => {});
      return existsSync(f) ? sendFile(req, res, f, { 'Cache-Control': 'max-age=600' }) : notFound(res); }
    // a type's rendered example (video, poster, captions): public to every signed-in user, unlike the job it comes from
    if ((m0 = p.match(/^\/api\/video-types\/([a-z0-9-]+)\/example\.(mp4|png|jpg|vtt)$/)) && req.method === 'GET') {
      const t = loadVideoTypes()[m0[1]], job = t?.example_job ? await getJob(t.example_job) : null;
      const r = job && Object.values(job.renders || {}).find((x) => x.status === 'done'); if (!r) return notFound(res);
      const rel = m0[2] === 'mp4' ? r.file : m0[2] === 'jpg' ? r.file.replace(/\.mp4$/, '.cover.jpg') : m0[2] === 'png' ? r.poster : r.vtt; if (!rel) return notFound(res);
      const f = J(job, rel); if (!existsSync(f)) await store.pullFile(job, rel).catch(() => {});
      if (!existsSync(f) && m0[2] === 'jpg') await ensureCover(job, rel).catch(() => {});
      return existsSync(f) ? sendFile(req, res, f, { 'Cache-Control': 'max-age=600' }) : notFound(res); }
    if ((m0 = p.match(/^\/api\/video-types\/([a-z0-9-]+)\/assets\/([\w.-]+)$/)) && req.method === 'GET') {
      const t = loadVideoTypes()[m0[1]]; if (!t || !t.example_assets_dir) return notFound(res);
      return sendFile(req, res, path.join(ROOT, t.example_assets_dir, path.basename(m0[2]))); }
    if ((m0 = p.match(/^\/api\/video-types\/([a-z0-9-]+)\/screens$/)) && req.method === 'GET') {   // ?names=a,b: per-screen guide, schema and examples
      try { return json(res, 200, api.videoTypeScreensGuide(m0[1], String(u.searchParams.get('names') || '').split(',').map((x) => x.trim()).filter(Boolean), req, { schema: u.searchParams.has('schema') })); } catch (e) { return json(res, 404, { error: e.message }); } }
    if ((m0 = p.match(/^\/api\/video-types\/([a-z0-9-]+)(\/template)?$/)) && req.method === 'GET') {
      try { if (!m0[2] && u.searchParams.has('brief')) return json(res, 200, api.videoTypeBrief(m0[1], req));
        if (!m0[2] && u.searchParams.get('part')) return json(res, 200, api.videoTypePart(m0[1], u.searchParams.get('part'), req));
        const t = api.videoType(m0[1], req); if (!m0[2]) return json(res, 200, t);
        res.writeHead(200, { 'Content-Type': 'application/json', ...(u.searchParams.has('download') ? { 'Content-Disposition': `attachment; filename="${m0[1]}.template.json"` } : {}) }); return res.end(JSON.stringify(t.template, null, 2)); }
      catch (e) { return json(res, 404, { error: e.message }); } }
    const mPA = p.match(/^\/api(?:\/v1)?\/jobs\/([a-f0-9]{12})\/presenter\/approve$/);
    if (mPA && req.method === 'POST') {
      try { return json(res, 202, await api.approvePresenter(mPA[1], await body(req), id, id.via === 'gateway' ? 'ui-api' : 'api')); } catch (e) { return json(res, e.status || 400, { error: e.message }); } }
    if (req.method === 'GET' && p === '/api/library') return json(res, 200, await api.library(u.searchParams.get('collection'), req, id, { all: u.searchParams.has('all') }));
    if (req.method === 'POST' && p === '/api/walkthrough/check') { try { const b = await body(req); return json(res, 200, await api.checkWalkthrough(b.spec || b)); } catch (e) { return json(res, e.status || 400, { error: e.message, ...(e.extra || {}) }); } }
    if (req.method === 'GET' && p === '/api/walkthrough/examples') return json(res, 200, api.examples(req));
    if ((m0 = p.match(/^\/api\/walkthrough\/examples\/([\w-]+)(?:\/assets\/([\w.-]+))?$/)) && req.method === 'GET') {
      const dir = path.join(ROOT, 'examples/walkthroughs', m0[1]); if (!existsSync(dir)) return notFound(res);
      return sendFile(req, res, m0[2] ? path.join(dir, 'assets', path.basename(m0[2])) : path.join(dir, 'spec.json'), u.searchParams.has('download') ? { 'Content-Disposition': `attachment; filename="${m0[1]}.json"` } : {});
    }
    if (req.method === 'GET' && p === '/api/vectors') return json(res, 200, api.vectors(u.searchParams.get('q') || '', +u.searchParams.get('limit') || 40));
    if ((m0 = p.match(/^\/api\/vectors\/icon\/([a-z0-9-]+)\.svg$/)) && req.method === 'GET') return sendFile(req, res, path.join(ROOT, 'node_modules/lucide-static/icons', m0[1] + '.svg'), { 'Cache-Control': 'max-age=86400' });
    if (req.method === 'POST' && p === '/api/walkthroughs') {
      try { const b = await body(req); return json(res, 201, await api.createWalkthrough(b, id, id.via === 'gateway' ? 'ui-api' : 'api', req)); } catch (e) { return json(res, e.status || 400, { error: e.message, ...(e.extra || {}) }); }
    }
    if (req.method === 'GET' && p === '/api/voices') { try { return json(res, 200, await api.voices()); } catch (e) { return json(res, 502, { error: e.message }); } }
    if (req.method === 'GET' && p === '/api/jobs') return json(res, 200, await api.list(id, { key: u.searchParams.get('key'), project: u.searchParams.get('project'), agent: u.searchParams.get('agent') }));
    if (req.method === 'GET' && p === '/api/me/log') return json(res, 200, await db.userEvents(id.email));
    if (req.method === 'POST' && p === '/api/jobs' && /application\/json/.test(req.headers['content-type'] || '')) {
      try { return json(res, 201, await api.createFromSpec(await body(req), id, id.via === 'gateway' ? 'ui-api' : 'api', req)); } catch (e) { return json(res, e.status || 400, { error: e.message, ...(e.extra || {}) }); }
    }
    if (req.method === 'POST' && p === '/api/jobs') {   // multipart from the UI (or curl -F)
      try { await checkSpend(id); } catch (e) { return json(res, e.status || 429, { error: e.message, ...(e.extra || {}) }); }
      const bb = busboy({ headers: req.headers, limits: { fileSize: 300 * 1024 * 1024, files: 120, fieldSize: 4e6 } });
      const fields = {}, files = {}, writes = [], assets = []; const job = newJob(id.email, id);
      bb.on('field', (k, v) => { fields[k] = v; });
      bb.on('file', (name, file, info) => {
        if (name === 'asset' || name.startsWith('asset:')) {   // walkthrough images, in the order they were sent
          mkdirSync(J(job, 'src', 'assets'), { recursive: true });
          const nm = safeName(name.startsWith('asset:') ? name.slice(6) : info.filename), dest = J(job, 'src', 'assets', nm); assets.push({ name: nm, path: dest });
          return writes.push(new Promise((ok) => file.pipe(createWriteStream(dest)).on('finish', ok)));
        }
        if (!['audio', 'bed', 'sample'].includes(name)) return file.resume();
        const dest = J(job, 'src', (name === 'audio' ? 'source' : name) + extOf(info.filename)); files[name] = { path: dest, filename: info.filename || name };
        writes.push(new Promise((ok) => file.pipe(createWriteStream(dest)).on('finish', ok)));
      });
      bb.on('close', async () => {
        await Promise.all(writes);
        if (fields.mode === 'deck') {
          try { const spec = fields.spec ? JSON.parse(fields.spec) : null; if (fields.batch) setBatch(job, fields.batch); if (fields.library) setLibrary(job, (() => { try { return JSON.parse(fields.library); } catch { return fields.library; } })(), id);
            await createDeck(job, { spec, draft: spec ? null : { transcript: fields.transcript, type: fields.type, theme: fields.theme, title: fields.title, subtitle: fields.subtitle, voice: fields.voice, footer: fields.footer, edit: fields.edit, notes: fields.notes ? JSON.parse(fields.notes) : [] },
              files: assets, styles: fields.styles ? String(fields.styles).split(',').filter(Boolean) : null, quality: fields.quality, autoBuild: fields.auto_build !== 'false' }, id, id.via === 'gateway' ? 'ui' : id.via);
            return json(res, 201, { id: job.id }); }
          catch (e) { rmSync(job.dir, { recursive: true, force: true }); jobs.delete(job.id); return json(res, e.status || 400, { error: e.message, ...(e.extra || {}) }); }
        }
        let brief = {}; try { brief = JSON.parse(fields.brief || '{}'); } catch {}
        try { await finishJob(job, { ...fields, brief, consent: fields.consent === 'yes', styles: fields.styles ? String(fields.styles).split(',') : null }, files, id, id.via === 'gateway' ? 'ui' : id.via); json(res, 201, { id: job.id }); }
        catch (e) { rmSync(job.dir, { recursive: true, force: true }); jobs.delete(job.id); json(res, e.status || 400, { error: e.message, ...(e.extra || {}) }); }
      });
      return req.pipe(bb);
    }
    let m;
    if ((m = p.match(/^\/api\/jobs\/([a-f0-9]{12})(\/.*)?$/))) {
      const job = await getJob(m[1]); if (!job || !canAccess(id, job)) return notFound(res);
      const sub = m[2] || '';
      if (req.method === 'GET' && sub === '') { if (u.pathname.startsWith('/api/v1/') && !u.searchParams.has('full')) return json(res, 200, await api.summary(job.id, id, req));
        const sb = snapshotBody(job); return sendJSONBody(req, res, sb.body, sb.etag); }
      if (req.method === 'GET' && sub === '/log') return json(res, 200, await db.events(job.id));
      if (req.method === 'GET' && sub === '/storyboard') { try { return json(res, 200, await api.storyboard(job.id, id)); } catch (e) { return json(res, 409, { error: e.message }); } }
      if (req.method === 'GET' && sub === '/events') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
        res.write(`: ${' '.repeat(2048)}\n\n`);   // 2 KB of padding: proxies that buffer the first bytes of a response start streaming at once
        res.write(`retry: 2000\nevent: snapshot\ndata: ${snapshotBody(job).body}\n\n`);
        if (!clients.has(job.id)) clients.set(job.id, new Set()); const set = clients.get(job.id);
        // every open stream holds a Cloud Run request slot until it ends: cap them per job (the oldest go first) and end each after
        // SSE_MAX_MS so streams of closed tabs that never sent a FIN do not pile up; EventSource reconnects by itself (retry: 2000)
        for (const old of [...set].slice(0, Math.max(0, set.size - SSE_PER_JOB + 1))) { set.delete(old); sseOpen--; try { old.end(); } catch {} }
        set.add(res); sseOpen++;
        const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch {} }, 15000), life = setTimeout(() => { try { res.end(); } catch {} }, SSE_MAX_MS + Math.random() * 60e3);
        const done = () => { clearInterval(ping); clearTimeout(life); if (set.delete(res)) sseOpen--; if (!set.size && clients.get(job.id) === set) clients.delete(job.id); };
        req.on('close', done); res.on('close', done); res.on('error', done);
        return;
      }
      if (req.method === 'POST' && sub === '/spec') {   // walkthroughs: replace/approve the spec and (re)build; cached narration is reused
        try { return json(res, 202, await api.updateSpec(job.id, await body(req), id, id.via === 'gateway' ? 'ui' : id.via)); } catch (e) { return json(res, 409, { error: e.message }); }
      }
      if (req.method === 'GET' && sub === '/spec' && !u.searchParams.has('download') && !u.searchParams.has('raw')) { const r = await api.jobSpec(job.id, id); return r.spec ? json(res, 200, r) : json(res, 404, { error: 'No spec yet' }); }
      if (req.method === 'GET' && sub === '/spec') { const f = J(job, 'content/spec.json'); return existsSync(f) ? sendFile(req, res, f, u.searchParams.has('download') ? { 'Content-Disposition': `attachment; filename="${job.id}.spec.json"` } : {}) : json(res, 404, { error: 'No spec yet' }); }
      if (req.method === 'POST' && sub === '/content') { try { const b = await body(req); return json(res, 200, await api.updateContent(job.id, b, id, id.via)); } catch (e) { return json(res, 409, { error: e.message }); } }
      if (req.method === 'POST' && sub === '/render') { try { const b = await body(req); return json(res, 202, await api.render(job.id, b.styles || [], b.quality, id, id.via === 'gateway' ? 'ui' : id.via)); } catch (e) { return json(res, 409, { error: e.message }); } }
      if (req.method === 'DELETE' && sub === '') {
        if (Object.values(job.renders || {}).some((r) => ['queued', 'rendering', 'packaging'].includes(r.status)) || job.status === 'analysing') return json(res, 409, { error: 'The job is still running.' });
        await store.remove(job); await db.deleteJob(job.id); rmSync(job.dir, { recursive: true, force: true }); jobs.delete(job.id); db.event(job, 'job_deleted', {}, id.email, id.via);
        return json(res, 200, { deleted: job.id });
      }
    }
    // job files: engine + fonts from the repo; the rest from the job dir (restored from storage on demand)
    if ((m = p.match(/^\/jobs\/([a-f0-9]{12})\/(.*)$/)) && req.method === 'GET') {
      const job = await getJob(m[1]); if (!job || !canAccess(id, job)) return notFound(res);
      let f;
      if (m[2].startsWith('engine/')) f = safeJoin(path.join(ROOT, 'engine'), m[2].slice(7));
      else if (m[2].startsWith('node_modules/@fontsource/')) f = safeJoin(path.join(ROOT, 'node_modules'), m[2].slice(13));
      else if (m[2].startsWith('assets/')) {   // built assets; before a build, the uploaded originals (so a drafted job can be reviewed anywhere)
        f = safeJoin(path.join(job.dir, 'assets'), m[2].slice(7));
        if (f && !existsSync(f)) { const g = safeJoin(path.join(job.dir, 'src', 'assets'), m[2].slice(7)); if (g && existsSync(g)) f = g; }
      }
      else if (/^(audio|content|films|out)\//.test(m[2])) f = safeJoin(job.dir, m[2]);
      if (!f) return notFound(res);
      const dl = u.searchParams.has('download') ? { 'Content-Disposition': `attachment; filename="${path.basename(f)}"` } : {};
      if (dl['Content-Disposition']) db.event(job, 'download', { file: m[2] }, id.email, id.via);
      if (/^(audio|content|films|out)\//.test(m[2]) && !existsSync(f)) {   // not on the local scratch: big files stream from the bucket
        if (store.enabled && STREAM_FROM_BUCKET.test(m[2]) && await sendObject(req, res, job, m[2], dl)) return;
        await store.pullFile(job, m[2]).catch(() => {});
        if (!existsSync(f) && /^out\/[\w.-]+\.cover\.jpg$/.test(m[2])) await ensureCover(job, m[2]).catch(() => {});
      }
      return sendFile(req, res, f, dl);
    }
    if (req.method === 'GET' && !p.startsWith('/api')) { const f = safeJoin(PUB, p.slice(1));
      if (f) return sendFile(req, res, f, /^\/(styles|spots|icons)\/[\w.-]+\.(jpg|png|svg|webp)$/.test(p) ? { 'Cache-Control': 'public, max-age=3600' } : /^\/(catalog|vectors)\.json$/.test(p) ? { 'Cache-Control': 'public, max-age=300' } : {}); }
    if (p.startsWith('/api')) return json(res, 404, { error: `No endpoint ${req.method} ${u.pathname}`, see: `${publicBase(req)}/api/v1` + ' (index) and /api/v1/openapi.json' });
    notFound(res);
  } catch (e) { console.error(e); if (!res.headersSent) json(res, 500, { error: String(e.message || e) }); }
});

// ---------- startup: database, then resume anything a restart interrupted ----------
async function recover() {
  recovering = true;
  for (const s of await db.handedOver().catch(() => [])) {   // a build worker finished while this service was down: take its result
    if (s.status === 'analysing') continue;   // still building or abandoned: re-leased below
    try { const job = hydrate(s); jobs.set(job.id, job); delete job.remote; delete job.log_tail; log(job, 'server restarted: build finished on its worker meanwhile');
      await refreshLocal(job).catch(() => {}); save(job); if (job.status === 'ready') afterReady(job); } catch (e) { console.error('recover hand-over', s.id, e.message); }
  }
  let states = [];
  if (db.enabled) states = await db.unfinished();
  else for (const d of readdirSync(JOBS)) { const s = readJSON(path.join(JOBS, d, 'state.json')); if (s && (s.status === 'analysing' || Object.values(s.renders || {}).some((r) => ['queued', 'rendering', 'packaging'].includes(r.status)))) states.push(s); }
  for (const s of states) {
    try {
      const job = hydrate(s); jobs.set(job.id, job); delete job.remote;
      if (store.enabled && job.storage && !(REMOTE && job.status === 'analysing')) await store.pull(job);   // a worker pulls what it builds
      if (job.status === 'analysing') {
        for (const [k, st] of Object.entries(job.stages)) if (k !== 'upload' && st.status !== 'pending') job.stages[k] = { label: st.label, status: 'pending' };
        log(job, 'server restarted: analysis resumed from the start'); db.event(job, 'job_resumed', { phase: 'analysis' }, job.owner, 'recovery'); startAnalysis(job);
      } else if (job.mode === 'presenter' && ['queued', 'running'].includes(job.presenter?.state)) {   // the paid run goes on in its own machine: follow it again
        log(job, 'server restarted: following the presenter run again'); watchPresenter(job);
      } else {
        for (const r of Object.values(job.renders)) if (['queued', 'rendering', 'packaging'].includes(r.status)) { log(job, `server restarted: ${r.style} render re-queued`); db.event(job, 'job_resumed', { phase: 'render', style: r.style }, job.owner, 'recovery'); ensureFilm(job, r.style); enqueue(job, r.style, r.quality, 'recovery'); }
      }
    } catch (e) { console.error('recover', s.id, e.message); }
  }
  recovering = false;
  if (states.length) console.log(JSON.stringify({ component: 'motion-video', event: 'recovered', jobs: states.length }));
}
// local scratch is a cache when storage is on (the DB + bucket keep every job). On Cloud Run it lives in the container's memory, so it is
// kept small (2026-11-02: 95 jobs kept for up to 48 h from creation helped run the instance out of memory):
//   - a finished job is evicted once nobody has used it for MV_SCRATCH_IDLE_MIN minutes (default 60);
//   - past MV_SCRATCH_MAX_GB in total (default 4), the least recently used finished jobs go first, whatever their age;
//   - a job that is analysing or rendering, or was used in the last 10 minutes, is never evicted; left-over join folders (*.cloud) go.
const IDLE = Number(process.env.MV_SCRATCH_IDLE_MIN || 60) * 60e3, SCRATCH_MAX = Number(process.env.MV_SCRATCH_MAX_GB || 4) * 2 ** 30;
const busy = (j) => j && (j.status === 'analysing' || j.remote || Object.values(j.renders || {}).some((r) => ['queued', 'rendering', 'packaging'].includes(r.status)));
function dirBytes(d) { let n = 0; try { for (const f of readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); n += f.isDirectory() ? dirBytes(p) : statSync(p).size; } } catch {} return n; }
function pruneScratch() {
  if (!store.enabled) return { bytes: null };   // without durable storage the local copy is the only copy
  const now = Date.now(), list = [];
  for (const d of readdirSync(JOBS)) {
    if (!/^[a-f0-9]{12}$/.test(d)) continue;
    const dir = path.join(JOBS, d), j = jobs.get(d) || readJSON(path.join(dir, 'state.json')), bytes = dirBytes(dir);
    const used = Math.max(lastUsed.get(d) || 0, j?.created || 0, (() => { try { return statSync(path.join(dir, 'state.json')).mtimeMs; } catch { return 0; } })());
    for (const sub of ['films', 'out']) try { for (const f of readdirSync(path.join(dir, sub))) if (f.endsWith('.cloud') && now - statSync(path.join(dir, sub, f)).mtimeMs > 2 * 3600e3) rmSync(path.join(dir, sub, f), { recursive: true, force: true }); } catch {}
    list.push({ d, bytes, used, keep: busy(j) || now - used < 10 * 60e3 });
  }
  let total = list.reduce((a, x) => a + x.bytes, 0); const before = total; let evicted = 0;
  for (const x of list.sort((a, b) => a.used - b.used)) {
    if (x.keep || (now - x.used < IDLE && total <= SCRATCH_MAX)) continue;
    rmSync(path.join(JOBS, x.d), { recursive: true, force: true }); jobs.delete(x.d); lastUsed.delete(x.d); total -= x.bytes; evicted++;
  }
  if (evicted) console.log(JSON.stringify({ component: 'motion-video', event: 'scratch_pruned', evicted, mb_before: Math.round(before / 2 ** 20), mb_after: Math.round(total / 2 ** 20) }));
  return { bytes: total, jobs: list.length - evicted };
}
let scratchNow = { bytes: null };
setInterval(() => { try { scratchNow = pruneScratch(); } catch (e) { console.error('scratch prune', e.message); } }, 5 * 60e3).unref();
setTimeout(() => { try { scratchNow = pruneScratch(); } catch {} }, 30e3).unref();   // a first count soon after start
// memory telemetry: once a minute, the container's memory (cgroup), the server's own, the scratch and the work in flight; a WARNING past 80%
const cg = (f) => { try { return Number(readFileSync(`/sys/fs/cgroup/${f}`, 'utf8').trim()) || null; } catch { return null; } };
setInterval(() => {
  // cgroup v2 (gen2), cgroup v1, else the system's own view (Cloud Run gen1 shows the container's memory as the machine's)
  const used = cg('memory.current') || cg('memory/memory.usage_in_bytes') || (os.totalmem() - os.freemem());
  const lim = cg('memory.max') || cg('memory/memory.limit_in_bytes'), max = lim && lim < 2 ** 50 ? lim : os.totalmem(), m = process.memoryUsage(), pct = used ? Math.round((100 * used) / max) : null;
  console.log(JSON.stringify({ severity: pct >= 80 ? 'WARNING' : 'INFO', component: 'motion-video', event: 'mem', pct, used_mb: used && Math.round(used / 2 ** 20), max_mb: Math.round(max / 2 ** 20),
    rss_mb: Math.round(m.rss / 2 ** 20), heap_mb: Math.round(m.heapUsed / 2 ** 20), scratch_mb: scratchNow.bytes == null ? null : Math.round(scratchNow.bytes / 2 ** 20), scratch_jobs: scratchNow.jobs ?? null,
    analyses: aActive, renders: active, children: childCount }));
}, 60e3).unref();
// the first few of each kind of process warning with its stack. Known and harmless: "11 error/close listeners added to [PassThrough]" on
// every bucket read; teeny-request 11.1 (under @google-cloud/storage) pipes the same response twice. It does not grow with load.
const warned = new Map();
process.on('warning', (w) => { const k = `${w.name}:${String(w.message).slice(0, 60)}`, n = (warned.get(k) || 0) + 1; warned.set(k, n);
  if (n <= 3) console.error(JSON.stringify({ severity: 'WARNING', component: 'motion-video', event: 'process_warning', name: w.name, message: String(w.message).slice(0, 300), stack: String(w.stack || '').slice(0, 1500) })); });
process.on('SIGTERM', async () => { console.log('SIGTERM: flushing'); await Promise.allSettled([...jobs.values()].map((j) => (store.enabled && j.storage ? syncJob(j) : null))); process.exit(0); });

// the database may still be starting (a local Postgres container, a Cloud SQL restart): retry for 2 minutes before going on without it
for (let i = 1; db.enabled; i++) {
  try { await db.init({ schema: !WORKER }); dbReady = true; break; }
  catch (e) { if (i >= 12) { console.error('db init failed, continuing without it:', e.message); break; }
    console.error(`db init failed (try ${i} of 12), again in 10 s:`, e.message); await new Promise((r) => setTimeout(r, 10e3)); }
}
server.listen(PORT, '0.0.0.0', () => console.log(`motion-video on http://0.0.0.0:${PORT}  (jobs ${JOBS}; db ${dbReady ? 'postgres' : db.enabled ? 'UNAVAILABLE' : 'off'}; storage ${store.enabled ? 'gcs' : 'local'}; ${CPUS} cpus: ${MAX_ANALYSES} analyses, ${MAX_RENDERS}×${WORKERS} render workers; api keys ${REQUIRE_KEY ? 'required' : 'optional'})`));
if (!WORKER) recover().catch((e) => console.error('recover failed', e));   // a worker holds no queue: the web service re-leases
