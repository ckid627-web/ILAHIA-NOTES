-- KTU Academic Hub — Required System Configuration Seed ONLY (PostgreSQL)
-- Usage:
--   Run in Supabase SQL Editor (or psql "$DATABASE_URL" -f database/seed.sql)
--
-- Data Integrity Policy:
--   No fake users, colleges, programmes, semesters, subjects, modules,
--   categories, or PDFs are seeded here. Only the 3 required system roles.

INSERT INTO roles (name) VALUES
  ('student'),
  ('teacher'),
  ('admin')
ON CONFLICT (name) DO NOTHING;
