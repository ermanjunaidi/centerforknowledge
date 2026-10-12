#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# install-watcher.sh — pasang watcher auto-deploy sebagai systemd USER service
# `ckigroup-watch-deploy.service` (persisten, auto-start saat login/boot).
# Idempotent: unit ditulis ulang dari lokasi repo saat ini.
#
# Jalankan lewat: make watcher-install
# ──────────────────────────────────────────────────────────────────────────────
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
UNIT_DIR="$HOME/.config/systemd/user"
UNIT="$UNIT_DIR/ckigroup-watch-deploy.service"

mkdir -p "$UNIT_DIR"
cat > "$UNIT" <<EOF
[Unit]
Description=Auto-deploy ckigroup backend (watch source changes)
After=docker.service

[Service]
Type=simple
WorkingDirectory=$ROOT
ExecStart=$ROOT/scripts/watch-deploy.sh
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
EOF

# Biar service tetap jalan walau user logout (butuh linger; boleh gagal kalau
# polkit menolak — service tetap jalan selama sesi ini).
loginctl enable-linger "$USER" 2>/dev/null || true

systemctl --user daemon-reload
systemctl --user enable --now ckigroup-watch-deploy.service

sleep 1
systemctl --user --no-pager status ckigroup-watch-deploy.service | sed -n '1,8p'
echo "Linger: $(loginctl show-user "$USER" -p Linger --value 2>/dev/null || echo '?')"
