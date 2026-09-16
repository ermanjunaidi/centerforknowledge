-- 004_media_to_disk.sql
-- Image storage moved from the `media` Postgres blob table to plain files
-- under the backend uploads folder (MEDIA_DIR, default backend/uploads/media,
-- git-ignored). MediaHandler now reads/writes that directory directly, so
-- the table — created by 003 and seeded by the former go:embed bootstrap —
-- is obsolete and dropped here.
--
-- Path references in topics/initiatives/site_settings stay as
-- /api/media/<filename>; that URL is now served from disk instead of the DB.
--
-- Apply:
--   docker compose exec -T db psql -U $POSTGRES_USER -d $POSTGRES_DB < backend/migrations/004_media_to_disk.sql

DROP TABLE IF EXISTS media;
