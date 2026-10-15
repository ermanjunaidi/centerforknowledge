-- ────────────────────────────────────────────────────────────────────────────
-- Migration 003: kolom scholar metadata untuk tabel resources + data asli
-- artikel research (Google Scholar style pada halaman /research).
--
-- Bisa dijalankan langsung pada database yang sudah berisi seed lama:
--   docker exec -i ckigroup-db-1 psql -U <prod_user> -d <prod_db> \
--     < backend/migrations/003_resource_scholar_metadata.sql
--
-- Catatan: AutoMigrate juga menambahkan kolom yang sama saat server start;
-- statement ALTER di bawah idempotent. Jumlah sitasi mengikuti Google Scholar
-- pada migrasi 2026-10 dan tetap bisa diedit lewat Admin Dashboard.
-- ────────────────────────────────────────────────────────────────────────────

BEGIN;

-- ── Schema (idempotent) ─────────────────────────────────────────────────
ALTER TABLE resources ADD COLUMN IF NOT EXISTS authors        VARCHAR(500);
ALTER TABLE resources ADD COLUMN IF NOT EXISTS journal        VARCHAR(255);
ALTER TABLE resources ADD COLUMN IF NOT EXISTS doi            VARCHAR(100);
ALTER TABLE resources ADD COLUMN IF NOT EXISTS source_url     VARCHAR(500);
ALTER TABLE resources ADD COLUMN IF NOT EXISTS citations      INT NOT NULL DEFAULT 0;
ALTER TABLE resources ADD COLUMN IF NOT EXISTS versions_count INT NOT NULL DEFAULT 0;

-- ── Rename slug lama "dummy-*" → slug final ────────────────────────────
-- Baris sudah dibuat seed lama tanpa metadata; isi metadata asli sekali
-- (WHERE authors IS NULL supaya edit admin tidak pernah ditimpa).
UPDATE resources SET
    slug = 'research-trend-on-tpack-through-bibliometric-analysis-2015-2019',
    authors = 'N Suprapto, S Sukarmin, RP Puspitawati, E Erman, D Savitri, CH Ku, H Mubarok',
    journal = 'International journal of evaluation and research in education',
    doi = '10.11591/ijere.v10i4.22062',
    source_url = 'https://ijere.iaescore.com/index.php/IJERE/article/view/22062',
    citations = 93,
    versions_count = 4,
    updated_at = NOW()
WHERE slug = 'dummy-tpack-bibliometric-analysis' AND (authors IS NULL OR authors = '');

UPDATE resources SET
    slug = 'factors-contributing-to-students-misconceptions-in-learning-covalent-bonds',
    authors = 'E Erman',
    journal = 'Journal of Research in Science Teaching',
    doi = '10.1002/tea.21375',
    source_url = 'https://doi.org/10.1002/tea.21375',
    citations = 162,
    updated_at = NOW()
WHERE slug = 'dummy-misconceptions-covalent-bonds' AND (authors IS NULL OR authors = '');

UPDATE resources SET
    slug = 'examining-environmental-education-content-on-indonesian-islamic-religious-curriculum',
    authors = 'N Wakhidah, E Erman',
    journal = 'Cogent Education',
    doi = '10.1080/2331186X.2022.2034244',
    source_url = 'https://www.tandfonline.com/doi/full/10.1080/2331186X.2022.2034244',
    citations = 120,
    updated_at = NOW()
WHERE slug = 'dummy-environmental-education-curriculum' AND (authors IS NULL OR authors = '');

UPDATE resources SET
    slug = 'steam-integrated-project-based-learning-models-alternative-to-improve-21st-century-skills',
    authors = 'Z Zayyinah, E Erman, ZAI Supardi, E Hariyono, BK Prahani',
    journal = 'Atlantis Press (SEADR-STEACH 2021)',
    doi = '10.2991/assehr.k.211229.039',
    source_url = 'https://www.atlantis-press.com/proceedings/seadr-steach-21/125968020',
    citations = 112,
    updated_at = NOW()
WHERE slug = 'dummy-steam-pbl-21st-century-skills' AND (authors IS NULL OR authors = '');

COMMIT;
