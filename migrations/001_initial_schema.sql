-- migrations/001_initial_schema.sql

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS schema_migrations (
  filename   TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE users (
  id             SERIAL PRIMARY KEY,
  email          TEXT NOT NULL UNIQUE,
  username       TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  avatar_url     TEXT,
  role           TEXT NOT NULL DEFAULT 'member'
                 CHECK (role IN ('member', 'admin')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE venues (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  address      TEXT,
  description  TEXT,
  type         TEXT NOT NULL DEFAULT 'public'
               CHECK (type IN ('public', 'private')),
  created_by   INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE venue_memberships (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  venue_id    INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  role        TEXT NOT NULL DEFAULT 'member'
              CHECK (role IN ('owner', 'admin', 'member')),
  invited_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, venue_id)
);

CREATE TABLE games (
  id                SERIAL PRIMARY KEY,
  bgg_id            INTEGER NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  year              INTEGER,
  description       TEXT,
  min_players       INTEGER,
  max_players       INTEGER,
  min_playtime      INTEGER,
  max_playtime      INTEGER,
  suggested_players INTEGER,
  bgg_rating        NUMERIC(4,2),
  bgg_rank          INTEGER,
  image_url         TEXT,
  thumbnail_url     TEXT,
  categories        TEXT[],
  mechanics         TEXT[],
  designers         TEXT[],
  embedding         vector(384),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE events (
  id          SERIAL PRIMARY KEY,
  venue_id    INTEGER NOT NULL REFERENCES venues(id) ON DELETE RESTRICT,
  created_by  INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title       TEXT NOT NULL,
  date        DATE NOT NULL,
  start_time  TIME,
  end_time    TIME,
  description TEXT,
  status      TEXT NOT NULL DEFAULT 'draft'
              CHECK (status IN ('draft', 'open', 'closed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tables (
  id           SERIAL PRIMARY KEY,
  event_id     INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  game_id      INTEGER NOT NULL REFERENCES games(id) ON DELETE RESTRICT,
  proposed_by  INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  seat_count   INTEGER NOT NULL CHECK (seat_count > 0),
  start_time   TIME,
  end_time     TIME,
  notes        TEXT,
  status       TEXT NOT NULL DEFAULT 'open'
               CHECK (status IN ('open', 'full', 'done', 'cancelled')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE table_seats (
  id          SERIAL PRIMARY KEY,
  table_id    INTEGER NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status      TEXT NOT NULL DEFAULT 'joined'
              CHECK (status IN ('invited', 'accepted', 'declined', 'joined')),
  invited_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (table_id, user_id),
  CHECK (invited_by IS NULL OR invited_by != user_id)
);

CREATE TABLE user_game_prefs (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id     INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  type        TEXT NOT NULL
              CHECK (type IN ('collection', 'wishlist', 'likes', 'top5')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, game_id, type)
);

CREATE TABLE game_ratings (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_id     INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  table_id    INTEGER REFERENCES tables(id) ON DELETE SET NULL,
  score       INTEGER NOT NULL CHECK (score BETWEEN 1 AND 10),
  review      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, game_id, table_id)
);

CREATE TABLE collection_interests (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL,
  owner_id    INTEGER NOT NULL,
  game_id     INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  seen_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_interest_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_interest_owner
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE (user_id, game_id, owner_id),
  CHECK (user_id != owner_id)
);

CREATE TABLE notifications (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type         TEXT NOT NULL
               CHECK (type IN (
                 'wishlist_owners_found',
                 'interest_received',
                 'seat_invited',
                 'seat_accepted',
                 'event_created'
               )),
  entity_type  TEXT NOT NULL,
  entity_id    INTEGER NOT NULL,
  actor_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  seen_at      TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_venue_memberships_user
  ON venue_memberships(user_id);

CREATE INDEX idx_venue_memberships_venue
  ON venue_memberships(venue_id);

CREATE INDEX idx_events_venue
  ON events(venue_id);

CREATE INDEX idx_events_date
  ON events(date);

CREATE INDEX idx_tables_event
  ON tables(event_id);

CREATE INDEX idx_table_seats_user
  ON table_seats(user_id);

CREATE INDEX idx_user_game_prefs_user
  ON user_game_prefs(user_id);

CREATE INDEX idx_user_game_prefs_game_type
  ON user_game_prefs(game_id, type);

CREATE INDEX idx_game_ratings_user
  ON game_ratings(user_id);

CREATE INDEX idx_collection_interests_owner_unseen
  ON collection_interests(owner_id)
  WHERE seen_at IS NULL;

CREATE INDEX idx_notifications_user_unseen
  ON notifications(user_id)
  WHERE seen_at IS NULL;