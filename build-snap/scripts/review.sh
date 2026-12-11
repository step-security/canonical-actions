#!/usr/bin/env bash
set -eo pipefail

REVIEW_OPTS=()
[ -f "${PLUGS_PATH}" ] && REVIEW_OPTS+=(--plugs "${PLUGS_PATH}")
[ -f "${SLOTS_PATH}" ] && REVIEW_OPTS+=(--slots "${SLOTS_PATH}")
/snap/bin/review-tools.snap-review "${REVIEW_OPTS[@]}" ${REVIEW_FLAGS} "${ARTIFACT_PATH}"
