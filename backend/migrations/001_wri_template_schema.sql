-- Template database schema ala wri.org
-- PostgreSQL dialect. Digunakan oleh GORM AutoMigrate; file ini
-- dokumentasi referensi skema + seed data.

-- ── Topics ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS topics (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    slug        VARCHAR(150) NOT NULL UNIQUE,
    description VARCHAR(1000),
    color       VARCHAR(20),
    image       VARCHAR(255),
    sort_order  INT DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Initiatives ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS initiatives (
    id         SERIAL PRIMARY KEY,
    title      VARCHAR(255) NOT NULL,
    slug       VARCHAR(255) NOT NULL UNIQUE,
    tagline    VARCHAR(1000),
    url        VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Resources ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS resources (
    id             SERIAL PRIMARY KEY,
    title          VARCHAR(255) NOT NULL,
    slug           VARCHAR(255) NOT NULL UNIQUE,
    resource_type  VARCHAR(50) NOT NULL,       -- insights | research | technical_perspectives
    summary        VARCHAR(2000),
    featured       BOOLEAN DEFAULT FALSE,
    published_date TIMESTAMPTZ,
    topic_id       INT REFERENCES topics(id) ON DELETE SET NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at     TIMESTAMPTZ
);

-- ── Regions ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS regions (
    id         SERIAL PRIMARY KEY,
    name       VARCHAR(100) NOT NULL UNIQUE,
    slug       VARCHAR(150) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Seed data ───────────────────────────────────────────────────
-- Topics
INSERT INTO topics (name, slug, color, image, sort_order) VALUES
    ('Cities',     'cities',     '#f9c9bf', '/wri/topic-cities.jpg',  1),
    ('Climate',    'climate',    '#f4daa6', '/wri/topic-climate.jpg', 2),
    ('Energy',     'energy',     '#c9e1bd', '/wri/topic-climate.jpg', 3),
    ('Food',       'food',       '#f9c9bf', '/wri/topic-food.jpg',    4),
    ('Forests',    'forests',    '#c9e1bd', '/wri/topic-forests.jpg', 5),
    ('Freshwater', 'freshwater', '#f4daa6', '/wri/topic-water.jpg',   6),
    ('Ocean',      'ocean',      '#f9c9bf', '/wri/topic-ocean.jpg',   7),
    ('Business',   'business',   '#c9e1bd', '/wri/topic-ocean.jpg',   8),
    ('Economics',  'economics',  '#f4daa6', '/wri/topic-food.jpg',    9),
    ('Finance',    'finance',    '#f9c9bf', '/wri/topic-cities.jpg',  10),
    ('Equity & Governance', 'equity-governance', '#c9e1bd', '/wri/topic-cities.jpg', 11)
ON CONFLICT (slug) DO NOTHING;

-- Initiatives
INSERT INTO initiatives (title, slug, tagline, url) VALUES
    ('Global Nature Watch', 'global-nature-watch',
     'Offering the latest data, technology and tools that empower people everywhere to better manage and protect forest landscapes.',
     '/initiatives/global-nature-watch'),
    ('UrbanShift', 'urbanshift',
     'A global program transforming cities for people and planet through sustainable, integrated and inclusive approaches to urban development.',
     '/initiatives/urbanshift'),
    ('NDC Partnership', 'ndc-partnership',
     'The NDC Partnership is a global initiative to help countries achieve their national climate commitments and ensure financial and technical assistance is delivered as efficiently as possible.',
     '/initiatives/ndc-partnership'),
    ('Partnering for Green Growth and the Global Goals 2030 (P4G)', 'p4g',
     'P4G helps early-stage climate businesses implementing solutions across food, water and energy systems to become investment ready.',
     '/initiatives/partnership-green-growth-and-global-goals-p4g')
ON CONFLICT (slug) DO NOTHING;

-- Regions
INSERT INTO regions (name, slug) VALUES
    ('Africa',        'africa'),
    ('Asia',          'asia'),
    ('Europe',        'europe'),
    ('Latin America', 'latin-america'),
    ('North America', 'north-america')
ON CONFLICT (slug) DO NOTHING;

-- Resources
INSERT INTO resources (title, slug, resource_type, featured) VALUES
    ('As Temperatures Climb, the Ocean Takes the Brunt',
     'ocean-warming-climate-change-impacts', 'insights', TRUE),
    ('What the Paris Agreement Was Built to Do — and Why It Still Matters',
     'paris-agreement-next-decade', 'insights', TRUE),
    ('When School''s Out, Electric School Buses Can Help Keep the Power On',
     'electric-school-buses-vehicle-to-grid-technology', 'insights', TRUE),
    ('US State Legislation on Advanced Transmission Technologies',
     'us-state-legislation-advanced-transmission-techn', 'research', FALSE),
    ('Supporting Just Transitions in Climate-Vulnerable Developing Countries in the UNFCCC',
     'supporting-just-transitions-climate-vulnerable-developing-co', 'research', FALSE),
    ('A New Energy Governance Structure Is Coming to Western U.S. Markets — Here''s What to Know',
     'regional-organization-for-western-energy-expl', 'technical_perspectives', FALSE)
ON CONFLICT (slug) DO NOTHING;