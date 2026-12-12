#!/usr/bin/env bash
# republish.sh — rebuild + push the app image and roll it out WITHOUT touching env vars or service settings.
# Use this for every redeploy after the first install (docs/INSTALL-GOA.md). Never redeploy with a command that replaces the settings
# (gcloud run deploy --env-vars-file with a partial file, or SHELL's publish-app, which also regenerates the DB password).
set -euo pipefail; cd "$(dirname "$0")/.."
# the settings (project, region, service, runtime account, registry) come from deploy/env.sh
source deploy/env.sh
# the fallback ElevenLabs account (pipeline/eleven.py), from Secret Manager; only mvai-run can read it
IMAGE="${AR}/${SERVICE}:$(git rev-parse --short HEAD)"
# which of the worker and the jobs exist, asked before anything is built or rolled out. Only a clear answer counts: a lookup that
# fails (no permission, an expired sign-in) stops the script, instead of skipping a rollout and leaving it on the old image
exists() {   # exists <services|jobs> <name>
  local out; out=$(gcloud run "$1" list --region "$REGION" --project "$PROJECT" --filter "metadata.name=$2" --format 'value(metadata.name)') ||
    { echo "cannot tell whether $2 exists (gcloud run $1 list failed): nothing was built or rolled out" >&2; exit 1; }
  [ "$out" = "$2" ] && echo 1 || echo 0; }
WORKER=$(exists services mv-worker); PRESENTER=$(exists jobs mv-presenter); RENDER=$(exists jobs mv-render)
# build and push on lines of their own: a failure on the left of && would not stop the script under set -e
docker build --build-arg BASE="${BASE:?set BASE, the base-image tag (docs/INSTALL-GOA.md section 0)}" -t "$IMAGE" .
docker push "$IMAGE" | tail -1
# the presenter job's image (Dockerfile.presenter: Ubuntu 24.04, the bundle's ffmpeg, Python and packages), from the same commit;
# built and pushed before any rollout, so a failure here leaves every service and job on the old images, in step
PIMAGE="${AR}/mv-presenter:$(git rev-parse --short HEAD)"
if [ "$PRESENTER" = 1 ]; then
  docker build --network host -f Dockerfile.presenter -t "$PIMAGE" .
  docker push "$PIMAGE" | tail -1
fi
gcloud run services update "$SERVICE" --image "$IMAGE" --service-account "$RUN_SA" ${ELEVEN_SECRET:+--update-secrets "$(eleven_secret)"} --region "$REGION" --project "$PROJECT" --quiet 2>&1 | grep -E "revision|Done|ERROR"
# the build-worker pool (docs/WORKERS.md) runs the same image, so a build runs exactly the service's pipeline
if [ "$WORKER" = 1 ]; then
  gcloud run services update mv-worker --image "$IMAGE" --service-account "$RUN_SA" --region "$REGION" --project "$PROJECT" --quiet 2>&1 | grep -E "revision|Done|ERROR" || FAILED="${FAILED:-} mv-worker"
fi
# the presenter job (app/presenter-worker.mjs, deploy/create-presenter-job.sh): Academy presenter lessons, in their own image
if [ "$PRESENTER" = 1 ]; then
  gcloud run jobs update mv-presenter --image "$PIMAGE" --service-account "$RUN_SA" --region "$REGION" --project "$PROJECT" --quiet 2>&1 | grep -E "Done|ERROR" || FAILED="${FAILED:-} mv-presenter"
fi
# the cloud render job (app/render-worker.mjs) runs the same image, so slices render with exactly the service's engine
if [ "$RENDER" = 1 ]; then
  gcloud run jobs update mv-render --image "$IMAGE" --service-account "$RUN_SA" --region "$REGION" --project "$PROJECT" --quiet 2>&1 | grep -E "Done|ERROR" || FAILED="${FAILED:-} mv-render"
fi
# a rollout that printed nothing it expects (or failed) is reported, and the script fails
if [ -n "${FAILED:-}" ]; then echo "rollout not confirmed:$FAILED" >&2; exit 1; fi
