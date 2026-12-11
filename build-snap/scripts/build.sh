#!/usr/bin/env bash
set -eo pipefail

if ${ARCH_COMPAT}; then
  /snap/bin/snapcraft --use-lxd
else
  mkdir -p $HOME/.local/share/snapcraft/provider/launchpad
  echo "${LP_CREDS}" > $HOME/.local/share/snapcraft/provider/launchpad/credentials
  echo "${LP_CREDS}" > $HOME/.local/share/snapcraft/launchpad-credentials
  chmod 600 $HOME/.local/share/snapcraft/provider/launchpad/credentials $HOME/.local/share/snapcraft/launchpad-credentials
  yq --inplace 'del(.architectures)' snap/snapcraft.yaml
  yq --inplace 'del(.platforms)' snap/snapcraft.yaml
  # Launchpad doesn't support Git LFS
  git lfs uninstall
  /snap/bin/snapcraft remote-build --launchpad-accept-public-upload --build-for "${BUILD_ARCH}"
fi
[ -f *.snap ] || ( echo "error: failed to locate the built snap"; exit 1 )
ARTIFACT_PATH="$( readlink -f *.snap )"
echo "artifact-path=${ARTIFACT_PATH}" >> $GITHUB_OUTPUT
echo "artifact-name=$( basename ${ARTIFACT_PATH} )" >> $GITHUB_OUTPUT
