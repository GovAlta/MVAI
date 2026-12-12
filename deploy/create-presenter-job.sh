#!/usr/bin/env bash
# create-presenter-job.sh — create (or reconfigure) the Cloud Run Job `mv-presenter`: the paid phase of an Academy presenter lesson
# (app/presenter-worker.mjs: lip-sync with the four gates, stitching, the 1080p60 HyperFrames render, validation), one task per approved run.
# The web service's settings; runs as mvai-run; the Higgsfield key comes from Secret Manager (mvai-higgsfield-key) by
# reference and is never printed. The web service starts executions with per-run env (MV_JOB_ID, MV_PRES_RUN, MV_PRES_BUDGET_USD).
# No retries: a run that dies is resumed by approving again, and the ledger (mv_presenter_ledger) makes sure nothing is paid twice.
#   deploy/create-presenter-job.sh [CPU=8] [MEMORY=32Gi]
set -euo pipefail; cd "$(dirname "$0")/.."
source deploy/env.sh
JOB=mv-presenter; CPU=${1:-8}; MEM=${2:-32Gi}
: "${HF_SECRET:?HF_SECRET is empty: the presenter job needs the Higgsfield key (docs/INSTALL-GOA.md section 3)}"
# its own image (Dockerfile.presenter: the bundle's environment), built from this commit
IMAGE="${AR}/mv-presenter:$(git rev-parse --short HEAD)"
docker image inspect "$IMAGE" >/dev/null 2>&1 || docker build --network host -f Dockerfile.presenter -t "$IMAGE" .
docker push "$IMAGE" | tail -1
ENVF=$(mktemp); trap 'rm -f "$ENVF"' EXIT; chmod 600 "$ENVF"
# the web service's settings, minus what the presenter image sets itself
web_env_file "$ENVF" "MV_WORKER_URL PYTHON HF_HOME PORT MAX_RENDERS RENDER_WORKERS" MV_ROLE=presenter JOBS_DIR=/tmp/jobs
gcloud run jobs deploy "$JOB" --image "$IMAGE" --region "$REGION" --project "$PROJECT" --service-account "$RUN_SA" \
  --tasks 1 --max-retries 0 --task-timeout 6h --cpu "$CPU" --memory "$MEM" \
  --execution-environment gen2 --vpc-connector "$CONNECTOR" --vpc-egress private-ranges-only \
  --env-vars-file "$ENVF" \
  --set-secrets "HF_KEY=${HF_SECRET}:latest${ELEVEN_SECRET:+,$(eleven_secret)}" \
  --labels app=motion-video,role=presenter --quiet 2>&1 | grep -E "Job|Done|ERROR|created|updated"
# the web service (mvai-run) starts executions of it, as it does for mv-render
gcloud run jobs add-iam-policy-binding "$JOB" --region "$REGION" --project "$PROJECT" --member "serviceAccount:$RUN_SA" --role roles/run.developer $(iam_account) --quiet >/dev/null
echo "presenter job: $JOB ($CPU vCPU / $MEM, 6 h, no retries)"
