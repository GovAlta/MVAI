# env.sh: the deployment settings every deploy script uses. Sourced, not run.
# One checkout per project: its deploy/local.env names the project, and the guide writes DBIP and TAG into it.
# They come from deploy/local.env only (not committed; copy deploy/local.env.example, docs/INSTALL-GOA.md section 0).
# There are no defaults for where to deploy: a script stops before it touches anything unless PROJECT, SERVICE, AR and CONNECTOR are set.
# deploy/local.env, when it exists, is the only source: a setting it lacks is not taken from your shell (a SHELL session has its own
# ENT_TOOLS_URL, for example), so a deleted line stops the block instead of deploying another environment's value
_settings="PROJECT REGION SERVICE AR CONNECTOR NETWORK BASE IAM_ACCOUNT ELEVEN_SECRET HF_SECRET BUCKET_PREFIX SHARED_BUCKET ADMINS ENT_TOOLS_URL
  BILLING_ACCOUNT GATEWAY_SA APP_URL GATEWAY_DOMAIN GATEWAY_PRINCIPALS DBIP TAG RUN_SA"
_le="$(dirname "${BASH_SOURCE[0]}")/local.env"
if [ -f "$_le" ]; then
  # a file saved with Windows line endings would put a carriage return at the end of every value
  if grep -q $'\r' "$_le"; then echo "deploy/local.env has Windows line endings: run  sed -i 's/\r\$//' deploy/local.env" >&2; return 1 2>/dev/null || exit 1; fi
  unset $_settings; source "$_le"
else
  echo "no deploy/local.env: copy deploy/local.env.example to it and fill it in (docs/INSTALL-GOA.md section 0)" >&2; return 1 2>/dev/null || exit 1
fi; unset _le
for _v in PROJECT REGION SERVICE AR CONNECTOR NETWORK BASE BUCKET_PREFIX SHARED_BUCKET ADMINS ENT_TOOLS_URL BILLING_ACCOUNT; do
  case "${!_v:-}" in *"<"*) echo "deploy/local.env: fill in $_v (it still holds a <placeholder>)" >&2; return 1 2>/dev/null || exit 1;; esac
done; unset _v
: "${PROJECT:?set PROJECT (docs/INSTALL-GOA.md section 0)}" "${REGION:?set REGION}" "${SERVICE:?set SERVICE}" "${AR:?set AR (the Artifact Registry repository)}" "${CONNECTOR:?set CONNECTOR}"
# the runtime account's Storage Admin grant is limited to buckets with this prefix: empty, it would cover every bucket in the project
: "${BUCKET_PREFIX:?set BUCKET_PREFIX}"
# every gcloud call made after this, in the scripts and in the guide's blocks, acts on $PROJECT whatever gcloud's default project is
export CLOUDSDK_CORE_PROJECT=$PROJECT
# settings that would act on the wrong thing
case "$SERVICE" in mv-worker|mv-render|mv-presenter) echo "SERVICE cannot be $SERVICE (MVAI's own worker and job names)" >&2; return 1 2>/dev/null || exit 1;; esac
[[ $BUCKET_PREFIX =~ ^[a-z0-9][a-z0-9._-]{5,}-$ ]] || { echo "BUCKET_PREFIX: at least 6 characters, ending in - (the runtime account manages every bucket starting with it)" >&2; return 1 2>/dev/null || exit 1; }
if [ -n "${ADMINS:-}" ] && ! [[ $ADMINS =~ ^[^@,\ ]+@[^@,\ ]+(,[^@,\ ]+@[^@,\ ]+)*$ ]]; then echo "ADMINS: e-mail addresses separated by commas, no spaces" >&2; return 1 2>/dev/null || exit 1; fi
# the images go to this project's registry, nowhere else
case "$AR" in *-docker.pkg.dev/"$PROJECT"/*) ;; *) echo "AR ($AR) is not a registry in $PROJECT" >&2; return 1 2>/dev/null || exit 1;; esac
# this install's files in your home: named after the project, so two installs never share one
MVF=~/.mvai-$PROJECT
export PROJECT REGION SERVICE AR CONNECTOR
RUN_SA=${RUN_SA:-mvai-run@${PROJECT}.iam.gserviceaccount.com}
# the account that makes the IAM grants on the worker and the jobs (empty: gcloud's active account)
IAM_ACCOUNT=${IAM_ACCOUNT:-}
# Secret Manager secrets: the fallback ElevenLabs key and the Higgsfield key. Both must be set; set one empty to attach none.
: "${ELEVEN_SECRET?set ELEVEN_SECRET (empty for none)}" "${HF_SECRET?set HF_SECRET (empty for none)}"
# the IAM member that makes the grants: IAM_ACCOUNT, or gcloud's active account (a person or a service account)
me_member() { local a=${IAM_ACCOUNT:-$(gcloud config get-value account 2>/dev/null)}; test -n "$a" || { echo "no signed-in account: run  gcloud auth login  first" >&2; return 1; }
  case "$a" in *.gserviceaccount.com) echo "serviceAccount:$a";; *) echo "user:$a";; esac; }
iam_account() { [ -n "$IAM_ACCOUNT" ] && echo "--account=$IAM_ACCOUNT" || true; }
eleven_secret() { [ -n "$ELEVEN_SECRET" ] && echo "ELEVENLABS_API_KEY=${ELEVEN_SECRET}:latest" || true; }
# the web service's plain env vars as a gcloud --env-vars-file (mode 600), minus the names given, plus KEY=VALUE pairs
web_env_file() {   # web_env_file <file> "<drop names>" KEY=VALUE...
  local f=$1 drop=$2; shift 2
  gcloud run services describe "$SERVICE" --region "$REGION" --project "$PROJECT" --format=json | DROP="$drop" python3 -c '
import json, os, sys
c = json.load(sys.stdin)["spec"]["template"]["spec"]["containers"][0]
drop = set(os.environ["DROP"].split())
env = {e["name"]: e["value"] for e in c.get("env", []) if "value" in e and e["name"] not in drop}
env.update(dict(a.split("=", 1) for a in sys.argv[1:]))
print("\n".join(f"{k}: {json.dumps(v)}" for k, v in env.items()))' "$@" > "$f"
}
# a file holding "Authorization: Bearer <token>" (mode 600) for curl -H @file, so the token is never on a command line; the caller removes it
token_header() {   # token_header [identity|access]
  local f t; t=$(gcloud auth "print-${1:-identity}-token") && test -n "$t" || { echo "no token from gcloud: run  gcloud auth login  first" >&2; return 1; }
  f=$(mktemp); chmod 600 "$f"; printf 'Authorization: Bearer %s\n' "$t" > "$f"; echo "$f"
}
# sections 1 to 5 of the guide are for a new install: they stop when MVAI already runs anywhere in $PROJECT (a re-run there would
# redeploy over it, and the recovery block would delete its database user). Only a clear answer counts: if a lookup fails (no
# permission, an expired sign-in), the block stops too.
not_installed() {
  local on found
  on=$(gcloud services list --enabled --filter config.name=run.googleapis.com --format 'value(config.name)') ||
    { echo "cannot tell whether MVAI runs in $PROJECT (gcloud services list failed): fix that first" >&2; return 1; }
  [ -n "$on" ] || return 0   # Cloud Run is not even enabled: nothing runs there
  # a service is MVAI by its name, its app=mvai label, or its settings (MV_STORAGE: whatever it is called); only names are read
  found=$(gcloud run services list --format json | S="$SERVICE" python3 -c '
import json, os, sys
for s in json.load(sys.stdin):
    m = s.get("metadata", {}); c = (s.get("spec", {}).get("template", {}).get("spec", {}).get("containers") or [{}])[0]
    if m.get("name") in (os.environ["S"], "mv-worker") or (m.get("labels") or {}).get("app") == "mvai" or \
       any(e.get("name") == "MV_STORAGE" for e in c.get("env") or []): print(m.get("name"))') ||
    { echo "cannot tell whether MVAI runs in $PROJECT (gcloud run services list failed): fix that first" >&2; return 1; }
  if [ -n "$found" ]; then
    echo "MVAI already runs in $PROJECT ($(echo $found)): this block is for a new install only. Installing, with the first block of section 5 done: run its second block (after a failed first deploy: the recovery block in section 5). For new code: deploy/republish.sh" >&2
    return 1; fi; }
