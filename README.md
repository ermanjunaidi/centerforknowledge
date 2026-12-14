# Center for Knowledge Indonesia (CKI)

Web platform, API, and mobile client for **Center for Knowledge Indonesia** (CKI).
The public site shows the landing page, research, insights, initiatives, and the Java island program map. An admin dashboard manages content, site copy, users, and roles.

## Stack

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS (in `frontend/`)
- **Backend:** Go 1.26 + Fiber + GORM + PostgreSQL (in `backend/`)
- **Mobile:** Android (Kotlin + Jetpack Compose) (in `mobile/`)
- **Infra:** Docker Compose + Traefik + Cloudflare Tunnel (production)

## Project structure

```
.
├── backend/           # Go API
├── frontend/          # React + Vite SPA
├── mobile/            # Android client
├── scripts/           # deploy / watcher helpers
├── docker-compose.prod.yml
└── Makefile
```

## Prerequisites

- Docker and Docker Compose
- Node.js 22+ and npm (for frontend build/dev)
- Go 1.26+ (only if running the backend outside Docker)
- PostgreSQL 15 (or use the `db` service from compose)

## Local development

1. Start the database:

   ```sh
   make db-up
   ```

2. Copy env templates and fill in values:

   ```sh
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. Run backend and frontend with hot reload:

   ```sh
   make dev
   ```

   - Frontend: `http://localhost:5173` (or `VITE_PORT`)
   - Backend: `http://localhost:8085` (or `APP_PORT` from `backend/.env`)
   - API health: `GET /health`

## Production

Production runs frontend (nginx), backend, and Postgres in Docker:

```sh
make up
```

Useful commands:

```sh
make ps       # container status
make logs     # tail logs
make down     # stop
make deploy   # rebuild + restart backend, wait for /health
```

The frontend is built once on the host into `frontend/dist/` and served by nginx. Nginx proxies `/api` and `/uploads` to the backend.

## Environment variables

See `backend/.env.example` and `frontend/.env.example`. Key backend variables:

- `APP_ENV` (`development` or `production`)
- `APP_PORT`
- `DATABASE_URL` (or individual `DB_*` values)
- `JWT_SECRET` (minimum 32 characters in production)
- `ALLOWED_ORIGINS` (comma-separated frontend origins)
- `MEDIA_DIR` (default `uploads/media`)
- `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD` (optional, production)

## Admin access

- Login page: `/login`
- Default seeded admin (development only): `admin@example.com` / `admin123`
- Change the password after first login. In production, set `SEED_ADMIN_PASSWORD` before first start.

## Media uploads

- Uploaded images are stored in `backend/uploads/media/` (git-ignored).
- They are served publicly at `/api/media/:filename`.
- The folder is bind-mounted in production so files survive rebuilds.

## Troubleshooting

- **502 Bad Gateway through Traefik/Cloudflare:** check that `frontend/nginx.conf` proxies to the backend alias `centerforknowledge-api`, not a stale hostname.
- **Map image cropped:** the hero image uses `object-contain`, not `object-cover`.
- **Missing topic images:** topic rows with no file should have `Image` set to an empty string.
" 