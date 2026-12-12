// store.mjs — durable job files in Google Cloud Storage, one private bucket per person (pattern after atlas-alone).
//   MV_STORAGE=gcs turns it on (default: local disk only).
//   Bucket per person: <MV_BUCKET_PREFIX><first 20 hex of sha256(lower-cased e-mail)> — a hash, never the address.
//   Every bucket: northamerica-northeast1 (files stay in Canada), uniform bucket-level access, public access prevention ENFORCED,
//   no ACLs, no signed URLs, no public bucket URLs, so nobody "with the link" can open a bucket file. The only public access is the app's
//   own share links (/share/<token>, Unclassified finished videos only, 1-30 days), served by the app. Access: the service account (it creates the bucket) and the
//   owner (roles/storage.objectAdmin + legacyBucketReader on that bucket alone, so they can manage their projects in the console).
//   Callers without an e-mail use the shared bucket MV_SHARED_BUCKET (anonymous/). A person's or a service's files never go there: if
//   their bucket can't be created or opened, the job is refused (503) rather than filed where others could read it. MV_SHARED_FALLBACK=1
//   restores the old fallback to the shared bucket's people/<hash>/ folder (only for an emergency).
//   The service runs as its own account (mvai-run), which may create and manage only buckets named MV_BUCKET_PREFIX* (an IAM
//   condition) and the shared bucket; it is not the project's default compute account, which other apps share.
// Processing always happens on local scratch (JOBS_DIR); files are pushed after each stage and pulled back after a restart.
import { Storage } from '@google-cloud/storage';
import { OAuth2Client } from 'google-auth-library';
import crypto from 'node:crypto';
import path from 'node:path';
import { createReadStream, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';

export const enabled = process.env.MV_STORAGE === 'gcs';
const PREFIX = process.env.MV_BUCKET_PREFIX || '';
const SHARED = process.env.MV_SHARED_BUCKET || '';
const LOCATION = process.env.MV_BUCKET_LOCATION || 'northamerica-northeast1';
const PER_USER = process.env.MV_PER_USER_BUCKETS !== '0';
const FALLBACK = process.env.MV_SHARED_FALLBACK === '1';
// credentials: Application Default Credentials (Cloud Run's service account); for local testing MV_GCS_ACCESS_TOKEN=$(gcloud auth print-access-token)
const tokenClient = () => { const c = new OAuth2Client(); c.setCredentials({ access_token: process.env.MV_GCS_ACCESS_TOKEN }); return c; };
const gcs = enabled ? new Storage(process.env.MV_GCS_ACCESS_TOKEN ? { authClient: tokenClient(), projectId: process.env.MV_GCP_PROJECT || undefined } : { projectId: process.env.MV_GCP_PROJECT || undefined }) : null;
const ready = new Map();   // bucket name -> Promise<boolean>
const refused = new Map(); // bucket name -> time of the last permission failure (retry after 10 min)

// the identity this service runs as (Cloud Run: from the metadata server; locally: MV_SERVICE_MEMBER, e.g. user:you@example.org)
let svcMember;
async function serviceMember() {
  if (svcMember !== undefined) return svcMember;
  if (process.env.MV_SERVICE_MEMBER) return (svcMember = process.env.MV_SERVICE_MEMBER);
  try { const r = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/email', { headers: { 'Metadata-Flavor': 'Google' }, signal: AbortSignal.timeout(1500) });
    svcMember = r.ok ? `serviceAccount:${(await r.text()).trim()}` : null; } catch { svcMember = null; }
  return svcMember;
}
export const hash = (s) => crypto.createHash('sha256').update(String(s).trim().toLowerCase()).digest('hex').slice(0, 20);
const isEmail = (s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s || '');

async function ensureBucket(name, email) {
  if (!ready.has(name)) ready.set(name, (async () => {
    const b = gcs.bucket(name);
    // the shared bucket is provisioned once by an admin (deploy notes); only check/harden the per-person buckets we create
    if (name === SHARED) return true;
    const [exists] = await b.exists();
    if (!exists) {  // (a pre-existing bucket is re-hardened below too)
      await gcs.createBucket(name, { location: LOCATION, storageClass: 'STANDARD', iamConfiguration: { uniformBucketLevelAccess: { enabled: true }, publicAccessPrevention: 'enforced' },
        labels: { app: 'motion-video', 'owner-hash': hash(email || name).slice(0, 16) }, softDeletePolicy: { retentionDurationSeconds: 7 * 86400 } });
      console.log(JSON.stringify({ component: 'motion-video', event: 'bucket_created', bucket: name }));
    }
    // access = the service itself + the owner. GCS adds "convenience" bindings (projectViewer/projectEditor read/write every object):
    // strip them so other project members can't read someone's videos. projectOwner stays as documented break-glass access.
    const [policy] = await b.iam.getPolicy({ requestedPolicyVersion: 3 });
    const svc = await serviceMember();
    const want = { 'roles/storage.admin': svc ? [svc] : [], 'roles/storage.objectAdmin': email ? [`user:${email.toLowerCase()}`] : [], 'roles/storage.legacyBucketReader': email ? [`user:${email.toLowerCase()}`] : [] };
    const next = [];
    for (const bind of policy.bindings) {
      if (bind.condition) { next.push(bind); continue; }
      const members = bind.members.filter((m) => !/^projectViewer:|^projectEditor:/.test(m));
      if (members.length) next.push({ role: bind.role, members });
    }
    for (const [role, members] of Object.entries(want)) {
      if (!members.length) continue;
      let bind = next.find((x) => x.role === role && !x.condition); if (!bind) { bind = { role, members: [] }; next.push(bind); }
      for (const m of members) if (!bind.members.includes(m)) bind.members.push(m);
    }
    if (JSON.stringify(next) !== JSON.stringify(policy.bindings)) { policy.bindings = next; await b.iam.setPolicy(policy); }
    return true;
  })().catch((e) => { ready.delete(name); throw e; }));
  return ready.get(name);
}

// where a job's files live: { bucket, prefix, kind: 'personal' | 'shared' }
// a service key's owner ("service:<name>") gets its own private bucket too, readable only by this service (no person is bound to it)
const isService = (s) => /^service:[a-z][a-z0-9-]{2,40}$/.test(s || '');
export async function locate(owner, jobId) {
  if (!enabled) return null;
  // only the service that places new jobs needs these (the workers and jobs get a job's bucket from its record)
  if (!PREFIX || !SHARED) throw Object.assign(new Error('Storage is not configured: MV_STORAGE=gcs needs MV_BUCKET_PREFIX and MV_SHARED_BUCKET (docs/CONFIGURATION.md)'), { status: 503 });
  if (PER_USER && (isEmail(owner) || isService(owner))) {
    const name = PREFIX + hash(owner);
    if (!(Date.now() - (refused.get(name) || 0) < 60e3)) {
      try { await ensureBucket(name, isEmail(owner) ? owner : null); return { bucket: name, prefix: `jobs/${jobId}/`, kind: isService(owner) ? 'service' : 'personal' }; }
      catch (e) { refused.set(name, Date.now()); console.error(JSON.stringify({ component: 'motion-video', severity: 'ERROR', event: 'personal_bucket_unavailable', bucket: name, reason: e.message.slice(0, 200) })); }
    }
    if (!FALLBACK) throw Object.assign(new Error('Your private storage is not available right now, so nothing was made. Try again in a minute; if it keeps happening, tell an MVAI admin.'), { status: 503 });
  }
  await ensureBucket(SHARED, null);
  const folder = isEmail(owner) || isService(owner) ? `people/${hash(owner)}` : 'anonymous';
  return { bucket: SHARED, prefix: `${folder}/jobs/${jobId}/`, kind: 'shared' };
}

const SKIP = (rel) => /\.parts\//.test(rel) || /\.live\.jpg$/.test(rel) || /\.tmp$/.test(rel) || /\.part$/.test(rel) || rel.startsWith('audio/parts/');   // .part: a download in progress
function walk(dir, base = dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, f.name); if (f.isSymbolicLink()) continue; if (f.isDirectory()) walk(p, base, out); else if (f.isFile()) out.push(path.relative(base, p)); }   // links: HyperFrames leaves one to a folder in a film project
  return out;
}
const pushed = new Map();  // `${job}/${rel}` -> mtimeMs|size
// upload every changed file of the job dir (or just `only`)
export async function push(job, only = null) {
  if (!enabled || !job.storage) return 0;
  const b = gcs.bucket(job.storage.bucket); let n = 0;
  for (const rel of (only || walk(job.dir))) {
    if (SKIP(rel)) continue;
    const abs = path.join(job.dir, rel); if (!existsSync(abs)) continue;
    const st = statSync(abs), sig = `${st.mtimeMs}|${st.size}`, key = `${job.id}/${rel}`;
    if (pushed.get(key) === sig) continue;
    if (!st.isFile()) continue;
    await new Promise((ok, no) => createReadStream(abs).on('error', no).pipe(b.file(job.storage.prefix + rel).createWriteStream({ resumable: st.size > 8e6, metadata: { cacheControl: 'no-store' } })).on('finish', ok).on('error', no));
    pushed.set(key, sig); n++;
  }
  return n;
}
// download a job's files into its local dir (all, or only paths starting with one of `prefixes`)
export async function pull(job, prefixes = null) {
  if (!enabled || !job.storage) return 0;
  const b = gcs.bucket(job.storage.bucket);
  const [files] = await b.getFiles({ prefix: job.storage.prefix }); let n = 0;
  for (const f of files) {
    const rel = f.name.slice(job.storage.prefix.length); if (!rel || (prefixes && !prefixes.some((p) => rel.startsWith(p)))) continue;
    const abs = path.join(job.dir, rel); if (existsSync(abs)) continue;
    mkdirSync(path.dirname(abs), { recursive: true }); await f.download({ destination: abs }); n++;
    const st = statSync(abs); pushed.set(`${job.id}/${rel}`, `${st.mtimeMs}|${st.size}`);
  }
  return n;
}
export async function pullFile(job, rel) {
  if (!enabled || !job.storage) return false;
  const f = gcs.bucket(job.storage.bucket).file(job.storage.prefix + rel); const [ok] = await f.exists(); if (!ok) return false;
  const abs = path.join(job.dir, rel); mkdirSync(path.dirname(abs), { recursive: true }); await f.download({ destination: abs }); return true;
}
// a job file's size and update time in the bucket, or null when it is not there
export async function stat(job, rel) {
  if (!enabled || !job.storage) return null;
  try { const [m] = await gcs.bucket(job.storage.bucket).file(job.storage.prefix + rel).getMetadata(); return { size: +m.size, updated: m.updated, etag: m.etag }; }
  catch (e) { if (e.code === 404) return null; throw e; }
}
// read a job file (or a byte range of it) straight from the bucket: big files are streamed to the caller, never copied to the local
// scratch, which on Cloud Run lives in the container's memory
export const readStream = (job, rel, range = null) => gcs.bucket(job.storage.bucket).file(job.storage.prefix + rel).createReadStream({ ...(range || {}), validation: false });
export async function remove(job) {
  if (!enabled || !job.storage) return;
  await gcs.bucket(job.storage.bucket).deleteFiles({ prefix: job.storage.prefix, force: true }).catch(() => {});
}
export const consoleUrl = (st) => st ? `https://console.cloud.google.com/storage/browser/${st.bucket}/${st.prefix}` : null;

// used by cloud renders: fetch one object (a rendered slice) and delete a scratch prefix
export async function downloadObject(bucket, name, dest) { mkdirSync(path.dirname(dest), { recursive: true }); await gcs.bucket(bucket).file(name).download({ destination: dest }); }
export async function removePrefix(bucket, prefix) { await gcs.bucket(bucket).deleteFiles({ prefix, force: true }); }
