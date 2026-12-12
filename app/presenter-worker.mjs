// presenter-worker.mjs — the paid phase of one Academy presenter lesson, as one Cloud Run Job task (job `mv-presenter`), or locally.
//   In:  env MV_JOB_ID, MV_PRES_RUN (run id), MV_PRES_BUDGET_USD (the budget the owner approved), MV_PRES_PHASE (produce | render),
//        HF_KEY (Secret Manager mvai-higgsfield-key; never printed), DATABASE_URL, MV_STORAGE=gcs (the job's bucket)
//        Local: MV_LOCAL_DIR=<the job's folder> (no bucket); DATABASE_URL optional.
//   Does: pull <job>/lesson from the bucket; restore the Higgsfield ledger from Postgres (mv_presenter_ledger) so a request an earlier run
//         paid for is resumed, never paid again; run presenter/academy/mvai_job.py <lesson> produce; on every "LEDGER" line write the row
//         to Postgres at once; every 60 s and at the end push the lesson's takes, gate logs and clips to the bucket; write progress and the
//         final summary to mv_presenter_runs, which the web service reads. Exits 0 when the film is made, 1 otherwise.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as db from './db.mjs';
import * as store from './store.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (process.env.HF_KEY) process.env.HF_KEY = process.env.HF_KEY.trim();   // a pasted secret may end in a newline; the Python side inherits it
const E = process.env, JOB = E.MV_JOB_ID, RUN = E.MV_PRES_RUN || 'r1', PHASE = ['prepare', 'render', 'retone', 'retake'].includes(E.MV_PRES_PHASE) ? E.MV_PRES_PHASE : 'produce';   // retake: new takes for MV_PRES_RETAKE's pieces only   // prepare: narration, timing, plan, preview (no spending)
const BUDGET = Number(E.MV_PRES_BUDGET_USD || 0), PY = E.PRESENTER_PYTHON || E.PYTHON || path.join(ROOT, '.venv/bin/python');   // the image: /app/.venv-presenter (Python 3.12)
const say = (event, x = {}) => console.log(JSON.stringify({ component: 'mv-presenter', event, job: JOB, run: RUN, ...x }));
let runFile = null, runState = {};   // local (no database): the same progress in <job>/lesson/run-<run>.json
const rowSet = (set) => { if (runFile) { runState = { ...runState, ...set, updated_s: Date.now() / 1000 }; try { writeFileSync(runFile, JSON.stringify(runState)); } catch {} }
  return db.presenterRunSet(JOB, RUN, set).catch((e) => say('db_write_failed', { reason: String(e.message).slice(0, 160) })); };

async function main() {
  if (!/^[a-f0-9]{12}$/.test(String(JOB || ''))) throw new Error('MV_JOB_ID missing');
  if (['produce', 'retake'].includes(PHASE) && !(BUDGET > 0)) throw new Error('no approved budget (MV_PRES_BUDGET_USD)');
  if (['produce', 'retake'].includes(PHASE) && !E.HF_KEY) throw new Error('HF_KEY is not set (Secret Manager mvai-higgsfield-key)');
  await db.init({ schema: false }).catch(() => false);
  let job;
  if (E.MV_LOCAL_DIR) { job = { id: JOB, dir: path.resolve(E.MV_LOCAL_DIR), storage: null }; runFile = path.join(job.dir, 'lesson', `run-${RUN}.json`); }
  else {
    const st = await db.getJob(JOB); if (!st?.storage) throw new Error(`job ${JOB} has no record or no storage`);
    job = { ...st, id: JOB, dir: path.join(E.JOBS_DIR || '/tmp/jobs', JOB) }; mkdirSync(job.dir, { recursive: true });
    await rowSet({ state: 'pulling', stage: 'setup', pct: 0, detail: 'fetching the lesson from storage', budget_usd: BUDGET });
    const n = await store.pull(job, ['lesson/']); say('pulled', { files: n });
  }
  const L = path.join(job.dir, 'lesson'), work = path.join(L, 'work'); mkdirSync(work, { recursive: true });
  // the ledger: the database is the record; the local file is what the pipeline reads (and appends to before it waits)
  const ledger = path.join(work, 'ledger.jsonl'), have = new Set();
  if (existsSync(ledger)) for (const l of readFileSync(ledger, 'utf8').split('\n')) try { const r = JSON.parse(l); if (r.request_id) have.add(r.request_id + '|' + (r.status || '')); } catch {}
  for (const r of await db.presenterLedger(JOB).catch(() => [])) { const k = r.request_id + '|' + (r.status || ''); if (!have.has(k)) { appendFileSync(ledger, JSON.stringify(r) + '\n'); have.add(k); } }
  await rowSet({ state: 'running', stage: { produce: 'presenter', render: 'stitch', retone: 'presenter', retake: 'presenter', prepare: 'voice' }[PHASE], pct: 0, detail: 'starting', budget_usd: BUDGET });
  let pushing = Promise.resolve(), lastPush = 0;
  const push = (force = false) => { if (!job.storage || (!force && Date.now() - lastPush < 60e3)) return pushing; lastPush = Date.now();
    pushing = pushing.then(() => store.push(job, null)).catch((e) => say('push_failed', { reason: String(e.message).slice(0, 160) })); return pushing; };
  const pyEnv = (dir) => ({ ...E, PYTHONUNBUFFERED: '1', ACADEMY_WORK: work, ACADEMY_BUDGET_USD: String(BUDGET),   // one ledger and one cap for the whole lesson
    ACADEMY_TAG: existsSync(path.join(dir, 'work', 'pieces.sha')) ? '|' + readFileSync(path.join(dir, 'work', 'pieces.sha'), 'utf8').trim() : '',
    ACADEMY_HF_BIN: E.ACADEMY_HF_BIN || (existsSync(path.join(ROOT, 'node_modules/.bin/hyperframes')) ? path.join(ROOT, 'node_modules/.bin/hyperframes') : '') });
  const py = (args, dir, label = '') => new Promise((resolve) => {   // one python step; STAGE / LEDGER lines are relayed; the last JSON line is its summary
    const p = spawn(PY, args, { cwd: path.join(ROOT, 'presenter'), env: pyEnv(dir) }); let buf = '', last = '';
    const line = (s) => {
      let m;
      if ((m = s.match(/^LEDGER (\{.*\})$/))) { try { const r = JSON.parse(m[1]); db.presenterLedgerAdd(JOB, r).catch((e) => say('ledger_db_failed', { reason: String(e.message).slice(0, 160) })); say('ledger', { request: r.request_id, status: r.status, est_usd: r.est_usd ?? null }); } catch {} return; }
      if ((m = s.match(/^STAGE (\w+) ([\d.]+) ?(.*)$/))) { rowSet({ stage: m[1], pct: +m[2], detail: (label + m[3]).slice(0, 300) }); push(); return; }
      if (s.startsWith('{')) last = s;
      else if (s.trim() && !/^(W0000|I0000|INFO:|WARNING: Logging)/.test(s)) say('log', { line: s.slice(0, 300) });
    };
    p.stdout.on('data', (b) => { buf += b; let i; while ((i = buf.indexOf('\n')) >= 0) { line(buf.slice(0, i)); buf = buf.slice(i + 1); } });
    p.stderr.on('data', (b) => { for (const s of String(b).split('\n')) if (s.trim() && !/^(W0000|I0000|INFO:|WARNING: Logging)|inference_feedback|xnnpack|absl::/.test(s)) say('stderr', { line: s.slice(0, 300) }); });
    p.on('close', (c) => { if (buf) line(buf); let sum = null; try { sum = JSON.parse(last); } catch {} resolve({ code: c, summary: sum }); });
  });
  // the lesson's parts: MV_PRES_PARTS [{kind: "presenter", dir: "lesson/part1"} | {kind: "lesson", job, file}], or one presenter part in lesson/
  const parts = E.MV_PRES_PARTS ? JSON.parse(E.MV_PRES_PARTS) : [{ kind: 'presenter', dir: 'lesson' }];
  const pres = parts.filter((p) => p.kind === 'presenter'), multi = parts.length > 1;
  let code = 0, summary = null; const sums = [];
  for (const [k, p] of pres.entries()) {
    const r = await py(['-m', 'academy.mvai_job', path.join(job.dir, p.dir), PHASE], path.join(job.dir, p.dir), multi ? `part ${parts.indexOf(p) + 1}: ` : '');
    sums.push({ ...(r.summary || {}), part: parts.indexOf(p) + 1, dir: p.dir }); code = r.code; await push(true);
    if (r.code !== 0) break;
  }
  if (!multi) summary = sums[0] || null;
  else {   // several parts: one summary, and (after a paid run or a render) one programme
    const all = (k) => sums.flatMap((x) => (x[k] || []).map((v) => (typeof v === 'string' ? `part ${x.part}: ${v}` : { ...v, part: x.part })));
    summary = { parts: sums, needs_review: all('needs_review'), missing: all('missing'), pieces: all('pieces'), flagged: all('flagged'),
      seams: sums.filter((x) => x.seams).map((x) => ({ part: x.part, ...x.seams })), retake: sums.some((x) => x.retake) ? Object.assign({}, ...sums.map((x) => Object.fromEntries(Object.entries(x.retake || {}).map(([k, v]) => [`part${x.part}:${k}`, v])))) : null,
      higgsfield_balance_usd: null, higgsfield_balance_note: sums.find((x) => x.higgsfield_balance_note)?.higgsfield_balance_note, spent_usd: Math.max(0, ...sums.map((x) => x.spent_usd || 0)),
      check: { ok: sums.every((x) => x.check?.ok !== false), errors: all('errors').length ? all('errors') : sums.flatMap((x) => (x.check?.errors || []).map((e) => `part ${x.part}: ${e}`)), contrast: sums.flatMap((x) => x.check?.contrast || []) } };
    if (PHASE === 'prepare' && code === 0) {
      const P = sums.map((x) => x.plan || {}), sum = (k) => Math.round(P.reduce((a, x) => a + (x[k] || 0), 0) * 100) / 100;
      summary.plan = { pieces: sum('pieces'), on_screen: sum('on_screen'), presenter_seconds: sum('presenter_seconds'), generated_seconds: sum('generated_seconds'), estimate_usd: sum('estimate_usd'), estimate_with_rerolls_usd: sum('estimate_with_rerolls_usd'),
        piece_list: sums.flatMap((x) => (x.plan?.piece_list || []).map((p) => ({ ...p, part: x.part }))), cues: sums.flatMap((x) => (x.plan?.cues || []).map((c) => ({ ...c, part: x.part }))),
        long_sentences: sums.flatMap((x) => (x.plan?.long_sentences || []).map((c) => ({ ...c, part: x.part }))), estimate_to_make_usd: sum('estimate_to_make_usd'),
        options: sums.map((x) => ({ part: x.part, ...(x.plan?.options || {}) })), higgsfield_balance_usd: null, higgsfield_balance_note: P.find((x) => x.higgsfield_balance_note)?.higgsfield_balance_note,
        by_presenter: P.reduce((a, x) => { for (const [n, v] of Object.entries(x.by_presenter || {})) a[n] = (a[n] || 0) + v; return a; }, {}), longest_piece: Math.max(0, ...P.map((x) => x.longest_piece || 0)) };
      summary.narration = { duration: Math.round(sums.reduce((a, x) => a + (x.narration?.duration || 0), 0) * 100) / 100, paragraphs: sums.reduce((a, x) => a + (x.narration?.paragraphs || 0), 0), tts_chars: sums.reduce((a, x) => a + (x.narration?.tts_chars || 0), 0) };
      summary.narration_sha = sums.map((x) => x.narration_sha).join('-');
      const list = path.join(L, 'narration-list.txt'); mkdirSync(path.join(L, 'out'), { recursive: true });   // the presenter parts' narration in order, for the owner to hear
      writeFileSync(list, pres.map((p) => `file '${path.join(job.dir, p.dir, 'out', 'narration.mp3')}'\n`).join(''));
      await new Promise((ok) => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(L, 'out', 'narration.mp3')]).on('close', ok));
      const wl = path.join(L, 'work', 'vo'); mkdirSync(wl, { recursive: true });
      writeFileSync(list, pres.map((p) => `file '${path.join(job.dir, p.dir, 'work', 'vo', 'master.wav')}'\n`).join(''));
      await new Promise((ok) => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(wl, 'master.wav')]).on('close', ok));
    }
    if (PHASE !== 'prepare' && code === 0) {
      const files = [];
      for (const p of parts) {
        if (p.kind === 'presenter') { files.push(path.join(job.dir, p.dir, 'out', 'lesson.mp4')); continue; }
        rowSet({ stage: 'render', pct: 90, detail: `waiting for part ${parts.indexOf(p) + 1} (the lesson section's film)` });
        let child = null; const t0 = Date.now();
        for (;;) {   // the deck film of a lesson part: rendered by MVAI's own render queue
          child = E.MV_LOCAL_DIR ? (() => { try { return JSON.parse(readFileSync(path.join(path.dirname(job.dir), p.job, 'state.json'), 'utf8')); } catch { return null; } })()   // local: the job's own file
            : await db.getJob(p.job).catch(() => null);
          const r = Object.values(child?.renders || {}).find((x) => x.file === p.file || x.style === p.style);
          if (r?.status === 'done') break;
          if (r?.status === 'error' || child?.status === 'error') throw new Error(`part ${parts.indexOf(p) + 1} (lesson section, job ${p.job}) failed: ${child?.error || r?.error || 'render error'}`);
          if (Date.now() - t0 > 3600e3) throw new Error(`part ${parts.indexOf(p) + 1} (job ${p.job}): its film was not ready within an hour`);
          await new Promise((ok) => setTimeout(ok, 15000));
        }
        const dst = path.join(L, 'parts', `${parts.indexOf(p) + 1}.mp4`); mkdirSync(path.dirname(dst), { recursive: true });
        if (E.MV_LOCAL_DIR) copyFileSync(path.join(path.dirname(job.dir), p.job, p.file), dst);
        else await store.downloadObject(child.storage.bucket, child.storage.prefix + p.file, dst);
        files.push(dst);
      }
      rowSet({ stage: 'render', pct: 95, detail: `joining ${files.length} parts into one film` });
      const j = await py(['-m', 'academy.mvai_join', path.join(L, 'out', 'lesson.mp4'), ...files], L);
      code = j.code; summary.join = j.summary;
      if (code === 0) { summary.film = 'out/lesson.mp4'; const v = sums.map((x) => x.validate).filter(Boolean);
        summary.validate = { ok: v.every((x) => x.ok), leaks: v.flatMap((x) => x.leaks || []), leak_samples_checked: v.reduce((a, x) => a + (x.leak_samples_checked || 0), 0), edges: v.flatMap((x) => x.edges || []),
          leak_check: v.every((x) => x.leak_check) ? v[0].leak_check : undefined, by_part: v.map((x, i) => ({ part: sums[i].part, ok: x.ok })) };
        summary.audio_offset = sums.map((x) => ({ part: x.part, ...(x.audio_offset || {}) })); }
    }
  }
  await push(true);
  const spent = await db.presenterSpent(JOB).catch(() => null);
  const ok = code === 0 && (PHASE === 'prepare' ? !!summary?.plan : !!summary?.film);
  await rowSet({ state: ok ? 'done' : 'failed', pct: 100, detail: ok ? 'film ready' : `stopped (exit ${code})`, summary, spent_usd: spent ?? summary?.spent_usd ?? 0,
    error: ok ? null : String(summary?.error || summary?.stopped || (summary?.check && !summary.check.ok ? 'graphics check failed: ' + summary.check.errors.join('; ') : '') || `the presenter run ended with exit ${code}`).slice(0, 500) });
  say('done', { ok, exit: code, spent_usd: spent });
  return ok ? 0 : 1;
}
main().then((c) => process.exit(c), async (e) => { say('error', { reason: String(e.message || e).slice(0, 300) }); await rowSet({ state: 'failed', error: String(e.message || e).slice(0, 500) }); process.exit(1); });
