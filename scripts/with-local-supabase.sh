#!/usr/bin/env bash
# Runs a command against the local Supabase stack (`npx supabase start`).
# Shell variables take precedence over .env.local, so the hosted project is never used.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$PWD/node_modules/.bin:$PATH"

podman_socket="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}/podman/podman.sock"
if [[ -z "${DOCKER_HOST:-}" && ! -w /var/run/docker.sock && -S "$podman_socket" ]]; then
  export DOCKER_HOST="unix://$podman_socket"
fi

status="$(supabase status -o env 2>/dev/null)" || {
  echo "Local Supabase is not running. Start it with: npx supabase start" >&2
  exit 1
}
value() { sed -n "s/^$1=\"\(.*\)\"$/\1/p" <<<"$status"; }

export NEXT_PUBLIC_SUPABASE_URL="$(value API_URL)"
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$(value PUBLISHABLE_KEY)"
export NEXT_PUBLIC_SUPABASE_ANON_KEY="$(value ANON_KEY)"
export SUPABASE_SECRET_KEY="$(value SECRET_KEY)"
export SUPABASE_SERVICE_ROLE_KEY="$(value SERVICE_ROLE_KEY)"
[[ -n "$NEXT_PUBLIC_SUPABASE_URL" && -n "$SUPABASE_SECRET_KEY" ]] || {
  echo "Could not read the local Supabase URL and keys." >&2
  exit 1
}

exec "$@"
