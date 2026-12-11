#!/usr/bin/env bash
set -eo pipefail

cat ${HOME}/.local/state/snapcraft/log/*.log || true
cat *_${BUILD_ARCH}*.txt || true
