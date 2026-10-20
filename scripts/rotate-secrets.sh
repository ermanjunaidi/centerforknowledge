#!/usr/bin/env bash
# Rotasi secret production ckigroup + deploy perubahan keamanan.
# Secret baru dibuat acak di sini dan TIDAK ditampilkan.
set -euo pipefail
cd /home/r6/Documents/Dev/ckigroup

# Nilai lama dibaca dari file env (tidak ditulis di script ini).
OLDJWT=$(grep -E '^JWT_SECRET=' backend/.env.production | head -1 | cut -d= -f2-)
OLDPW=$(grep -E '^DATABASE_URL=' backend/.env.production | head -1 | sed -E 's#^[^:]+://[^:]+:([^@]+)@.*#\1#')
[ -n "$OLDJWT" ] && [ -n "$OLDPW" ] || { echo "Tidak menemukan JWT_SECRET / password di backend/.env.production"; exit 1; }
NEWJWT=$(openssl rand -hex 32)
NEWPW=$(openssl rand -hex 20)
STAMP=$(date +%Y%m%d-%H%M%S)

echo "1/6 Backup file env (*.bak-$STAMP)"
for f in .env .env.production backend/.env.production frontend/.env.production; do
  cp -p "$f" "$f.bak-$STAMP"
done

echo "2/6 Ganti password user DB yang sedang berjalan"
docker exec -e NEWPW="$NEWPW" ckigroup-db-1 sh -c \
  'psql -v ON_ERROR_STOP=1 -q -U ckigroup_prod_user -d ckigroup_prod_db -c "ALTER USER ckigroup_prod_user PASSWORD '"'"'$NEWPW'"'"'"'

echo "3/6 Tulis secret baru ke file env"
for f in .env .env.production backend/.env.production; do
  sed -i "s/$OLDJWT/$NEWJWT/g; s/$OLDPW/$NEWPW/g" "$f"
  if grep -q "$OLDJWT\|$OLDPW" "$f"; then echo "  GAGAL: nilai lama masih ada di $f"; exit 1; fi
done
# CORS: hanya domain sendiri (sebelumnya "*")
sed -i 's#^ALLOWED_ORIGINS=.*#ALLOWED_ORIGINS=https://ckigroup.org#' backend/.env.production
# FE memanggil /api lewat domain utama (nginx proxy); api.ckigroup.org saat ini 502
sed -i 's#^VITE_API_URL=.*#VITE_API_URL=#' frontend/.env.production

echo "4/6 Build frontend statis"
(cd frontend && npm run build)

echo "5/6 Recreate backend + frontend (db tidak disentuh)"
docker compose -f docker-compose.prod.yml up -d --no-deps --force-recreate backend frontend

echo "6/6 Tunggu backend siap (build Go di dalam container)..."
for i in $(seq 1 60); do
  code=$(curl -s -o /dev/null -w '%{http_code}' -m 5 https://ckigroup.org/api/site || true)
  [ "$code" = "200" ] && { echo "  OK: https://ckigroup.org/api/site -> 200"; break; }
  sleep 5
done
[ "${code:-}" = "200" ] || { echo "  Backend belum sehat — cek: docker logs ckigroup-backend-1 --tail 50"; exit 1; }
curl -s -o /dev/null -w '  Landing page -> %{http_code}\n' https://ckigroup.org/
echo "Selesai. Semua user perlu login ulang (JWT lama tidak berlaku lagi)."
