#!/usr/bin/env bash
# Community Docker acceptance on a native Ubuntu host with Docker Engine (issues #181, #182).
# Designed for a disposable host such as a GitHub-hosted ubuntu-24.04 runner: it builds,
# starts, stops the NEXUSENA container and, in the daemon test, stops and starts Docker itself.
# Do NOT run the failure-modes stage on a workstation you care about.
#
# Usage: scripts/docker-ubuntu-acceptance.sh accept|failure-modes
set -euo pipefail

IMAGE=nexusena-devops-community:local
SUMMARY=${GITHUB_STEP_SUMMARY:-/dev/stdout}
log() { printf '%s\n' "$*" | tee -a "$SUMMARY"; }
fail() { log "FAIL: $*"; exit 1; }

wait_healthy() {
  local id status
  for _ in $(seq 1 60); do
    id=$(docker compose ps -q nexusena 2>/dev/null || true)
    if [ -n "$id" ]; then
      status=$(docker inspect -f '{{.State.Health.Status}}' "$id" 2>/dev/null || true)
      [ "$status" = healthy ] && return 0
    fi
    sleep 2
  done
  docker compose logs --tail 50 nexusena || true
  return 1
}

accept() {
  [ -r /etc/os-release ] && . /etc/os-release
  [ "${ID:-}" = ubuntu ] || fail "not an Ubuntu host (ID=${ID:-unknown})"
  if grep -qi microsoft /proc/version; then fail "WSL kernel detected; native Ubuntu required"; fi
  log "## Docker acceptance on native Ubuntu"
  log "- Host: ${PRETTY_NAME}, kernel $(uname -r), $(uname -m)"
  log "- Docker Engine $(docker version --format '{{.Server.Version}}'), $(docker compose version --short | sed 's/^/Compose /')"

  docker compose build --pull
  docker compose up -d
  wait_healthy || fail "container did not become healthy"
  log "- PASS: compose build, up, healthcheck healthy"

  # Reviewed, read-only acceptance of the running container (engine >= 28, compose config,
  # non-root, read-only root FS, dropped capabilities, image identity, localhost-only port, 6 HTTP probes).
  node scripts/verify-community-runtime.mjs | tee -a "$SUMMARY"
  log "- PASS: scripts/verify-community-runtime.mjs"

  # The port must not answer on a non-loopback address of this host.
  local ip
  ip=$(hostname -I | awk '{print $1}')
  if [ -n "$ip" ] && curl -s -o /dev/null --max-time 3 "http://$ip:3000/"; then
    fail "port 3000 answers on non-loopback address $ip"
  fi
  log "- PASS: port 3000 not reachable on $ip"

  docker compose restart nexusena
  wait_healthy || fail "container not healthy after restart"
  log "- PASS: healthy again after compose restart"
}

failure_modes() {
  log "## Docker failure modes"

  # 1. Port already in use: compose must refuse to start and say why.
  docker compose down --remove-orphans
  python3 -m http.server 3000 --bind 127.0.0.1 >/dev/null 2>&1 &
  local blocker=$!
  sleep 1
  local out
  if out=$(docker compose up -d 2>&1); then
    kill "$blocker"; fail "compose started although port 3000 was taken"
  fi
  kill "$blocker"; wait "$blocker" 2>/dev/null || true
  grep -qiE 'address already in use|port is already allocated' <<<"$out" \
    || fail "unexpected error text for busy port: $out"
  docker compose down --remove-orphans
  log "- PASS: busy port 3000 -> compose up fails with 'address already in use'"

  # 2. No network: the runtime needs no outbound access (no token, no Redis, no telemetry).
  docker rm -f nexusena-offline >/dev/null 2>&1 || true
  docker run -d --name nexusena-offline --network none --read-only --cap-drop ALL \
    --security-opt no-new-privileges:true "$IMAGE" >/dev/null
  local ok=0
  for _ in $(seq 1 30); do
    if docker exec nexusena-offline /nodejs/bin/node -e \
      "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.status===200?0:1)).catch(()=>process.exit(1))"; then
      ok=1; break
    fi
    sleep 2
  done
  docker rm -f nexusena-offline >/dev/null
  [ "$ok" = 1 ] || fail "app did not serve / with --network none"
  log "- PASS: --network none -> app starts and serves / (GitHub lookups need network; the page explains it)"

  # 3. Daemon stopped: CLI must fail clearly; the container must come back after the daemon restarts.
  docker compose up -d
  wait_healthy || fail "container not healthy before daemon test"
  sudo systemctl stop docker.socket docker.service
  if out=$(docker compose ps 2>&1); then
    sudo systemctl start docker.service; fail "docker CLI worked with the daemon stopped"
  fi
  grep -qi 'cannot connect to the docker daemon' <<<"$out" \
    || { sudo systemctl start docker.service; fail "unexpected error text with daemon stopped: $out"; }
  log "- PASS: daemon stopped -> CLI fails with 'Cannot connect to the Docker daemon'"
  sudo systemctl start docker.socket docker.service
  wait_healthy || fail "container did not return after daemon restart (restart: unless-stopped)"
  log "- PASS: daemon started again -> container restarts and is healthy"
  docker compose down --remove-orphans
}

case "${1:-}" in
  accept) accept ;;
  failure-modes) failure_modes ;;
  *) echo "usage: $0 accept|failure-modes" >&2; exit 2 ;;
esac
