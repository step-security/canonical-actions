#!/usr/bin/env bash
set -eo pipefail

[ "${DO_PUBLISH}" == "true" ] || exit 0
snapcraft upload "${ARTIFACT_PATH}" --release "${TARGET_CHANNEL}"
