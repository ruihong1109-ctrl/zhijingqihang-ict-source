-- Append-only v14 migration. Apply before deploying the v14 API; no user data rewrite.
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
--> statement-breakpoint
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
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS role_attempts_owner ON role_attempts(user_id,course_id,created_at,id);
