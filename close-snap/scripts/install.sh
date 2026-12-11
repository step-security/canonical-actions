#!/usr/bin/env bash
set -eo pipefail

sudo snap install snapcraft --classic --channel "${SC_INSTALL_TRACK}"
