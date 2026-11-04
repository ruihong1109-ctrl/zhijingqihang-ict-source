-- D1: apply as an explicit migration; requests never create or migrate tables.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  auth_provider TEXT NOT NULL CHECK(auth_provider IN ('local','sites')),
  site_subject TEXT UNIQUE,
  email TEXT,
  name TEXT NOT NULL,
  password_hash TEXT,
  profile_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK((auth_provider='local' AND password_hash IS NOT NULL AND site_subject IS NULL AND email IS NOT NULL)
    OR (auth_provider='sites' AND password_hash IS NULL AND site_subject IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS local_email_unique ON users(email) WHERE auth_provider='local';

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  auth_provider TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS enrollments (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL CHECK(course_id='ai-pm'),
  state_json TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
  mutation_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY(user_id,course_id)
);
CREATE TABLE IF NOT EXISTS diagnostics (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  phase TEXT NOT NULL CHECK(phase IN ('pre','post')),
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(user_id,course_id,phase),
  FOREIGN KEY(user_id,course_id) REFERENCES enrollments(user_id,course_id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS revision_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  before_json TEXT NOT NULL,
  after_json TEXT NOT NULL,
  saved_revision INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(user_id,course_id) REFERENCES enrollments(user_id,course_id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  mode TEXT NOT NULL CHECK(mode IN ('baseline','candidate')),
  run_json TEXT NOT NULL,
  config_json TEXT NOT NULL,
  saved_revision INTEGER NOT NULL,
  stale INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY(user_id,course_id) REFERENCES enrollments(user_id,course_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS runs_owner ON runs(user_id,course_id,created_at);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  role TEXT NOT NULL,
  message_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(user_id,course_id) REFERENCES enrollments(user_id,course_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS messages_owner_role ON messages(user_id,course_id,role,created_at);
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  day INTEGER NOT NULL CHECK(day BETWEEN 1 AND 5),
  evidence_json TEXT NOT NULL,
  saved_revision INTEGER NOT NULL,
  stale INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY(user_id,course_id) REFERENCES enrollments(user_id,course_id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS submission_current_day ON submissions(user_id,course_id,day) WHERE stale=0;
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  report_json TEXT NOT NULL,
  saved_revision INTEGER NOT NULL,
  stale INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY(user_id,course_id) REFERENCES enrollments(user_id,course_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS reports_owner ON reports(user_id,course_id,created_at);
CREATE TABLE IF NOT EXISTS artifacts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  source_version TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind='legacy-simulation'),
  created_at TEXT NOT NULL
);

-- No student-facing roster/grant API. Populate these through trusted administration.
CREATE TABLE IF NOT EXISTS classes (id TEXT PRIMARY KEY,name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS class_members (
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY(class_id,user_id)
);
CREATE TABLE IF NOT EXISTS teacher_class_grants (
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY(class_id,teacher_id)
);
CREATE TABLE IF NOT EXISTS catalog_versions (
  version INTEGER PRIMARY KEY AUTOINCREMENT,
  draft_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('draft','published')),
  created_by TEXT NOT NULL REFERENCES users(id),
  reviewed_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL,
  published_at TEXT
);
CREATE TABLE IF NOT EXISTS report_reviews (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL REFERENCES reports(id),
  reviewer_id TEXT NOT NULL REFERENCES users(id),
  scores_json TEXT NOT NULL,
  notes TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- Both counters change in ONE conditional SQL statement. Failed AI attempts consume a request.
-- UTC day; users_json keys are server-generated UUIDs, never client input.
CREATE TABLE IF NOT EXISTS ai_daily_usage (
  day TEXT PRIMARY KEY,
  total INTEGER NOT NULL CHECK(total>=0),
  users_json TEXT NOT NULL CHECK(json_valid(users_json))
);

-- v14 additions; mirrored in v14-backend.sql for existing D1 databases.
CREATE TABLE IF NOT EXISTS report_jobs (
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  token TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK(status IN ('pending','running','failed','ready')),
  evidence_version INTEGER NOT NULL DEFAULT 0,
  error_code TEXT,
  message TEXT,
  report_id TEXT REFERENCES reports(id),
  started_at TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY(user_id,course_id),
  FOREIGN KEY(user_id,course_id) REFERENCES enrollments(user_id,course_id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS role_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  role TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('succeeded','failed')),
  attempt_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(user_id,course_id) REFERENCES enrollments(user_id,course_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS role_attempts_owner ON role_attempts(user_id,course_id,created_at,id);
