#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# watch-deploy.sh — auto-deploy: deteksi perubahan file sumber → deploy backend.
#
# Berjalan terus-melalui (sebagai systemd user service
# `ckigroup-watch-deploy.service`, install lewat `make watcher-install`).
# Semua output masuk journald: `make watcher-logs`.
#
# Yang dipantau:
#   • backend/**            (kode Go, go.mod/go.sum, .env backend, migrations)
#   • docker-compose.prod.yml, .env root  (konfigurasi deploy)
# Yang DIKECUALUKAN (agar tidak loop): artefak build backend/server,
# backend/main, backend/uploads (runtime), dan *.log.
#
# Frontend tidak perlu di-deploy: vite dev server sudah membaca source
# langsung dari bind-mount (HMR + polling).
#
# Perilaku:
#   • poll tiap 3 detik (hash mtime semua file yang dipantau)
#   • debounce 15 detik: deploy hanya setelah perubahan "diam" (aman saat
#     mengetik/edit beruntun)
#   • cooldown 30 detik antar deploy (satu perubahan besar = satu deploy)
# ──────────────────────────────────────────────────────────────────────────────
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

INTERVAL="${WATCH_INTERVAL:-3}"
QUIET="${WATCH_QUIET:-15}"
COOLDOWN="${WATCH_COOLDOWN:-30}"

log() { printf '[watch %s] %s\n' "$(date '+%F %T')" "$*"; }

# Hash snapshot: path + mtime tiap file yang dipantau. Lebih murah daripada
# checksum isi file dan cukup untuk deteksi perubahan.
snapshot() {
  find "$ROOT/backend" \
       "$ROOT/docker-compose.prod.yml" \
       "$ROOT/.env" \
       \( -path "$ROOT/backend/server" \
          -o -path "$ROOT/backend/main" \
          -o -path "$ROOT/backend/uploads" \
          -o -name '*.log' \) -prune -o \
       -type f -printf '%p %T@\n' 2>/dev/null | sort | md5sum | cut -d' ' -f1
}

log "watcher aktif — pantau backend/ (poll ${INTERVAL}s, debounce ${QUIET}s, cooldown ${COOLDOWN}s)"

baseline="$(snapshot)"
last_deploy=0

while true; do
  sleep "$INTERVAL"
  current="$(snapshot)"
  [ "$current" = "$baseline" ] && continue

  log "perubahan terdeteksi — debounce ${QUIET}s..."
  while :; do
    sleep "$QUIET"
    next="$(snapshot)"
    [ "$next" = "$current" ] && break
    current="$next"
    log "masih ada perubahan — reset debounce"
  done

  now="$(date +%s)"
  wait=$((COOLDOWN - (now - last_deploy)))
  if [ "$wait" -gt 0 ]; then
    log "cooldown ${wait}s lagi sebelum deploy berikutnya"
    sleep "$wait"
  fi

  log "menjalankan deploy..."
  if "$ROOT/scripts/deploy-backend.sh"; then
    log "deploy SUKSES"
  else
    log "deploy GAGAL (exit $?) — watcher tetap jalan, perubahan berikutnya akan dicoba lagi"
  fi
  last_deploy="$(date +%s)"
  baseline="$(snapshot)"
done
