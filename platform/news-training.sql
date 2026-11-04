CREATE TABLE IF NOT EXISTS news_training (
 user_id TEXT PRIMARY KEY REFERENCES users(id),
 case_id TEXT NOT NULL DEFAULT 'ai-news-assistant',
 state_json TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS news_training_reviews (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id),
 role TEXT NOT NULL,
 message TEXT NOT NULL,
 reply TEXT NOT NULL DEFAULT '',
 saved_revision INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('running','succeeded','failed')),
 model_json TEXT,
 trace_json TEXT NOT NULL DEFAULT '[]',
 error_json TEXT,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS news_training_review_owner ON news_training_reviews(user_id,created_at);
CREATE TABLE IF NOT EXISTS news_training_submissions (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES users(id),
 saved_revision INTEGER NOT NULL,
 snapshot_json TEXT NOT NULL,
 feedback_json TEXT NOT NULL,
 created_at TEXT NOT NULL,
 UNIQUE(user_id,saved_revision)
);
