CREATE TABLE IF NOT EXISTS news_previews (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), token TEXT NOT NULL,
 config_json TEXT NOT NULL, kind TEXT NOT NULL, task_id TEXT,
 expected_revision INTEGER, expires_at TEXT NOT NULL, created_at TEXT NOT NULL,
 confirmed_task_id TEXT
);
CREATE TABLE IF NOT EXISTS news_tasks (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), case_id TEXT NOT NULL DEFAULT 'ai-news-assistant',
 config_json TEXT NOT NULL, fingerprint TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('active','paused','deleted')),
 next_run_at TEXT NOT NULL, last_run_at TEXT, last_error_json TEXT,
 revision INTEGER NOT NULL DEFAULT 1, claim_id TEXT, claim_until TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS news_task_unique_live ON news_tasks(user_id,fingerprint) WHERE status!='deleted';
CREATE INDEX IF NOT EXISTS news_task_due ON news_tasks(status,next_run_at);
CREATE TABLE IF NOT EXISTS news_runs (
 id TEXT PRIMARY KEY, task_id TEXT NOT NULL REFERENCES news_tasks(id), user_id TEXT NOT NULL REFERENCES users(id),
 trigger TEXT NOT NULL CHECK(trigger IN ('manual','scheduled')),
 occurrence_at TEXT NOT NULL, status TEXT NOT NULL,
 task_revision INTEGER NOT NULL, started_at TEXT NOT NULL, finished_at TEXT,
 error_json TEXT, trace_json TEXT NOT NULL DEFAULT '[]', brief_id TEXT,
 UNIQUE(task_id,trigger,occurrence_at)
);
CREATE INDEX IF NOT EXISTS news_run_owner ON news_runs(user_id,started_at);
CREATE TABLE IF NOT EXISTS news_briefs (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), task_id TEXT REFERENCES news_tasks(id), run_id TEXT REFERENCES news_runs(id),
 status TEXT NOT NULL, summary TEXT NOT NULL, items_json TEXT NOT NULL,
 trace_json TEXT NOT NULL, window_json TEXT NOT NULL, trigger TEXT NOT NULL,
 model_json TEXT, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS news_brief_owner ON news_briefs(user_id,created_at);
CREATE TABLE IF NOT EXISTS news_deliveries (
 task_id TEXT NOT NULL REFERENCES news_tasks(id), item_id TEXT NOT NULL, brief_id TEXT NOT NULL REFERENCES news_briefs(id),
 delivered_at TEXT NOT NULL, PRIMARY KEY(task_id,item_id)
);
CREATE TABLE IF NOT EXISTS news_items (
 id TEXT PRIMARY KEY, source_id TEXT NOT NULL, url TEXT UNIQUE NOT NULL,
 title TEXT NOT NULL, excerpt TEXT NOT NULL, published_at TEXT NOT NULL,
 fetched_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS news_actions (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
 task_id TEXT REFERENCES news_tasks(id), action TEXT NOT NULL,
 config_json TEXT, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS news_action_owner ON news_actions(user_id,created_at);
CREATE TABLE IF NOT EXISTS news_rate_windows (
 user_id TEXT NOT NULL REFERENCES users(id), action TEXT NOT NULL,
 minute TEXT NOT NULL, count INTEGER NOT NULL,
 PRIMARY KEY(user_id,action,minute)
);
