-- KTU Academic Hub — Supabase / PostgreSQL Schema (3NF)
-- Usage:
--   Paste and run inside the Supabase SQL Editor (or run via psql "$DATABASE_URL" -f database/schema.sql)
--
-- Notes:
--   - All PDF binaries live in a PRIVATE Supabase Storage bucket; only metadata & UUID storage_key live here.
--   - Direct Teacher publishing: resources.status defaults to 'active' (no per-upload approval queue).
--   - Composite FK (module_id, subject_id) ensures any linked module belongs to that exact subject.

-- Shared trigger helper to keep updated_at current
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. System roles (student, teacher, admin)
CREATE TABLE IF NOT EXISTS roles (
  id SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(30) NOT NULL UNIQUE
);

-- 2. Users (Students, Teachers, Admins)
CREATE TABLE IF NOT EXISTS users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  role_id SMALLINT NOT NULL REFERENCES roles (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  department VARCHAR(120),
  account_status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('pending', 'active', 'rejected', 'suspended', 'deactivated')),
  approved_by BIGINT REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role_status ON users (role_id, account_status);
CREATE INDEX IF NOT EXISTS idx_users_approved_by ON users (approved_by);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 3. Server-side auth sessions (stores SHA-256 hash of opaque session token)
CREATE TABLE IF NOT EXISTS sessions (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions (expires_at);

-- 4. Colleges
CREATE TABLE IF NOT EXISTS colleges (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code VARCHAR(30) UNIQUE,
  name VARCHAR(160) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Programmes (Branch / Class + Regulation)
CREATE TABLE IF NOT EXISTS programmes (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  college_id INTEGER NOT NULL REFERENCES colleges (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  name VARCHAR(120) NOT NULL,
  regulation VARCHAR(40) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (college_id, name, regulation)
);

CREATE INDEX IF NOT EXISTS idx_programmes_college_id ON programmes (college_id);

-- 6. Semesters
CREATE TABLE IF NOT EXISTS semesters (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  programme_id INTEGER NOT NULL REFERENCES programmes (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  semester_number SMALLINT NOT NULL CHECK (semester_number BETWEEN 1 AND 10),
  name VARCHAR(60) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (programme_id, semester_number)
);

CREATE INDEX IF NOT EXISTS idx_semesters_programme_id ON semesters (programme_id);

-- 7. Subjects
CREATE TABLE IF NOT EXISTS subjects (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  semester_id INTEGER NOT NULL REFERENCES semesters (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  code VARCHAR(30) NOT NULL,
  name VARCHAR(160) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (semester_id, code)
);

CREATE INDEX IF NOT EXISTS idx_subjects_semester_id ON subjects (semester_id);

-- 8. Modules (UNIQUE (id, subject_id) enables composite FK safety from resources)
CREATE TABLE IF NOT EXISTS modules (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  subject_id INTEGER NOT NULL REFERENCES subjects (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  module_number SMALLINT NOT NULL CHECK (module_number >= 1),
  title VARCHAR(160) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, module_number),
  UNIQUE (id, subject_id)
);

CREATE INDEX IF NOT EXISTS idx_modules_subject_id ON modules (subject_id);

-- 9. Teacher-to-Subject scope assignments (M:N)
CREATE TABLE IF NOT EXISTS teacher_subject_assignments (
  teacher_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
  subject_id INTEGER NOT NULL REFERENCES subjects (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  assigned_by BIGINT REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (teacher_id, subject_id)
);

CREATE INDEX IF NOT EXISTS idx_tsa_subject_id ON teacher_subject_assignments (subject_id);
CREATE INDEX IF NOT EXISTS idx_tsa_assigned_by ON teacher_subject_assignments (assigned_by);

-- 10. Resource Categories (Admin-managed: e.g., Notes, PYQ)
CREATE TABLE IF NOT EXISTS resource_categories (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(60) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Resources (PDF metadata + external storage key)
CREATE TABLE IF NOT EXISTS resources (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  subject_id INTEGER NOT NULL REFERENCES subjects (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  module_id INTEGER,
  category_id INTEGER NOT NULL REFERENCES resource_categories (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  uploaded_by BIGINT NOT NULL REFERENCES users (id) ON DELETE RESTRICT ON UPDATE CASCADE,
  title VARCHAR(180) NOT NULL,
  academic_year VARCHAR(20),
  original_filename VARCHAR(255) NOT NULL,
  storage_key VARCHAR(255) NOT NULL UNIQUE,
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_resources_module_subject
    FOREIGN KEY (module_id, subject_id) REFERENCES modules (id, subject_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_resources_browse ON resources (status, subject_id, category_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_resources_module_subject ON resources (module_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_resources_uploader ON resources (uploaded_by, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_resources_category ON resources (category_id);

DROP TRIGGER IF EXISTS trg_resources_updated_at ON resources;
CREATE TRIGGER trg_resources_updated_at
  BEFORE UPDATE ON resources
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Defense-in-depth for Supabase: enable RLS on all public tables with zero anon/authenticated
-- policies so tables cannot be queried through the public Data API. The Express backend
-- connects server-side with its database credentials and enforces all RBAC.
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_subject_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE resources ENABLE ROW LEVEL SECURITY;
