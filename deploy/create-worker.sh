#!/usr/bin/env bash
# create-worker.sh — create (or reconfigure) the build-worker pool `mv-worker` from the web service's own image and settings (docs/WORKERS.md).
# One container per job (concurrency 1), none when idle (min 0), up to MAX at once; runs as mvai-run; only mvai-run may call it.
# Then points the web service at it (MV_WORKER_URL). Run again to change the size; republish.sh keeps its image current.
#   deploy/create-worker.sh [MAX=20] [CPU=4] [MEMORY=8Gi]
set -euo pipefail; cd "$(dirname "$0")/.."
source deploy/env.sh
WEB=$SERVICE; WORKER=mv-worker; MAX=${1:-20}; CPU=${2:-4}; MEM=${3:-8Gi}
IMAGE=$(gcloud run services describe "$WEB" --region "$REGION" --project "$PROJECT" --format='value(spec.template.spec.containers[0].image)')
ENVF=$(mktemp); trap 'rm -f "$ENVF"' EXIT; chmod 600 "$ENVF"
# the web service's plain env vars (the database, Ent Tools, …), plus the worker role; secrets are attached below by reference
web_env_file "$ENVF" "MV_WORKER_URL" MV_ROLE=worker MAX_ANALYSES=1
gcloud run deploy "$WORKER" --image "$IMAGE" --region "$REGION" --project "$PROJECT" --service-account "$RUN_SA" \
  --no-allow-unauthenticated --ingress all --concurrency 1 --min-instances 0 --max-instances "$MAX" --cpu "$CPU" --memory "$MEM" \
  --timeout 3600 --execution-environment gen2 --vpc-connector "$CONNECTOR" --vpc-egress private-ranges-only \
  --env-vars-file "$ENVF" ${ELEVEN_SECRET:+--update-secrets "$(eleven_secret)"} \
  --labels app=motion-video,role=build-worker --quiet 2>&1 | grep -E "revision|URL|Done|ERROR"
gcloud run services add-iam-policy-binding "$WORKER" --region "$REGION" --project "$PROJECT" --member "serviceAccount:$RUN_SA" --role roles/run.invoker $(iam_account) --quiet >/dev/null
URL=$(gcloud run services describe "$WORKER" --region "$REGION" --project "$PROJECT" --format='value(status.url)')
gcloud run services update "$WEB" --region "$REGION" --project "$PROJECT" --update-env-vars "MV_WORKER_URL=$URL,MV_WORKER_MAX=$MAX" --quiet 2>&1 | grep -E "revision|Done|ERROR"
echo "worker pool: $URL (max $MAX x ${CPU} vCPU / $MEM, min 0)"
