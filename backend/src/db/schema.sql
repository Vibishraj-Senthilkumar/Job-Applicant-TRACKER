-- Job Applicant Tracker - PostgreSQL Schema

CREATE TABLE IF NOT EXISTS import_logs (
  id                       SERIAL PRIMARY KEY,
  file_name                VARCHAR(255) NOT NULL,
  total_rows               INTEGER NOT NULL DEFAULT 0,
  inserted_count           INTEGER NOT NULL DEFAULT 0,
  duplicate_in_file_count  INTEGER NOT NULL DEFAULT 0,
  duplicate_in_db_count    INTEGER NOT NULL DEFAULT 0,
  total_duplicate_count    INTEGER NOT NULL DEFAULT 0,
  invalid_email_count      INTEGER NOT NULL DEFAULT 0,
  status                   VARCHAR(20) NOT NULL DEFAULT 'completed',
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS applicants (
  id                SERIAL PRIMARY KEY,
  full_name         VARCHAR(150) NOT NULL,
  email             VARCHAR(255),
  email_normalized  VARCHAR(255) UNIQUE,
  phone             VARCHAR(50),
  job_role          VARCHAR(150) NOT NULL,
  city              VARCHAR(100) NOT NULL,
  experience_years  NUMERIC(4, 1),
  skills            TEXT,
  status            VARCHAR(30) NOT NULL DEFAULT 'New',
  is_email_valid    BOOLEAN NOT NULL DEFAULT FALSE,
  email_issue       VARCHAR(50),
  import_id         INTEGER REFERENCES import_logs(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast search, filtering, and pagination
CREATE INDEX IF NOT EXISTS idx_applicants_full_name_lower
  ON applicants (LOWER(full_name));

CREATE INDEX IF NOT EXISTS idx_applicants_job_role_lower
  ON applicants (LOWER(job_role));

CREATE INDEX IF NOT EXISTS idx_applicants_city_lower
  ON applicants (LOWER(city));

CREATE INDEX IF NOT EXISTS idx_applicants_is_email_valid
  ON applicants (is_email_valid);

CREATE INDEX IF NOT EXISTS idx_applicants_created_at
  ON applicants (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_import_logs_created_at
  ON import_logs (created_at DESC);

-- Tracks every applicant skipped as a duplicate during CSV imports
CREATE TABLE IF NOT EXISTS duplicate_removals (
  id                SERIAL PRIMARY KEY,
  import_id         INTEGER REFERENCES import_logs(id) ON DELETE CASCADE,
  full_name         VARCHAR(150) NOT NULL,
  email             VARCHAR(255),
  email_normalized  VARCHAR(255) NOT NULL,
  job_role          VARCHAR(150),
  city              VARCHAR(100),
  duplicate_source  VARCHAR(20) NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_duplicate_removals_import_id
  ON duplicate_removals (import_id);

CREATE INDEX IF NOT EXISTS idx_duplicate_removals_created_at
  ON duplicate_removals (created_at DESC);

