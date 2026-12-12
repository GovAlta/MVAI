// db.mjs — Postgres index of jobs + append-only event log (per user), and API keys (for when keys are switched on).
// DATABASE_URL (publish-app --database injects it; SHELL sessions have one). Without it, everything falls back to state.json files.
import pg from 'pg';
import crypto from 'node:crypto';

const URL = process.env.DATABASE_URL;
const pool = URL ? new pg.Pool({ connectionString: URL, max: 6, idleTimeoutMillis: 30000 }) : null;
// an idle connection the network or Cloud SQL drops (ECONNRESET) is an 'error' on the pool: without a listener Node exits the process
// (2026-10-30 19:26 and 2026-10-31 10:59). Log it; the pool opens a new connection on the next query.
pool?.on('error', (e) => console.error(JSON.stringify({ severity: 'WARNING', component: 'motion-video', event: 'db_idle_client_error', code: e.code || null, reason: String(e.message).slice(0, 200) })));
export const enabled = !!pool;
const q = (sql, args) => pool.query(sql, args);

export async function init({ schema = true } = {}) {   // schema: false for a build worker (the web service owns the tables; many workers start at once)
  if (!pool) return false;
  if (!schema) { await q('select 1'); return true; }
  await q(`create table if not exists mv_jobs (
    id text primary key, owner text not null, created timestamptz not null, updated timestamptz not null default now(),
    mode text, name text, status text, state jsonb not null, storage jsonb)`);
  await q(`create index if not exists mv_jobs_owner on mv_jobs (owner, created desc)`);
  await q(`create table if not exists mv_events (
    id bigserial primary key, ts timestamptz not null default now(), job_id text, owner text, actor text, via text, type text not null, data jsonb)`);
  await q(`create index if not exists mv_events_job on mv_events (job_id, id)`);
  await q(`create index if not exists mv_events_owner on mv_events (owner, ts desc)`);
  // cloud renders: one row per Cloud Run task (progress, latest preview frame), keyframe samples, written by app/render-worker.mjs
  await q(`create table if not exists mv_render_tasks (
    render_id text not null, task int not null, state text not null, a int, b int, done int default 0, total int default 0, fps real default 0,
    playhead real, seg text, error text, preview bytea, preview_t real, updated timestamptz not null default now(), primary key (render_id, task))`);
  await q(`create table if not exists mv_render_samples (render_id text not null, t real not null, jpg bytea not null, primary key (render_id, t))`);
  await q(`create table if not exists mv_api_keys (
    key_hash text primary key, name text not null, owner text not null, created timestamptz not null default now(), revoked timestamptz)`);
  await q(`create table if not exists mv_shares (token text primary key, job_id text not null, style text, owner text not null,
    created timestamptz not null default now(), expires timestamptz not null, revoked timestamptz, views int not null default 0)`);
  await q(`create table if not exists mv_feedback (id bigserial primary key, ts timestamptz not null default now(), owner text not null, via text,
    kind text not null default 'comment', message text not null, job_id text, page text, build text, agent text, status text not null default 'new')`);
  // Academy presenter lessons (presenter/): one row per paid run (progress, written by app/presenter-worker.mjs), and the Higgsfield ledger,
  // one row per request, written before the run waits for it, so a restarted run resumes a request it already paid for instead of paying twice
  await q(`create table if not exists mv_presenter_runs (job_id text not null, run text not null, state text not null, stage text, pct real, detail text,
    spent_usd real default 0, budget_usd real, summary jsonb, error text, started timestamptz not null default now(), updated timestamptz not null default now(), primary key (job_id, run))`);
  await q(`create table if not exists mv_presenter_ledger (request_id text primary key, job_id text not null, tag text, model text, est_usd real, status text,
    submitted text, row jsonb, updated timestamptz not null default now())`);
  await q(`create index if not exists mv_presenter_ledger_job on mv_presenter_ledger (job_id)`);
  // key kind ('person': videos go to the creator's bucket; 'service': a named service with its own bucket), display prefix, audit
  for (const col of ['kind text not null default \'person\'', 'prefix text', 'created_by text', 'last_used timestamptz', 'delegate boolean not null default false'])
    await q(`alter table mv_api_keys add column if not exists ${col}`);
  return true;
}

// state without the bulky log tail; the log lives in mv_events
const slim = (job) => { const { dir, log, ...s } = job; return s; };
const pending = new Map();
// a build worker writes only while the record still names its lease (compare-and-set): a worker whose job was handed to another can never
// overwrite the newer record. onLost is called when the lease is gone.
const UPSERT = `insert into mv_jobs (id, owner, created, updated, mode, name, status, state, storage) values ($1,$2,to_timestamp($3/1000.0),now(),$4,$5,$6,$7,$8)
       on conflict (id) do update set updated = now(), mode = $4, name = $5, status = $6, state = $7, storage = $8`;
const LEASED = `update mv_jobs set updated = now(), mode = $4, name = $5, status = $6, state = $7, storage = $8 where id = $1 and owner = $2 and to_timestamp($3/1000.0) is not null and state->'remote'->>'lease' = $9`;
const args = (job) => [job.id, job.owner || 'anonymous', job.created, job.mode, job.name, job.status, slim(job), job.storage || null];
async function write(job, lease, onLost) {
  if (!lease) return q(UPSERT, args(job));
  const r = await q(LEASED, [...args(job), lease]); if (!r.rowCount && onLost) onLost();
}
// write the record now, not debounced: the hand-over between the web service and a build worker needs it in the database before going on
export async function saveJobNow(job, { lease = null, onLost = null } = {}) {
  if (!pool) return;
  clearTimeout(pending.get(job.id)); pending.delete(job.id);
  await write(job, lease, onLost);
}
export function saveJob(job, { lease = null, onLost = null } = {}) {          // debounced upsert (stage updates arrive in bursts)
  if (!pool) return;
  clearTimeout(pending.get(job.id));
  pending.set(job.id, setTimeout(() => {
    pending.delete(job.id);
    write(job, lease, onLost).catch((e) => console.error('db saveJob', e.message));
  }, 400));
}
// hand-overs the web service has not closed (a build worker's lease is still on the record)
export async function handedOver() { if (!pool) return []; return (await q(`select state, storage from mv_jobs where state ? 'remote'`)).rows.map((r) => ({ ...r.state, storage: r.storage || r.state.storage })); }
export async function flush() { for (const [id, t] of pending) { clearTimeout(t); pending.delete(id); } }

export function event(job, type, data = {}, actor = null, via = null) {
  const row = { job: job?.id || null, owner: job?.owner || actor || 'anonymous', actor: actor || job?.owner || 'anonymous', via, type, data };
  console.log(JSON.stringify({ severity: type.endsWith('error') ? 'ERROR' : 'INFO', component: 'motion-video', user: row.actor, owner: row.owner, job: row.job, event: type, ...data }));
  if (!pool) return;
  q(`insert into mv_events (job_id, owner, actor, via, type, data) values ($1,$2,$3,$4,$5,$6)`, [row.job, row.owner, row.actor, via, type, data]).catch((e) => console.error('db event', e.message));
}

export async function listJobs(owner, { all = false, limit = 50, key = null, project = null, agent = null } = {}) {   // key: only jobs made with that API key (name or mvk_ prefix); project, agent: job.atlas
  if (!pool) return null;
  const args = [limit], where = [], arg = (v) => (args.push(v), `$${args.length}`);
  if (!all) where.push(`owner = ${arg(owner)}`);
  if (key) { const k = arg(key); where.push(`(state->'api_key'->>'name' = ${k} or state->'api_key'->>'prefix' = ${k})`); }
  if (project) where.push(`state->'atlas'->>'project' = ${arg(project)}`);
  if (agent) where.push(`state->'atlas'->>'agent' = ${arg(agent)}`);
  const r = await q(`select state from mv_jobs${where.length ? ' where ' + where.join(' and ') : ''} order by created desc limit $1`, args);
  return r.rows.map((x) => x.state);
}
export async function getJob(id) { if (!pool) return null; const r = await q(`select state, storage from mv_jobs where id = $1`, [id]); return r.rows[0] ? { ...r.rows[0].state, storage: r.rows[0].storage || r.rows[0].state.storage } : null; }
export async function unfinished() {
  if (!pool) return [];
  const r = await q(`select state from mv_jobs where status = 'analysing' or state->'renders' @? '$.* ? (@.status == "queued" || @.status == "rendering" || @.status == "packaging")'
    or state->'presenter'->>'state' in ('queued', 'running') order by created`);   // presenter: a paid run the web service follows
  return r.rows.map((x) => x.state);
}
export async function events(jobId, limit = 500) { if (!pool) return []; return (await q(`select ts, actor, via, type, data from mv_events where job_id = $1 order by id desc limit $2`, [jobId, limit])).rows.reverse(); }
export async function userEvents(owner, limit = 200) { if (!pool) return []; return (await q(`select ts, job_id, via, type, data from mv_events where owner = $1 order by id desc limit $2`, [owner, limit])).rows; }
export async function deleteJob(id) { if (pool) await q(`delete from mv_jobs where id = $1`, [id]); }

// API keys (always checked; a bad key is 401 whatever MV_REQUIRE_KEY says): only a SHA-256 of each key is stored
export const hashKey = (k) => crypto.createHash('sha256').update(String(k)).digest('hex');
export async function keyOwner(key) {
  if (!pool || !key) return null;
  const h = hashKey(key), r = await q(`select owner, name, kind, prefix, delegate from mv_api_keys where key_hash = $1 and revoked is null`, [h]);
  if (r.rows[0]) touchKey(h);
  return r.rows[0] || null;
}
const touched = new Map();   // key hash -> last write (last_used is written at most once a minute per key)
function touchKey(h) { const t = Date.now(); if (t - (touched.get(h) || 0) < 60e3) return; touched.set(h, t); q(`update mv_api_keys set last_used = now() where key_hash = $1`, [h]).catch(() => {}); }
// a new key: shown once to its creator, stored only as a SHA-256 hash; `prefix` (the first 12 characters) identifies it in lists
export async function createKey(owner, name, { kind = 'person', createdBy = owner, delegate = false } = {}) {
  const key = 'mvk_' + crypto.randomBytes(24).toString('base64url'), prefix = key.slice(0, 12);
  await q(`insert into mv_api_keys (key_hash, name, owner, kind, prefix, created_by, delegate) values ($1,$2,$3,$4,$5,$6,$7)`, [hashKey(key), name, owner, kind, prefix, createdBy, !!delegate]);
  return { key, prefix };
}
export async function listKeys(owner, { all = false } = {}) {
  if (!pool) return [];
  const r = await q(`select name, owner, kind, prefix, created_by, delegate, extract(epoch from created) * 1000 as created, extract(epoch from last_used) * 1000 as last_used, extract(epoch from revoked) * 1000 as revoked
    from mv_api_keys where ${all ? 'true' : '(owner = $1 or created_by = $1)'} order by created desc`, all ? [] : [owner]);
  return r.rows.map((k) => ({ ...k, created: k.created && Math.round(k.created), last_used: k.last_used && Math.round(k.last_used), revoked: k.revoked && Math.round(k.revoked) }));
}
// revoke by prefix; a person may revoke keys they own or created, an admin any key
export async function revokeKey(prefix, owner, { all = false } = {}) {
  if (!pool) return 0;
  const r = await q(`update mv_api_keys set revoked = now() where prefix = $1 and revoked is null ${all ? '' : 'and (owner = $2 or created_by = $2)'}`, all ? [prefix] : [prefix, owner]);
  return r.rowCount;
}

// ---------- cloud render progress (read by the service, written by render-worker.mjs) ----------
export async function renderTasks(renderId) { if (!pool) return []; return (await q(`select task, state, a, b, done, total, fps, playhead, seg, error, preview_t, extract(epoch from updated) as updated from mv_render_tasks where render_id = $1 order by task`, [renderId])).rows; }
export async function renderPreview(renderId) { if (!pool) return null; const r = await q(`select preview, preview_t from mv_render_tasks where render_id = $1 and preview is not null order by updated desc limit 1`, [renderId]); return r.rows[0] || null; }
export async function renderSamples(renderId, have = []) { if (!pool) return []; return (await q(`select t, jpg from mv_render_samples where render_id = $1 and not (t = any($2::real[]))`, [renderId, have])).rows; }
export async function renderCleanup(renderId) { if (!pool) return; await q(`delete from mv_render_samples where render_id = $1`, [renderId]); await q(`update mv_render_tasks set preview = null where render_id = $1`, [renderId]); }

// ---------- video library: finished videos published to a collection (state.library = {collection, title, ...}) ----------
export async function libraryJobs(collection = null, limit = 500, owner = null) {   // owner: only that person's videos (null = everyone's, admins)
  if (!pool) return null;
  const r = await q(`select state from mv_jobs where state ? 'library' and ($1::text is null or state->'library'->>'collection' = $1) and ($3::text is null or owner = $3) order by updated desc limit $2`, [collection, limit, owner]);
  return r.rows.map((x) => x.state);
}

// usage limits: estimated spend (USD) recorded as `usage` events; today = the Edmonton calendar day
export async function spendToday(owner) {
  if (!pool) return 0;
  const r = await q(`select coalesce(sum((data->>'usd')::float8), 0) as usd from mv_events where type = 'usage' and owner = $1
    and ts >= (date_trunc('day', now() at time zone 'America/Edmonton') at time zone 'America/Edmonton')`, [owner]);
  return Number(r.rows[0]?.usd || 0);
}

// feedback from testers (the app's Send feedback, POST /api/v1/feedback, MCP send_feedback)
export async function addFeedback(f) {
  if (!pool) return null;
  const r = await q(`insert into mv_feedback (owner, via, kind, message, job_id, page, build, agent) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id, ts`,
    [f.owner, f.via || null, f.kind || 'comment', f.message, f.job_id || null, f.page || null, f.build || null, f.agent || null]);
  return r.rows[0];
}
export async function listFeedback({ owner = null, limit = 200 } = {}) {
  if (!pool) return [];
  const r = await q(`select id, ts, owner, via, kind, message, job_id, page, build, agent, status from mv_feedback where ($1::text is null or owner = $1) order by id desc limit $2`, [owner, limit]);
  return r.rows;
}
export async function setFeedbackStatus(id, status) { if (!pool) return 0; return (await q(`update mv_feedback set status = $2 where id = $1`, [id, status])).rowCount; }

// batches: jobs that share state.batch.name (per owner), and the estimated spend per job
export async function batchJobs(owner, name, { all = false } = {}) {
  if (!pool) return null;
  const r = await q(`select state from mv_jobs where state->'batch'->>'name' = $1 ${all ? '' : 'and owner = $2'} order by created asc limit 1000`, all ? [name] : [name, owner]);
  return r.rows.map((x) => x.state);
}
export async function batches(owner, { all = false } = {}) {
  if (!pool) return [];
  const r = await q(`select state->'batch'->>'name' as name, count(*)::int as videos, min(created) as first, max(created) as last from mv_jobs
    where state ? 'batch' ${all ? '' : 'and owner = $1'} group by 1 order by max(created) desc limit 200`, all ? [] : [owner]);
  return r.rows;
}
export async function jobSpend(ids) {
  if (!pool || !ids.length) return {};
  const r = await q(`select job_id, coalesce(sum((data->>'usd')::float8), 0) as usd from mv_events where type = 'usage' and job_id = any($1) group by job_id`, [ids]);
  return Object.fromEntries(r.rows.map((x) => [x.job_id, Number(x.usd)]));
}

// share links: a random token that lets anyone with the link watch one finished video until it expires (or is revoked)
export async function addShare(sh) { if (!pool) return null; await q(`insert into mv_shares (token, job_id, style, owner, expires) values ($1,$2,$3,$4,$5)`, [sh.token, sh.job_id, sh.style || null, sh.owner, sh.expires]); return sh; }
export async function getShare(token) {
  if (!pool) return null;
  const r = await q(`select token, job_id, style, owner, created, expires, revoked, views from mv_shares where token = $1`, [token]); return r.rows[0] || null;
}
export async function shareViewed(token) { if (pool) q(`update mv_shares set views = views + 1 where token = $1`, [token]).catch(() => {}); }
export async function listShares(jobId) {
  if (!pool) return [];
  return (await q(`select token, style, created, expires, revoked, views from mv_shares where job_id = $1 order by created desc`, [jobId])).rows;
}
export async function revokeShare(token, owner, { all = false } = {}) {
  if (!pool) return 0;
  return (await q(`update mv_shares set revoked = now() where token = $1 and revoked is null ${all ? '' : 'and owner = $2'}`, all ? [token] : [token, owner])).rowCount;
}

// ---------- Academy presenter runs and the Higgsfield ledger ----------
export async function presenterRun(jobId, run) { if (!pool) return null; return (await q(`select *, extract(epoch from updated) as updated_s from mv_presenter_runs where job_id = $1 and run = $2`, [jobId, run])).rows[0] || null; }
export async function presenterRunSet(jobId, run, set) {
  if (!pool) return; const cols = Object.keys(set), vals = Object.values(set).map((v) => (v && typeof v === 'object' ? JSON.stringify(v) : v));
  // progress without a state: a plain update (an upsert without state is refused before its conflict clause: state is not null)
  if (!('state' in set)) return q(`update mv_presenter_runs set ${cols.map((c, i) => `${c} = $${i + 3}`).join(', ')}, updated = now() where job_id = $1 and run = $2`, [jobId, run, ...vals]);
  await q(`insert into mv_presenter_runs (job_id, run, ${cols.join(', ')}, updated) values ($1, $2, ${cols.map((_, i) => `$${i + 3}`).join(', ')}, now())
    on conflict (job_id, run) do update set ${cols.map((c, i) => `${c} = $${i + 3}`).join(', ')}, updated = now()`, [jobId, run, ...vals]);
}
export async function presenterLedger(jobId) { if (!pool) return []; return (await q(`select row from mv_presenter_ledger where job_id = $1 order by updated`, [jobId])).rows.map((r) => r.row); }
export async function presenterLedgerAdd(jobId, row) {   // the merged state of one request (submitted, then completed / failed)
  if (!pool || !row?.request_id) return;
  await q(`insert into mv_presenter_ledger (request_id, job_id, tag, model, est_usd, status, submitted, row, updated) values ($1,$2,$3,$4,$5,$6,$7,$8,now())
    on conflict (request_id) do update set status = coalesce($6, mv_presenter_ledger.status), row = mv_presenter_ledger.row || $8, updated = now()`,
    [row.request_id, jobId, row.tag || null, row.model || null, row.est_usd ?? null, row.status || null, row.t || null, JSON.stringify(row)]);
}
export async function presenterSpent(jobId) {
  if (!pool) return 0; const r = await q(`select coalesce(sum(est_usd), 0) as usd from mv_presenter_ledger where job_id = $1 and coalesce(status, 'submitted') not in ('failed', 'canceled', 'nsfw')`, [jobId]);
  return Number(r.rows[0].usd) || 0;
}
