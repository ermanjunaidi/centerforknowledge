-- 003_media_images.sql
-- Rewrites stored image references from the old frontend static folder
-- (public/wri/*) to the /api/media/ URL space.
--
-- HISTORY NOTE: this migration briefly also created a `media` blob table
-- (bytea storage seeded from go:embed assets). Image storage has since
-- moved to plain files under the backend uploads folder (MEDIA_DIR,
-- git-ignored) — see 004_media_to_disk.sql, which drops the old table.
-- The CREATE TABLE below is kept so databases that never ran 004-style
-- cleanup still converge; fresh chains 001→004 end in the same state.
--
-- Apply:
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
