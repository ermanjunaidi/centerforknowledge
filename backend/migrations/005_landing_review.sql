-- 005_landing_review.sql — landing-page content review (2026-11).
-- Idempotent: safe to run more than once. Run AFTER deploying the seeder fix
-- (bootstrapContent now seeds a table only when it is empty), otherwise the
-- old seeder re-creates the duplicate topics on the next restart.

BEGIN;

-- 1. Duplicate topic tiles: the seeder re-created "Kesehatan Publik" /
--    "Ruang Publik" after their slugs were renamed in admin. The English
--    rows (ids 1, 23) already carry the Indonesian names as translations.
DELETE FROM topics
 WHERE slug IN ('kesehatan-publik', 'ruang-publik')
   AND translations IS NULL
   AND NOT EXISTS (SELECT 1 FROM resources   r WHERE r.topic_id = topics.id)
   AND NOT EXISTS (SELECT 1 FROM initiatives i WHERE i.topic_id = topics.id);
UPDATE topics SET slug = 'public-health' WHERE slug = 'Public Health';
UPDATE topics SET slug = 'public-space'  WHERE slug = 'Public Space';
UPDATE topics SET translations = '{"id":{"name":"Iklim","alt":"Banjir di kota"}}'       WHERE slug = 'climate';
UPDATE topics SET translations = '{"id":{"name":"Kesehatan"}}' WHERE slug = 'health';
UPDATE topics SET translations = '{"id":{"name":"Kota"}}'      WHERE slug = 'cities';
UPDATE topics SET translations = '{"id":{"name":"Hutan"}}'     WHERE slug = 'forests';

-- 2 + 3. Article titles: English base title, Indonesian translation, no
--        draft words ("update", trailing "Research").
UPDATE resources
   SET title = 'Mangrove Honey Valley Cultivation: A Blue Economy Solution',
       translations = '{"id":{"title":"Budidaya Lembah Madu Mangrove: Solusi Ekonomi Biru"}}'
 WHERE slug = 'budidaya-lembah-madu-mangrove';
UPDATE resources
   SET title = 'Citizen Assembly: Transforming Multi-Stakeholder Forums in Brebes and Gresik',
       translations = '{"id":{"title":"Citizen Assembly: Transformasi Forum Multipihak di Brebes dan Gresik"}}'
 WHERE slug = 'citizen-assembly-brebes-gresik';
-- Old "dummy-*" copies of the four journal articles (the real rows with
-- final slugs exist) — soft delete, restorable by clearing deleted_at.
UPDATE resources SET deleted_at = now()
 WHERE slug LIKE 'dummy-%' AND deleted_at IS NULL;

-- 4. Hero: no repeated intro line, no map in the hero (the map has its own
--    section). Upload a field photo in Admin → Settings → site.heroImage.
UPDATE site_settings SET value = (value::jsonb || '{"heroIntro":"","heroImage":"","heroImageAlt":""}')::text
 WHERE key IN ('site', 'site@id');

-- 5. Program count: no hard-coded number.
UPDATE site_settings SET value = to_jsonb(replace(value::jsonb #>> '{}', 'our six programs and initiatives', 'our programs and initiatives'))::text
 WHERE key = 'home.projects_intro';
UPDATE site_settings SET value = to_jsonb(replace(value::jsonb #>> '{}', '6 program dan inisiatif kami', 'program dan inisiatif kami'))::text
 WHERE key = 'home.projects_intro@id';

-- 7. Navigation: About Us + Contact, Indonesian labels.
UPDATE site_settings SET value = '[{"label":"Our Approach","href":"/our-approach"},{"label":"Our Work","href":"/our-work"},{"label":"About Us","href":"#about"},{"label":"Contact","href":"#contact"}]'
 WHERE key = 'nav.secondary';
UPDATE site_settings SET value = '[{"label":"Pendekatan Kami","href":"/our-approach"},{"label":"Karya Kami","href":"/our-work"},{"label":"Tentang Kami","href":"#about"},{"label":"Kontak","href":"#contact"}]'
 WHERE key = 'nav.secondary@id';
UPDATE site_settings SET value = '[{"label":"Riset","href":"/research"},{"label":"Data","href":"/data"},{"label":"Wawasan","href":"/insights"}]'
 WHERE key = 'nav.primary@id';

-- 10. Area of Operation: short intro, the map tells the rest.
UPDATE site_settings SET value = (value::jsonb || jsonb_build_object('intro',
  'We focus our small team where the potential for impact is greatest: vulnerable communities, vital coastal ecosystems, and places where industrial growth meets rising environmental risk.' || E'\n\n' ||
  'Today we work in Brebes, Semarang and Gresik on Java’s northern coast, always alongside local universities, governments and civil society.'))::text
 WHERE key = 'home.global_reach';
UPDATE site_settings SET value = (value::jsonb || jsonb_build_object('intro',
  'Tim kami yang kecil memusatkan kerja di wilayah dengan potensi dampak terbesar: masyarakat rentan, ekosistem pesisir yang vital, dan kawasan tempat pertumbuhan industri bertemu risiko lingkungan.' || E'\n\n' ||
  'Saat ini kami bekerja di Brebes, Semarang, dan Gresik di pesisir utara Jawa, selalu bersama universitas, pemerintah daerah, dan masyarakat sipil setempat.'))::text
 WHERE key = 'home.global_reach@id';

-- 13. How You Can Help: visible button (falls back to the Contact block
--     until a donation link is set in ctaHref).
UPDATE site_settings SET value = (value::jsonb || '{"cta":"Support Us"}')::text
 WHERE key = 'home.how_you_can_help';
UPDATE site_settings SET value = (value::jsonb || '{"title":"Cara Anda Membantu","description":"CKI bergantung pada kemurahan hati para donatur untuk mengubah riset menjadi aksi. Dukung kerja kami dengan berdonasi hari ini atau jelajahi cara lain untuk berkontribusi.","cta":"Dukung Kami","secondary":"Cara Berdonasi"}')::text
 WHERE key = 'home.how_you_can_help@id';

-- 14 + 15. Footer: real regions instead of "Asia", partners, contact slots
--          (fill email/address/social in Admin → Settings → footer).
UPDATE site_settings SET value = (value::jsonb || '{
  "regions":[{"label":"Brebes","href":"/initiatives/climate-citizen-assembly"},{"label":"Semarang","href":"/initiatives/raga"},{"label":"Gresik","href":"/initiatives/pantau-bareng-jiipe"}],
  "topics":[{"label":"Public Health","href":"/research"},{"label":"Climate","href":"/research"},{"label":"Public Space","href":"/research"}]
}'::jsonb)::text WHERE key = 'footer';
UPDATE site_settings SET value = (value::jsonb || '{
  "partners":[{"label":"Universitas Diponegoro","href":"https://www.undip.ac.id","logo":""},{"label":"People Powered","href":"https://www.peoplepowered.org","logo":""},{"label":"PATTIRO","href":"https://pattiro.org","logo":""},{"label":"LRC-KJHAM","href":"","logo":""}]
}'::jsonb)::text WHERE key = 'footer' AND NOT (value::jsonb ? 'partners');
UPDATE site_settings SET value = (value::jsonb || '{"contact":{"address":"","email":"","phone":""},"social":[]}'::jsonb)::text
 WHERE key = 'footer' AND NOT (value::jsonb ? 'contact');
UPDATE site_settings SET value = (value::jsonb || '{
  "ourWork":{"label":"Karya Kami","href":"/our-work"},
  "main":[{"label":"Riset","href":"/research"},{"label":"Data","href":"/data"},{"label":"Program","href":"/initiatives"},{"label":"Wawasan","href":"/insights"}],
  "regions":[{"label":"Brebes","href":"/initiatives/climate-citizen-assembly"},{"label":"Semarang","href":"/initiatives/raga"},{"label":"Gresik","href":"/initiatives/pantau-bareng-jiipe"}],
  "topics":[{"label":"Kesehatan Publik","href":"/research"},{"label":"Iklim","href":"/research"},{"label":"Ruang Publik","href":"/research"}]
}'::jsonb)::text WHERE key = 'footer@id';
UPDATE regions SET name = 'Brebes', slug = 'brebes', translations = NULL WHERE slug = 'asia';
INSERT INTO regions (name, slug, created_at, updated_at)
SELECT v.name, v.slug, now(), now() FROM (VALUES ('Semarang','semarang'), ('Gresik','gresik')) AS v(name, slug)
 WHERE NOT EXISTS (SELECT 1 FROM regions r WHERE r.slug = v.slug);

-- 16. Newsletter: say what subscribers get.
UPDATE site_settings SET value = (value::jsonb || '{"description":"Monthly research updates and program news from CKI, straight to your inbox."}')::text
 WHERE key = 'home.stay_informed';
UPDATE site_settings SET value = (value::jsonb || '{"title":"Tetap Terhubung","submit":"Daftar","description":"Update riset bulanan dan kabar program CKI, langsung ke email Anda."}')::text
 WHERE key = 'home.stay_informed@id';

COMMIT;
