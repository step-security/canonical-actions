#!/usr/bin/env bash
set -eo pipefail

SNAP_PKG="${SC_PKG:-${GITHUB_REPOSITORY#*/}}"

snapcraft close "$( printf '%s' "${SNAP_PKG}" | tr 'A-Z' 'a-z' )" "${SC_RETIRE_TRACK}"
