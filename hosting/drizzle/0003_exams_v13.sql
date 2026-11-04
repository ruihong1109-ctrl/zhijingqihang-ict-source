-- Explicit additive D1/SQLite migration. Apply AFTER the core users schema.
-- No approvals, staff grants or published questions are seeded here.
CREATE TABLE IF NOT EXISTS exam_questions (
  id TEXT PRIMARY KEY,
  version INTEGER NOT NULL CHECK(version>=1),
  status TEXT NOT NULL CHECK(status IN ('draft','reviewed','rejected','published','unpublished')),
  data_json TEXT NOT NULL CHECK(json_valid(data_json)),
  author_ids_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(author_ids_json)),
  mutation_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS exam_question_versions (
  question_id TEXT NOT NULL REFERENCES exam_questions(id),
  version INTEGER NOT NULL CHECK(version>=1),
  data_json TEXT NOT NULL CHECK(json_valid(data_json)),
  author_ids_json TEXT NOT NULL CHECK(json_valid(author_ids_json)),
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL,
  PRIMARY KEY(question_id,version)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS exam_reviews (
  question_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  reviewer_id TEXT NOT NULL REFERENCES users(id),
  decision TEXT NOT NULL CHECK(decision IN ('approve','reject')),
  notes TEXT NOT NULL,
  role_at_review TEXT NOT NULL CHECK(role_at_review IN ('teacher','admin')),
  reviewed_at TEXT NOT NULL,
  PRIMARY KEY(question_id,version,reviewer_id),
  FOREIGN KEY(question_id,version) REFERENCES exam_question_versions(question_id,version)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS exam_papers (
  id TEXT PRIMARY KEY,
  data_json TEXT NOT NULL CHECK(json_valid(data_json)),
  version INTEGER NOT NULL CHECK(version>=1),
  created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS exam_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK(mode IN ('practice','mock','wrong','sample')),
  status TEXT NOT NULL CHECK(status IN ('in_progress','submitted')),
  paper_id TEXT REFERENCES exam_papers(id),
  paper_version INTEGER,
  snapshot_json TEXT NOT NULL CHECK(json_valid(snapshot_json)),
  answers_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(answers_json)),
  result_json TEXT CHECK(result_json IS NULL OR json_valid(result_json)),
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
  mutation_id TEXT NOT NULL DEFAULT '',
  started_at INTEGER NOT NULL,
  deadline_at INTEGER,
  updated_at INTEGER NOT NULL,
  submitted_at INTEGER,
  submission_reason TEXT CHECK(submission_reason IN ('manual','timeout','self-report')),
  sample_version TEXT,
  CHECK((mode='mock' AND deadline_at IS NOT NULL) OR (mode!='mock' AND deadline_at IS NULL)),
  CHECK((status='in_progress' AND result_json IS NULL AND submitted_at IS NULL)
    OR (status='submitted' AND result_json IS NOT NULL AND submitted_at IS NOT NULL)),
  CHECK((mode='sample' AND sample_version IS NOT NULL) OR (mode!='sample' AND sample_version IS NULL))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS exam_attempts_owner ON exam_attempts(user_id,started_at DESC,id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS exam_answer_versions (
  attempt_id TEXT NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL CHECK(revision>=0),
  answers_json TEXT NOT NULL CHECK(json_valid(answers_json)),
  created_at INTEGER NOT NULL,
  PRIMARY KEY(attempt_id,revision)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS exam_wrong (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES exam_questions(id),
  question_version INTEGER NOT NULL,
  last_attempt_id TEXT NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  wrong_count INTEGER NOT NULL DEFAULT 0 CHECK(wrong_count>=0),
  resolved INTEGER NOT NULL DEFAULT 0 CHECK(resolved IN (0,1)),
  last_seen_at INTEGER NOT NULL,
  PRIMARY KEY(user_id,question_id)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS exam_appeals (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  attempt_id TEXT NOT NULL REFERENCES exam_attempts(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  question_version INTEGER NOT NULL,
  reason TEXT NOT NULL,
  response TEXT,
  resolved_by TEXT REFERENCES users(id),
  resolved_at TEXT,
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
  mutation_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','resolved')),
  created_at TEXT NOT NULL,
  FOREIGN KEY(question_id,question_version) REFERENCES exam_question_versions(question_id,version),
  UNIQUE(user_id,attempt_id,question_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS exam_appeals_owner ON exam_appeals(user_id,created_at DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS exam_events (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details_json TEXT NOT NULL CHECK(json_valid(details_json)),
  created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS exam_events_target ON exam_events(target_id,created_at);
