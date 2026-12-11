CREATE TABLE IF NOT EXISTS developers (
  username TEXT PRIMARY KEY,
  avatar_url TEXT NOT NULL,
  name TEXT,
  public_repos INTEGER DEFAULT 0,
  followers INTEGER DEFAULT 0,
  commits_2026 INTEGER DEFAULT 0,
  top_language TEXT NOT NULL,
  hero_class TEXT NOT NULL,
  hero_title TEXT NOT NULL,
  level INTEGER NOT NULL,
  xp INTEGER NOT NULL,
  attack INTEGER NOT NULL,
  defense INTEGER NOT NULL,
  speed INTEGER NOT NULL,
  signature_weapon TEXT NOT NULL,
  saga TEXT NOT NULL,
  roast TEXT NOT NULL,
  quest_2027 TEXT NOT NULL,
  models_used JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS battles (
  id SERIAL PRIMARY KEY,
  challenger TEXT NOT NULL REFERENCES developers(username) ON DELETE CASCADE,
  opponent TEXT NOT NULL REFERENCES developers(username) ON DELETE CASCADE,
  winner TEXT NOT NULL,
  commentary TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_developers_xp ON developers(xp DESC);