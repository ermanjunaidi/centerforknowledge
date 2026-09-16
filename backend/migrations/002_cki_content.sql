-- ────────────────────────────────────────────────────────────────────────────
-- Migration 002: pindahkan semua data frontend (wriData.ts) ke database.
--
-- Mengubah content catalog dari template demo wri.org menjadi konten CKI
-- yang persis sama dengan src/data/wriData.ts (sumber kebenaran sekarang
-- = database; landing page membaca GET /api/site).
--
-- Skema kolom ditambahkan oleh GORM AutoMigrate saat server start; statement
-- ALTER di bawah idempotent supaya file ini bisa dijalankan langsung pada
-- database yang sudah berisi seed lama (lihat juga bootstrapContent /
-- bootstrapSettings di cmd/server/main.go untuk fresh install — keduanya
-- menghasilkan baris yang sama).
--
-- Jalankan pada database yang sudah ada:
--   docker exec -i ckigroup-db-1 psql -U <prod_user> -d <prod_db> \
--     < backend/migrations/002_cki_content.sql
-- ────────────────────────────────────────────────────────────────────────────

BEGIN;

-- ── Schema (idempotent; AutoMigrate juga melakukan ini) ────────────────
ALTER TABLE topics      ADD COLUMN IF NOT EXISTS alt      VARCHAR(255);
ALTER TABLE topics      ADD COLUMN IF NOT EXISTS display  VARCHAR(20) DEFAULT 'tile';
ALTER TABLE initiatives ADD COLUMN IF NOT EXISTS image    VARCHAR(255);
ALTER TABLE initiatives ADD COLUMN IF NOT EXISTS alt      VARCHAR(255);
ALTER TABLE initiatives ADD COLUMN IF NOT EXISTS topic_id INT;

CREATE TABLE IF NOT EXISTS site_settings (
    id         SERIAL PRIMARY KEY,
    -- Nama constraint HARUS sama dengan yang dikelola GORM AutoMigrate
    -- (tag `uniqueIndex` pada SiteSetting.Key → uni_site_settings_key).
    key        VARCHAR(64) NOT NULL CONSTRAINT uni_site_settings_key UNIQUE,
    value      TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Topics ──────────────────────────────────────────────────────────────
-- Row lama "Cities" dipakai ulang sebagai tile "Kesehatan Publik" (id &
-- referensi tetap valid). Sisanya: Climate tile, Ruang Publik baru, baris
-- "Other Topics" jadi display=link, tag referensi jadi hidden.
UPDATE topics SET
    name = 'Kesehatan Publik', slug = 'kesehatan-publik',
    color = '#cde3c4', image = '/wri/topic-kesehatan.jpg',
    alt = 'Children biking in line on streets of Calle Colombia.',
    display = 'tile', sort_order = 1, updated_at = NOW()
WHERE slug = 'cities';

UPDATE topics SET
    color = '#fbe8be', image = '/wri/topic-climate.jpg',
    alt = 'climate-flooding-city-bike',
    display = 'tile', sort_order = 2, updated_at = NOW()
WHERE slug = 'climate';

INSERT INTO topics (name, slug, color, image, alt, display, sort_order) VALUES
    ('Ruang Publik', 'ruang-publik', '#cde3c4', '/wri/topic-ruang-publik.jpg',
     'Cycle rickshaw walking in Keoladeo Ghana National Park in Bharatpur, India',
     'tile', 3),
    ('Buku',          'buku',   NULL, NULL, NULL, 'hidden', 8),
    ('Health',        'health', NULL, NULL, NULL, 'hidden', 9),
    ('Cities',        'cities', NULL, NULL, NULL, 'hidden', 10),
    ('Forests',       'forests', NULL, NULL, NULL, 'hidden', 11)
ON CONFLICT (slug) DO NOTHING;

UPDATE topics SET display = 'link', updated_at = NOW() WHERE slug IN ('business', 'economics', 'finance', 'equity-governance');
-- Baris lama `forests`/`cities` (template demo) menjadi tag referensi hidden.
UPDATE topics SET color = NULL, image = NULL, alt = NULL, display = 'hidden', sort_order = 11, updated_at = NOW()
WHERE slug = 'forests';
UPDATE topics SET sort_order = 4, updated_at = NOW() WHERE slug = 'business';
UPDATE topics SET sort_order = 5, updated_at = NOW() WHERE slug = 'economics';
UPDATE topics SET sort_order = 6, updated_at = NOW() WHERE slug = 'finance';
UPDATE topics SET sort_order = 7, updated_at = NOW() WHERE slug = 'equity-governance';

DELETE FROM topics WHERE slug IN ('energy', 'food', 'freshwater', 'ocean');

-- ── Initiatives (projek landing "Program & Inisiatif") ─────────────────
DELETE FROM initiatives;

INSERT INTO initiatives (title, slug, tagline, url, image, alt, topic_id) VALUES
    ('Kolaborasi Universitas', 'kolaborasi-universitas',
     'Kami membangun kemitraan riset jangka panjang dengan perguruan tinggi untuk menjawab persoalan nyata di lapangan—dari kesetaraan akses layanan dasar, konservasi mangrove, hingga pengendalian malaria. Bersama Universitas Diponegoro, riset tidak berhenti di jurnal, tapi menjadi dasar kebijakan dan aksi bersama masyarakat. Program: EQUITY, RKU Madu Mangrove, RKU Malaria',
     '/initiatives/global-nature-watch', '/wri/project-universitas.jpg', 'Fork in the road',
     (SELECT id FROM topics WHERE slug = 'forests')),
    ('RAGA', 'raga',
     'RAGA (Ruang Aman untuk Gerakan Advokasi) membangun ruang aman digital bagi pembela hak asasi manusia perempuan di Jawa Tengah dan Jogjakarta. Program ini memperkuat kapasitas keamanan digital agar suara pembela HAM tetap hadir tanpa rasa takut. Wilayah: Semarang, Mitra: LRC-KJHAM',
     '/initiatives/urbanshift', '/wri/project-raga.jpg', 'early in the morning in the best light in Havana',
     (SELECT id FROM topics WHERE slug = 'cities')),
    ('Pantau Bareng JIIPE', 'pantau-bareng-jiipe',
     'Bersama warga Desa Manyarejo, Gresik, kami membangun sistem pemantauan lingkungan berbasis warga (citizen science) di sekitar kawasan industri smelter tembaga JIIPE. Data yang dikumpulkan menjadi dasar forum advokasi warga, GIRI, untuk mendorong akuntabilitas lingkungan dan kesehatan. Wilayah: Gresik, Konsorsium: PATTIRO Gresik, CKI',
     '/initiatives/ndc-partnership', '/wri/project-jiipe.jpg', 'Man in rural landscape looking at solar panel',
     (SELECT id FROM topics WHERE slug = 'climate')),
    ('Climate Citizen Assembly', 'climate-citizen-assembly',
     'Melalui Musyawarah Warga Brebes, kami menghadirkan model demokrasi partisipatif untuk merumuskan solusi iklim dan pertanian regeneratif bersama 60 warga—mayoritas kelompok rentan dan generasi muda. Sebuah ruang di mana warga, bukan hanya pemerintah, ikut menentukan arah kebijakan. Wilayah: Brebes, Pendanaan: People Powered',
     '/initiatives/partnership-green-growth-and-global-goals-p4g', '/wri/project-assembly.jpg', 'Woman and man installing a solar panel',
     (SELECT id FROM topics WHERE slug = 'finance'));

-- ── Regions (chip "Wilayah Kerja") ──────────────────────────────────────
DELETE FROM regions WHERE slug <> 'asia';

-- ── Resources (kartu "Sumber Daya") ─────────────────────────────────────
INSERT INTO resources (title, slug, resource_type, featured, published_date, topic_id) VALUES
    ('Budidaya Lembah Madu Mangrove - Solusi Ekonomi Biru Research', 'budidaya-lembah-madu-mangrove',
     'research', TRUE, '2026-08-30T00:00:00Z', (SELECT id FROM topics WHERE slug = 'buku')),
    ('Citizen Assembly: Transformasi Forum Multipihak di Brebes dan Gresik', 'citizen-assembly-brebes-gresik',
     'insights', TRUE, '2026-08-15T00:00:00Z', (SELECT id FROM topics WHERE slug = 'climate')),
    ('Peta Demam Berdarah: Pendekatan Studi Kasus', 'peta-demam-darah-studi-kasus',
     'research', TRUE, '2026-08-20T00:00:00Z', (SELECT id FROM topics WHERE slug = 'health'))
ON CONFLICT (slug) DO NOTHING;

-- ── Site settings (copy & navigasi tanpa tabel natural) ────────────────
INSERT INTO site_settings (key, value) VALUES
    ('site', '{"name":"CKI","fullName":"Center for Knowledge Indonesia","tagline":"Center for Knowledge Indonesia","heroIntro":"Building Knowledge Sector","heroTitleStart":"Membangun ","heroTitleLink":"Sektor Pengetahuan","heroTitleEnd":" yang berdampak untuk Lingkungan Hidup dan Kesehatan Publik","heroImage":"/wri/java-map.svg","heroImageAlt":"Peta Pulau Jawa dengan batas provinsi dan wilayah program CKI","copyright":"Center For Knowledge Indonesia"}'),
    ('nav.primary', '[{"label":"Research","href":"/research"},{"label":"Data","href":"/data"},{"label":"Insights","href":"/insights"}]'),
    ('nav.secondary', '[{"label":"Our Approach","href":"/our-approach"},{"label":"Our Work","href":"/our-work"}]'),
    ('nav.donate', '{"label":"Donate","href":"https://giving.CKI.org/campaign/694046/donate"}'),
    ('nav.quick', '[{"label":"News","href":"/news"},{"label":"Resource Library","href":"/resources"},{"label":"Experts","href":"/about/experts-staff"},{"label":"Events","href":"/events"},{"label":"Careers","href":"/careers"},{"label":"Donate","href":"/donate","button":true}]'),
    ('nav.filter_topics', '[{"label":"Climate","href":"/content-filter/53"},{"label":"Cities","href":"/content-filter/226"},{"label":"Energy","href":"/content-filter/222"},{"label":"Food","href":"/content-filter/4422"},{"label":"Forests","href":"/content-filter/73"},{"label":"Freshwater","href":"/content-filter/56"},{"label":"Ocean","href":"/content-filter/18861"},{"label":"Business","href":"/content-filter/74"},{"label":"Economics","href":"/content-filter/10510"},{"label":"Finance","href":"/content-filter/9640"},{"label":"Equity & Governance","href":"/content-filter/227"}]'),
    ('home.hero_insights', '[{"url":"/insights/super-el-nino-impacts-explained"},{"url":"/insights/growing-water-risks-food-crops"}]'),
    ('home.what_we_do', '"Pengetahuan hanya berarti bila membawa perubahan. CKI hadir untuk menjembatani riset, data, dan kerja lapangan menjadi kebijakan dan aksi nyata—bersama pemerintah daerah, organisasi masyarakat sipil, akademisi, dan komunitas di berbagai wilayah Indonesia. Kami bekerja lintas isu, dari ketahanan lingkungan hingga kesehatan masyarakat, dengan satu prinsip yang sama: pengetahuan harus berpihak pada yang paling terdampak."'),
    ('home.projects_intro', '"CKI bekerja bersama beragam pemangku kepentingan—universitas, pemerintah daerah, organisasi masyarakat sipil, dan komunitas—untuk membangun jalan menuju tata kelola pengetahuan yang inklusif, berkeadilan, dan berdampak nyata bagi lingkungan serta kesehatan, sesuai konteks lokal masing-masing wilayah. Kenali lebih jauh 6 program dan inisiatif kami."'),
    ('home.global_reach', '{"title":"Wilayah Kerja","intro":"Meski tim CKI masih kecil, kami memilih untuk memusatkan kerja pada wilayah dengan potensi dampak terbesar. Wilayah fokus kami adalah rumah bagi kelompok masyarakat paling rentan, menyimpan ekosistem pesisir yang vital, sekaligus berada di titik temu antara pertumbuhan industri dan risiko lingkungan yang akan terus meningkat dalam beberapa tahun mendatang. Saat ini kami menjalankan program di Kabupaten Brebes, Kota Semarang, dan Kabupaten Gresik—tiga wilayah di pesisir utara Jawa yang mewakili tantangan iklim, keadilan sosial, dan tata kelola lingkungan yang saling berkaitan. Kami bekerja bersama universitas, pemerintah daerah, dan organisasi masyarakat sipil di setiap wilayah untuk memastikan setiap program berakar pada konteks setempat.","mapImage":"/wri/java-map.svg","mapAlt":"Peta Pulau Jawa dengan batas provinsi dan wilayah program CKI"}'),
    ('home.how_you_can_help', '{"title":"","description":"","cta":"Donate","ctaHref":"https://giving.wri.org/give/406206/#!/donation/checkout?c_src=webite&c_src2=footer-link","secondary":"Ways to Give","secondaryHref":"/support"}'),
    ('home.stay_informed', '{"title":"Stay Informed","submit":"Submit"}'),
    ('footer', '{"main":[{"label":"Research","href":"/research"},{"label":"Data","href":"/data"},{"label":"Initiatives","href":"/initiatives"},{"label":"Insights","href":"/insights"}],"ourWork":{"label":"Our Work","href":"/our-work"},"regions":[{"label":"Asia","href":"/asia"}],"topics":[{"label":"Cities","href":"/cities"},{"label":"Climate","href":"/climate"},{"label":"Energy","href":"/energy"},{"label":"Food","href":"/food"},{"label":"Forests","href":"/forests"},{"label":"Freshwater","href":"/freshwater"},{"label":"Ocean","href":"/ocean"}],"centers":[{"label":"Economics","href":"/economics"},{"label":"Equity","href":"/content-filter/227"},{"label":"Finance","href":"/finance"}],"offices":[{"label":"CKI Indonesia","href":"/asia/CKI-indonesia"}],"additional":[{"label":"Accessibility","href":"/accessibility","cookie":false}]}')
ON CONFLICT (key) DO NOTHING;

COMMIT;
