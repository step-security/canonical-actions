#!/usr/bin/env bash
set -eo pipefail

git fetch origin --depth 1 -- "${GIT_BASE_REF}:refs/heads/changed_base"
git fetch origin --depth 1 -- "${GIT_HEAD_REF}:refs/heads/changed_head"

cat <<END_OUTPUT >> $GITHUB_OUTPUT
diff_files<<EOF
$( git diff --name-only refs/heads/changed_base refs/heads/changed_head )
EOF
END_OUTPUT
