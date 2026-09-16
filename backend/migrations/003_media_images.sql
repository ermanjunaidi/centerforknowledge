-- 003_media_images.sql
-- Moves image assets from the frontend static folder (public/wri/*) into a
-- Postgres blob table and rewrites all stored references.
--
-- The `media` table itself is created by GORM AutoMigrate on server start
-- (schema pinned below for parity on manually-migrated databases); the
-- seed bytes are imported idempotently by bootstrapMedia from files
-- embedded in the backend binary (go:embed), so this migration only rewrites
-- path references in existing rows.
--
-- Apply (existing database):
--   docker compose exec -T db psql -U $POSTGRES_USER -d $POSTGRES_DB < backend/migrations/003_media_images.sql

-- ─── Table (GORM-parity; skipped automatically when AutoMigrate created it) ──
CREATE TABLE IF NOT EXISTS media (
    id           BIGSERIAL PRIMARY KEY,
    filename     VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    size         BIGINT       NOT NULL,
    data         BYTEA        NOT NULL,
    created_at   TIMESTAMPTZ,
    updated_at   TIMESTAMPTZ
);
-- Unique index name must match GORM's expectation (uni_media_filename), the
-- same trap we already hit on site_settings_key_key.
CREATE UNIQUE INDEX IF NOT EXISTS uni_media_filename ON media (filename);

-- ─── Rewrite stored image paths ──────────────────────────────────────────────
UPDATE topics
SET    image = '/api/media/' || substring(image from 6)
WHERE  image LIKE '/wri/%';

UPDATE initiatives
SET    image = '/api/media/' || substring(image from 6)
WHERE  image LIKE '/wri/%';

-- heroImage / mapImage and any other JSON documents that embed asset paths.
UPDATE site_settings
SET    value = replace(value, '/wri/', '/api/media/')
WHERE  value LIKE '%/wri/%';
