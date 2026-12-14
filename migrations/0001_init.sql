CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,               -- Google account id (sub)
  email TEXT NOT NULL,
  name TEXT,
  picture TEXT,
  refresh_token_enc TEXT,            -- AES-GCM encrypted Google refresh token
  plan TEXT NOT NULL DEFAULT 'trial',-- trial | active | disabled
  trial_ends TEXT NOT NULL,          -- ISO date-time
  paid_until TEXT,                   -- ISO date-time, NULL = no end date
  agency_name TEXT,
  agency_logo TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen TEXT
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);
