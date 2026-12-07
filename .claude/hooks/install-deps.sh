#!/usr/bin/env bash
# Installs this repo's dependencies at the start of a Claude Code cloud session.
# Does nothing on local machines. Skips the install while the manifests and
# lockfiles are unchanged since the last successful run.
# Plain stdout from a SessionStart hook reaches Claude, so installer output
# goes to a log file and only a one-line summary is printed.

[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0

repo=$(basename "$PWD")
state_dir="${XDG_CACHE_HOME:-$HOME/.cache}/install-deps"
state="$state_dir/$repo.sha256"
log="$state_dir/$repo.log"
mkdir -p "$state_dir"

inputs=(.claude/hooks/install-deps.sh)
for f in package.json package-lock.json pnpm-lock.yaml bun.lock bun.lockb yarn.lock pyproject.toml uv.lock; do
  [ -f "$f" ] && inputs+=("$f")
done

if sha256sum --check --status "$state" 2>/dev/null; then
  exit 0
fi
rm -f "$state"

ok=1
{
  if [ -f package.json ]; then
    if   [ -f pnpm-lock.yaml ];               then corepack pnpm install --frozen-lockfile
    elif [ -f package-lock.json ];            then npm ci
    elif [ -f bun.lock ] || [ -f bun.lockb ]; then bun install --frozen-lockfile
    elif [ -f yarn.lock ];                    then corepack yarn install --immutable
    else npm install
    fi || ok=0
  fi

  if [ -f pyproject.toml ]; then
    command -v uv >/dev/null || pip install --break-system-packages uv || ok=0
    if [ -f uv.lock ]; then uv sync --frozen; else uv sync; fi || ok=0
  fi
} >"$log" 2>&1

if [ "$ok" = 1 ]; then
  sha256sum "${inputs[@]}" >"$state" || rm -f "$state"
  echo "install-deps: dependencies for $repo are installed."
else
  echo "install-deps: installing dependencies for $repo failed; see $log and install them before running builds or tests."
fi
exit 0
