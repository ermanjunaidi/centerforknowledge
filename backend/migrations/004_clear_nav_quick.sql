-- ────────────────────────────────────────────────────────────────────────────
-- Migration 004: Hapus nav.quick items (News, Resource Library, Experts,
-- Events, Careers, Donate) dari database.
-- ────────────────────────────────────────────────────────────────────────────

BEGIN;

DELETE FROM site_settings WHERE key = 'nav.quick';

COMMIT;
