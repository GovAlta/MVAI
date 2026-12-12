# MVAI app image. No network steps, so it builds fast and never stalls on the VM's MTU.
# Needs the local base image first:  deploy/build-base.sh [TAG]   (see DEPLOY.md); another tag: --build-arg BASE=<tag>
ARG BASE=motion-video-base:latest
FROM ${BASE}
WORKDIR /app
COPY . .
# Deployment settings (project, buckets, admins, addresses, gateway) are set on the service, not in the image:
# docs/INSTALL-GOA.md section 5. Without them the service keeps its files on local disk (MV_STORAGE=local).
ENV NODE_EXTRA_CA_CERTS=/app/deploy/goa-ca-bundle.pem MV_CA_BUNDLE=/app/deploy/goa-ca-bundle.pem PORT=8080 PYTHON=/app/.venv/bin/python JOBS_DIR=/app/jobs HF_HOME=/app/.cache/huggingface MAX_RENDERS=1 RENDER_WORKERS=6 NODE_ENV=production
ENV HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_NO_UPDATE_CHECK=1
EXPOSE 8080
CMD ["node", "app/server.mjs"]
