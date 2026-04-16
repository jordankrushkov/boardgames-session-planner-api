-- migrations/002_games_enrich.sql

ALTER TABLE games
  ADD COLUMN IF NOT EXISTS complexity     NUMERIC(4,2),
  ADD COLUMN IF NOT EXISTS users_rated    INTEGER,
  ADD COLUMN IF NOT EXISTS is_expansion   BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS artists        TEXT[],
  ADD COLUMN IF NOT EXISTS publishers     TEXT[],
  ADD COLUMN IF NOT EXISTS alternate_names TEXT[];

-- French translations override table
CREATE TABLE IF NOT EXISTS game_translations (
  id          SERIAL PRIMARY KEY,
  game_id     INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  language    TEXT NOT NULL,             -- 'fr', 'en', 'de', ...
  name        TEXT NOT NULL,
  source      TEXT NOT NULL DEFAULT 'manual'
              CHECK (source IN ('manual', 'import', 'community')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (game_id, language)
);

CREATE INDEX IF NOT EXISTS idx_game_translations_game
  ON game_translations(game_id);

CREATE INDEX IF NOT EXISTS idx_games_is_expansion
  ON games(is_expansion);

CREATE INDEX IF NOT EXISTS idx_games_bgg_rank
  ON games(bgg_rank)
  WHERE bgg_rank IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_games_complexity
  ON games(complexity)
  WHERE complexity IS NOT NULL;
