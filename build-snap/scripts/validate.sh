#!/usr/bin/env bash
set -eo pipefail

if [ "${DO_PUBLISH}" == "true" ]; then
  [ -n "${SC_TOKEN}" ] || ( echo '[error] `inputs.snapcraft-token` unset' && exit 1 )
  [ -n "${TARGET_CHANNEL}" ] || ( echo '[error] `inputs.publish-channel` unset' && exit 1 )
fi
if ! ${ARCH_COMPAT}; then
  [ -n "${LP_CREDS}" ] || ( echo '[error] `inputs.launchpad-credentials` required for foreign architecture builds' && exit 1 )
  [ "${LP_PUBLIC_UPLOAD}" = "true" ] || ( echo '[error] `inputs.launchpad-accept-public-upload` required `true` for foreign architecture builds' && exit 1 )
fi
