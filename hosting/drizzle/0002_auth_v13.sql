-- Append after schema.sql in an explicit local/D1 migration. Never run in a request.
-- Keep every users row, primary key, constraint and learning archive unchanged.
PRAGMA foreign_keys = ON;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_identities (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK(provider IN ('email','sites')),
  subject TEXT NOT NULL,
  label TEXT NOT NULL,
  password_hash TEXT,
  verified_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(provider,subject),
  UNIQUE(user_id,provider),
  CHECK((provider='email' AND password_hash IS NOT NULL AND verified_at IS NULL)
    OR (provider='sites' AND password_hash IS NULL))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_session_identities (
  token_hash TEXT PRIMARY KEY REFERENCES sessions(token_hash) ON DELETE CASCADE,
  identity_id TEXT NOT NULL REFERENCES auth_identities(id) ON DELETE CASCADE,
  deployment_mode TEXT NOT NULL CHECK(deployment_mode IN ('local','sites'))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS auth_sessions_identity ON auth_session_identities(identity_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_consents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  identity_id TEXT NOT NULL REFERENCES auth_identities(id) ON DELETE CASCADE,
  privacy_version TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK(purpose IN ('registration','identity_binding')),
  accepted_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS auth_consents_user ON auth_consents(user_id,accepted_at);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_rate_limits (
  scope TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL CHECK(attempts>0),
  expires_at INTEGER NOT NULL,
  PRIMARY KEY(scope,key_hash)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS auth_rate_expiry ON auth_rate_limits(expires_at);
--> statement-breakpoint
-- Legacy passwords stay usable; a password does not verify ownership of a mailbox.
INSERT INTO auth_identities(id,user_id,provider,subject,label,password_hash,verified_at,created_at,updated_at)
  SELECT 'legacy-email:'||id,id,'email',lower(trim(email)),lower(trim(email)),password_hash,NULL,created_at,updated_at
  FROM users WHERE auth_provider='local'
  ON CONFLICT(provider,subject) DO NOTHING;
--> statement-breakpoint
-- Sites is keyed by its stable subject, never by email.
INSERT INTO auth_identities(id,user_id,provider,subject,label,password_hash,verified_at,created_at,updated_at)
  SELECT 'legacy-sites:'||id,id,'sites',site_subject,coalesce(email,'ChatGPT'),NULL,created_at,created_at,updated_at
  FROM users WHERE auth_provider='sites'
  ON CONFLICT(provider,subject) DO NOTHING;
--> statement-breakpoint
-- A readiness marker is written only after all tables/backfills have succeeded.
CREATE TABLE IF NOT EXISTS auth_v13_schema (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL);
--> statement-breakpoint
INSERT INTO auth_v13_schema(id,version) VALUES(1,1) ON CONFLICT(id) DO NOTHING;
