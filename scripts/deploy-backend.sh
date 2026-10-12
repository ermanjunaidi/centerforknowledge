#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# deploy-backend.sh — deploy backend ke stack produksi (docker-compose.prod.yml).
#
# Dipanggil OLEH scripts/watch-deploy.sh (auto saat file berubah) dan manual
# lewat `make deploy`.
#
# Kenapa cukup `up -d --force-recreate`?
#   Service backend di docker-compose.prod.yml TIDAK pakai Dockerfile —
#   command-nya menjalankan `go build -o /app/server ./cmd/server && ./server`
#   DI DALAM container setiap start, dengan ./backend di-bind-mount.
#   Jadi recreate = rebuild source terbaru. Image tidak berubah.
#
# Frontend tidak disentuh: service frontend adalah vite dev server dengan
# bind-mount + usePolling → perubahan frontend sudah live otomatis (HMR).
# ──────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

COMPOSE=(docker compose -f docker-compose.prod.yml)
BACKEND="${COMPOSE_SERVICE:-backend}"

# Fallback port bila log belum terbaca (source of truth = .env root, sama
# dengan yang dipakai label Traefik `loadbalancer.server.port`).
FALLBACK_PORT="$(grep -E '^APP_PORT=' .env 2>/dev/null | head -1 | cut -d= -f2- | tr -d '\r\n "' || true)"
FALLBACK_PORT="${FALLBACK_PORT:-8080}"

log() { printf '[deploy %s] %s\n' "$(date '+%F %T')" "$*"; }

log "recreate container ${BACKEND} (go build berjalan di dalam container)..."
"${COMPOSE[@]}" up -d --force-recreate "$BACKEND"

cid="$("${COMPOSE[@]}" ps -q "$BACKEND" 2>/dev/null || true)"
if [ -z "$cid" ]; then
  log "ERROR: container ${BACKEND} tidak ditemukan — cek: ${COMPOSE[@]} ps"
  exit 1
fi

# Tunggu binary ter-build lalu /health menjawab. Build hangat ~30-90 detik.
port=""
for i in $(seq 1 240); do
  if [ -z "$port" ]; then
    port="$(docker logs "$cid" 2>&1 | grep -oE 'Starting on :[0-9]+' | tail -1 | cut -d: -f2 || true)"
    port="${port:-$FALLBACK_PORT}"
  fi
  if docker exec "$cid" wget -q -O - "http://127.0.0.1:${port}/health" 2>/dev/null | grep -q '"status":"ok"'; then
    log "OK — backend sehat di :${port} (siap setelah ${i}s)"
    exit 0
  fi
  sleep 1
done

log "ERROR: backend tidak sehat setelah 240s. Lihat: ${COMPOSE[*]} logs ${BACKEND}"
exit 1
