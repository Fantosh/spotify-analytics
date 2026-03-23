-- ============================================================
--  Spotify Analytics – PostgreSQL Schema
--  Run once to initialise the database
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(255) UNIQUE,
    password_hash   TEXT,                         -- NULL for Spotify-only accounts
    spotify_id      VARCHAR(255) UNIQUE,
    display_name    VARCHAR(255),
    avatar_url      TEXT,
    role            VARCHAR(20) CHECK (role IN ('listener','creator')) DEFAULT NULL,
    access_token    TEXT,                         -- Spotify OAuth access token
    refresh_token   TEXT,                         -- Spotify OAuth refresh token
    token_expires_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_spotify_id ON users(spotify_id);
CREATE INDEX IF NOT EXISTS idx_users_email      ON users(email);

-- ============================================================
-- SESSIONS  (JWT-like server-side sessions)
-- ============================================================
CREATE TABLE IF NOT EXISTS user_sessions (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  TEXT NOT NULL UNIQUE,             -- SHA-256 of the bearer token
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_token   ON user_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON user_sessions(user_id);

-- ============================================================
-- CACHED TOP TRACKS  (refreshed from Spotify API)
-- ============================================================
CREATE TABLE IF NOT EXISTS cached_top_tracks (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    time_range      VARCHAR(20) NOT NULL CHECK (time_range IN ('short_term','medium_term','long_term')),
    rank_position   SMALLINT NOT NULL,
    spotify_track_id VARCHAR(255) NOT NULL,
    track_name      VARCHAR(500),
    artist_name     VARCHAR(500),
    album_name      VARCHAR(500),
    duration_ms     INTEGER,
    popularity      SMALLINT,
    album_image_url TEXT,
    play_count      INTEGER DEFAULT 0,            -- estimated from listening history
    cached_at       TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, time_range, rank_position)
);

CREATE INDEX IF NOT EXISTS idx_top_tracks_user ON cached_top_tracks(user_id, time_range);

-- ============================================================
-- CACHED TOP ARTISTS
-- ============================================================
CREATE TABLE IF NOT EXISTS cached_top_artists (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    time_range      VARCHAR(20) NOT NULL CHECK (time_range IN ('short_term','medium_term','long_term')),
    rank_position   SMALLINT NOT NULL,
    spotify_artist_id VARCHAR(255) NOT NULL,
    artist_name     VARCHAR(500),
    genres          TEXT[],                       -- array of genre strings
    popularity      SMALLINT,
    followers       INTEGER,
    image_url       TEXT,
    play_count      INTEGER DEFAULT 0,
    cached_at       TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, time_range, rank_position)
);

CREATE INDEX IF NOT EXISTS idx_top_artists_user ON cached_top_artists(user_id, time_range);

-- ============================================================
-- AUDIO FEATURES  (per track, for uniqueness calculation)
-- ============================================================
CREATE TABLE IF NOT EXISTS audio_features (
    spotify_track_id VARCHAR(255) PRIMARY KEY,
    danceability     NUMERIC(5,4),
    energy           NUMERIC(5,4),
    acousticness     NUMERIC(5,4),
    instrumentalness NUMERIC(5,4),
    liveness         NUMERIC(5,4),
    valence          NUMERIC(5,4),
    speechiness      NUMERIC(5,4),
    tempo            NUMERIC(6,2),
    loudness         NUMERIC(6,3),
    time_signature   SMALLINT,
    key              SMALLINT,
    mode             SMALLINT,
    cached_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- LISTENING HISTORY SNAPSHOTS  (monthly aggregates)
-- ============================================================
CREATE TABLE IF NOT EXISTS listening_history (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    month_year  VARCHAR(7) NOT NULL,              -- e.g. '2025-01'
    hours       NUMERIC(8,2) DEFAULT 0,
    track_count INTEGER DEFAULT 0,
    artist_count INTEGER DEFAULT 0,
    updated_at  TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, month_year)
);

CREATE INDEX IF NOT EXISTS idx_listening_hist_user ON listening_history(user_id);

-- ============================================================
-- USER GENRE DISTRIBUTION  (derived from top tracks/artists)
-- ============================================================
CREATE TABLE IF NOT EXISTS user_genre_distribution (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    genre       VARCHAR(255) NOT NULL,
    percentage  NUMERIC(5,2),
    track_count INTEGER DEFAULT 0,
    time_range  VARCHAR(20) DEFAULT 'medium_term',
    updated_at  TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, genre, time_range)
);

CREATE INDEX IF NOT EXISTS idx_genre_dist_user ON user_genre_distribution(user_id);

-- ============================================================
-- UNIQUENESS SCORES
-- ============================================================
CREATE TABLE IF NOT EXISTS uniqueness_scores (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    overall_score       NUMERIC(5,2),             -- 0-100
    danceability_score  NUMERIC(5,2),
    energy_score        NUMERIC(5,2),
    acousticness_score  NUMERIC(5,2),
    instrumentalness_score NUMERIC(5,2),
    liveness_score      NUMERIC(5,2),
    valence_score       NUMERIC(5,2),
    percentile          NUMERIC(5,2),             -- % of users less unique
    computed_at         TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- GLOBAL BASELINE  (stock data – used for comparisons)
-- ============================================================
CREATE TABLE IF NOT EXISTS global_baseline (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    metric_key      VARCHAR(100) NOT NULL UNIQUE,
    metric_value    NUMERIC(12,4),
    description     TEXT,
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- CREATOR TRACK STREAMS  (for creator dashboard)
-- ============================================================
CREATE TABLE IF NOT EXISTS creator_track_streams (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    spotify_track_id VARCHAR(255),
    track_name      VARCHAR(500),
    month_year      VARCHAR(7) NOT NULL,
    streams         INTEGER DEFAULT 0,
    saves           INTEGER DEFAULT 0,
    playlist_adds   INTEGER DEFAULT 0,
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, spotify_track_id, month_year)
);

CREATE INDEX IF NOT EXISTS idx_creator_streams_user ON creator_track_streams(user_id);

-- ============================================================
-- CREATOR AUDIENCE INSIGHTS
-- ============================================================
CREATE TABLE IF NOT EXISTS creator_audience (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    country_code    VARCHAR(5),
    country_name    VARCHAR(100),
    listener_count  INTEGER DEFAULT 0,
    age_group_18_24 NUMERIC(5,2) DEFAULT 0,
    age_group_25_34 NUMERIC(5,2) DEFAULT 0,
    age_group_35_44 NUMERIC(5,2) DEFAULT 0,
    age_group_45_plus NUMERIC(5,2) DEFAULT 0,
    gender_male     NUMERIC(5,2) DEFAULT 0,
    gender_female   NUMERIC(5,2) DEFAULT 0,
    gender_other    NUMERIC(5,2) DEFAULT 0,
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, country_code)
);

CREATE INDEX IF NOT EXISTS idx_creator_audience_user ON creator_audience(user_id);

-- ============================================================
-- SEED GLOBAL BASELINE DATA
-- ============================================================
INSERT INTO global_baseline (metric_key, metric_value, description) VALUES
    ('avg_danceability',        0.6500, 'Global average danceability (0-1)'),
    ('avg_energy',              0.6200, 'Global average energy (0-1)'),
    ('avg_acousticness',        0.3500, 'Global average acousticness (0-1)'),
    ('avg_instrumentalness',    0.1500, 'Global average instrumentalness (0-1)'),
    ('avg_liveness',            0.1900, 'Global average liveness (0-1)'),
    ('avg_valence',             0.5000, 'Global average valence (0-1)'),
    ('avg_speechiness',         0.0850, 'Global average speechiness (0-1)'),
    ('avg_tempo',               120.00, 'Global average tempo (BPM)'),
    ('avg_listening_hours_month',42.00, 'Global avg hours listened per month'),
    ('avg_unique_artists_month', 35.00, 'Global avg unique artists per month'),
    ('avg_genres_month',         8.00,  'Global avg distinct genres per month'),
    ('popularity_mainstream_threshold', 70.00, 'Track popularity >= this = mainstream'),
    ('total_indexed_users',     1000000, 'Total users in baseline index')
ON CONFLICT (metric_key) DO NOTHING;
