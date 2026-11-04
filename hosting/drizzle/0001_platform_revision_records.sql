-- Preserve the verified initial migration; provide the revision history table
-- already read and written by runtime/platform/storage.mjs.
CREATE TABLE IF NOT EXISTS revision_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  before_json TEXT NOT NULL,
  after_json TEXT NOT NULL,
  saved_revision INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(user_id, course_id) REFERENCES enrollments(user_id, course_id) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS revision_records_owner ON revision_records(user_id, course_id, saved_revision);
