-- =========================================================
-- SwiftWeb NG — Database Schema (PostgreSQL)
-- Run this once against your database to create all tables.
-- See README.md for how to run it.
-- =========================================================

-- ---------------------------------------------------------
-- Admin users (people who can log in to the admin dashboard)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------
-- Contact / project enquiries submitted from the website form
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS inquiries (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  email       VARCHAR(255) NOT NULL,
  phone       VARCHAR(50),
  service     VARCHAR(100) NOT NULL,
  message     TEXT NOT NULL,
  status      VARCHAR(20) NOT NULL DEFAULT 'New'
              CHECK (status IN ('New', 'In Progress', 'Completed', 'Archived')),
  ip_address  VARCHAR(64),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_status     ON inquiries (status);
CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON inquiries (created_at DESC);

-- ---------------------------------------------------------
-- Portfolio projects shown in the website's Portfolio section
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS portfolio_projects (
  id           SERIAL PRIMARY KEY,
  title        VARCHAR(150) NOT NULL,
  category     VARCHAR(50)  NOT NULL CHECK (category IN ('branding', 'design', 'dev')),
  description  TEXT NOT NULL,
  technologies VARCHAR(255),           -- comma-separated list, e.g. "HTML, CSS, JS"
  image_url    VARCHAR(500),           -- path/URL to the uploaded image
  featured     BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_portfolio_category ON portfolio_projects (category);
CREATE INDEX IF NOT EXISTS idx_portfolio_featured  ON portfolio_projects (featured);
