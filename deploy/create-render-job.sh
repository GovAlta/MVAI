#!/usr/bin/env bash
# create-render-job.sh — create (or reconfigure) the Cloud Run Job `mv-render`: one task renders one time slice of a film
# (app/render-worker.mjs). Same image as the web service; runs as the runtime account, which the web service also uses to start it.
# The settings are the live job's: 2 vCPU / 4 GiB a task, up to 200 in parallel, 1 retry, 1 h. republish.sh keeps its image current.
#   deploy/create-render-job.sh [PARALLELISM=200] [CPU=2] [MEMORY=4Gi]
set -euo pipefail; cd "$(dirname "$0")/.."
source deploy/env.sh
JOB=mv-render; PAR=${1:-200}; CPU=${2:-2}; MEM=${3:-4Gi}
IMAGE=$(gcloud run services describe "$SERVICE" --region "$REGION" --project "$PROJECT" --format='value(spec.template.spec.containers[0].image)')
ENVF=$(mktemp); trap 'rm -f "$ENVF"' EXIT; chmod 600 "$ENVF"
# only what a render task needs from the web service: the database and Ent Tools; per-film settings come as execution overrides
web_env_file "$ENVF" "" MV_WORKERS=2 MV_GCP_PROJECT="$PROJECT"
python3 - "$ENVF" <<'PY'
import re, sys
keep = re.compile(r'^(DATABASE_URL|DB_[A-Z]+|ENT_TOOLS_[A-Z_]+|MV_WORKERS|MV_GCP_PROJECT|NODE_EXTRA_CA_CERTS):')
p = sys.argv[1]; lines = [l for l in open(p) if keep.match(l)]; open(p, 'w').writelines(lines)
PY
gcloud run jobs deploy "$JOB" --image "$IMAGE" --region "$REGION" --project "$PROJECT" --service-account "$RUN_SA" \
  --command node --args app/render-worker.mjs --tasks 1 --parallelism "$PAR" --max-retries 1 --task-timeout 1h --cpu "$CPU" --memory "$MEM" \
  --execution-environment gen2 --vpc-connector "$CONNECTOR" --vpc-egress private-ranges-only \
  --env-vars-file "$ENVF" --labels app=motion-video,role=render --quiet 2>&1 | grep -E "Job|Done|ERROR|created|updated"
gcloud run jobs add-iam-policy-binding "$JOB" --region "$REGION" --project "$PROJECT" --member "serviceAccount:$RUN_SA" --role roles/run.developer $(iam_account) --quiet >/dev/null
gcloud run services update "$SERVICE" --region "$REGION" --project "$PROJECT" --update-env-vars "MV_RENDER_BACKEND=cloudrun,MV_RENDER_JOB=$JOB,MV_CLOUD_MAX_TASKS=$PAR" --quiet 2>&1 | grep -E "revision|Done|ERROR"
echo "render job: $JOB (up to $PAR tasks x $CPU vCPU / $MEM)"
