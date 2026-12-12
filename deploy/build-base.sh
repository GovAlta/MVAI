#!/usr/bin/env bash
# Build the base image (Dockerfile.base) with host networking. Re-run when package*.json or requirements.txt change.
#   deploy/build-base.sh <TAG>  (or BASE set)    then: docker build --build-arg BASE=<TAG> .   (republish.sh reads BASE too)
set -euo pipefail; cd "$(dirname "$0")/.."
case "${1:-}" in -*) echo "usage: deploy/build-base.sh [<tag>]   (without a tag: \$BASE)" >&2; exit 2;; esac
TAG=${1:-${BASE:?give the base-image tag: deploy/build-base.sh <tag> (docs/INSTALL-GOA.md section 0)}}
docker build --network host -f Dockerfile.base -t "$TAG" .
docker images "$TAG" --format "$TAG  {{.Size}}  {{.CreatedSince}}"
