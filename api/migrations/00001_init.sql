-- +goose Up
-- Contrib extensions shipped with every PostgreSQL distribution (no PostGIS needed).
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS cube;
CREATE EXTENSION IF NOT EXISTS earthdistance;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ---------------------------------------------------------------------------
-- Geography: regions and cities. Expansion = inserting rows / flipping `active`.
-- ---------------------------------------------------------------------------
CREATE TABLE regions (
    id   text PRIMARY KEY,
    name text NOT NULL
);

CREATE TABLE cities (
    id        text PRIMARY KEY,
    region_id text NOT NULL REFERENCES regions (id),
    name      text NOT NULL,
    name_fr   text NOT NULL,
    name_ar   text NOT NULL,
    lat       double precision NOT NULL,
    lng       double precision NOT NULL,
    active    boolean NOT NULL DEFAULT false,
    sort      integer NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------------------
-- Accounts
-- ---------------------------------------------------------------------------
CREATE TABLE users (
    id               uuid PRIMARY KEY DEFAULT uuidv7(),
    email            citext NOT NULL UNIQUE,
    password_hash    text NOT NULL,
    display_name     text NOT NULL CHECK (char_length(display_name) BETWEEN 2 AND 60),
    role             text NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'owner', 'admin')),
    phone            text,
    bio              text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 500),
    avatar_url       text,
    city_id          text REFERENCES cities (id),
    locale           text NOT NULL DEFAULT 'fr' CHECK (locale IN ('en', 'fr', 'ar')),
    positions        text[] NOT NULL DEFAULT '{}',
    skill_level      text NOT NULL DEFAULT 'intermediate'
        CHECK (skill_level IN ('beginner', 'intermediate', 'advanced', 'competitive')),
    experience_years integer NOT NULL DEFAULT 0 CHECK (experience_years BETWEEN 0 AND 60),
    preferred_foot   text CHECK (preferred_foot IN ('left', 'right', 'both')),
    created_at       timestamptz NOT NULL DEFAULT now(),
    updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX users_display_name_trgm ON users USING gin (display_name gin_trgm_ops);
CREATE INDEX users_city ON users (city_id);

CREATE TABLE refresh_tokens (
    id          uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id     uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    family_id   uuid NOT NULL,
    token_hash  bytea NOT NULL UNIQUE,
    expires_at  timestamptz NOT NULL,
    revoked_at  timestamptz,
    replaced_by uuid,
    user_agent  text NOT NULL DEFAULT '',
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX refresh_tokens_user ON refresh_tokens (user_id);
CREATE INDEX refresh_tokens_family ON refresh_tokens (family_id);

CREATE TABLE password_resets (
    token_hash bytea PRIMARY KEY,
    user_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    used_at    timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE devices (
    id           uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id      uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    platform     text NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
    token        text NOT NULL UNIQUE,
    created_at   timestamptz NOT NULL DEFAULT now(),
    last_seen_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Social graph
-- ---------------------------------------------------------------------------
CREATE TABLE connections (
    id           uuid PRIMARY KEY DEFAULT uuidv7(),
    requester_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    addressee_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status       text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
    created_at   timestamptz NOT NULL DEFAULT now(),
    accepted_at  timestamptz,
    CHECK (requester_id <> addressee_id)
);
CREATE UNIQUE INDEX connections_pair
    ON connections (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id));
CREATE INDEX connections_addressee ON connections (addressee_id);

CREATE TABLE endorsements (
    endorser_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    endorsee_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    skill       text NOT NULL CHECK (skill IN ('passing', 'shooting', 'dribbling', 'defending',
                                                'goalkeeping', 'speed', 'teamwork', 'fair_play')),
    created_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (endorsee_id, skill, endorser_id),
    CHECK (endorser_id <> endorsee_id)
);

-- ---------------------------------------------------------------------------
-- Venues (stadiums), pitches, photos, opening hours, closures
-- ---------------------------------------------------------------------------
CREATE TABLE venues (
    id          uuid PRIMARY KEY DEFAULT uuidv7(),
    owner_id    uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    name        text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 100),
    description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
    address     text NOT NULL,
    city_id     text NOT NULL REFERENCES cities (id),
    lat         double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng         double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
    phone       text,
    amenities   text[] NOT NULL DEFAULT '{}',
    status      text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'suspended')),
    timezone    text NOT NULL DEFAULT 'Africa/Casablanca',
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX venues_earth ON venues USING gist (ll_to_earth(lat, lng)) WHERE status = 'published';
CREATE INDEX venues_city ON venues (city_id) WHERE status = 'published';
CREATE INDEX venues_owner ON venues (owner_id);
CREATE INDEX venues_name_trgm ON venues USING gin (name gin_trgm_ops);

CREATE TABLE venue_photos (
    id          uuid PRIMARY KEY DEFAULT uuidv7(),
    venue_id    uuid NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    url         text NOT NULL,
    storage_key text NOT NULL,
    position    integer NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX venue_photos_venue ON venue_photos (venue_id, position);

-- Weekly opening hours, minutes since local midnight. weekday: 0 = Sunday … 6 = Saturday.
CREATE TABLE opening_hours (
    venue_id  uuid NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    weekday   smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
    opens_at  smallint NOT NULL CHECK (opens_at BETWEEN 0 AND 1439),
    closes_at smallint NOT NULL CHECK (closes_at BETWEEN 1 AND 1440),
    PRIMARY KEY (venue_id, weekday),
    CHECK (closes_at > opens_at)
);

CREATE TABLE pitches (
    id                   uuid PRIMARY KEY DEFAULT uuidv7(),
    venue_id             uuid NOT NULL REFERENCES venues (id) ON DELETE CASCADE,
    name                 text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
    format               text NOT NULL CHECK (format IN ('5v5', '6v6', '7v7', '8v8', '11v11')),
    surface              text NOT NULL CHECK (surface IN ('artificial_turf', 'natural_grass', 'indoor', 'futsal_court')),
    covered              boolean NOT NULL DEFAULT false,
    lit                  boolean NOT NULL DEFAULT true,
    price_per_hour_cents integer NOT NULL CHECK (price_per_hour_cents >= 0),
    slot_minutes         integer NOT NULL DEFAULT 60 CHECK (slot_minutes IN (60, 90, 120)),
    active               boolean NOT NULL DEFAULT true,
    created_at           timestamptz NOT NULL DEFAULT now(),
    updated_at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX pitches_venue ON pitches (venue_id);

CREATE TABLE pitch_closures (
    id         uuid PRIMARY KEY DEFAULT uuidv7(),
    pitch_id   uuid NOT NULL REFERENCES pitches (id) ON DELETE CASCADE,
    starts_at  timestamptz NOT NULL,
    ends_at    timestamptz NOT NULL,
    reason     text NOT NULL DEFAULT '',
    created_by uuid NOT NULL REFERENCES users (id),
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (ends_at > starts_at)
);
CREATE INDEX pitch_closures_range ON pitch_closures USING gist (pitch_id, tstzrange(starts_at, ends_at));

-- ---------------------------------------------------------------------------
-- Bookings and payments
-- ---------------------------------------------------------------------------
CREATE TABLE bookings (
    id             uuid PRIMARY KEY DEFAULT uuidv7(),
    pitch_id       uuid NOT NULL REFERENCES pitches (id) ON DELETE RESTRICT,
    booker_id      uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    starts_at      timestamptz NOT NULL,
    ends_at        timestamptz NOT NULL,
    status         text NOT NULL CHECK (status IN ('pending_payment', 'confirmed', 'cancelled',
                                                   'completed', 'no_show', 'expired')),
    payment_method text NOT NULL CHECK (payment_method IN ('cash', 'online')),
    price_cents    integer NOT NULL CHECK (price_cents >= 0),
    currency       text NOT NULL DEFAULT 'MAD',
    notes          text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 500),
    cancelled_at   timestamptz,
    cancelled_by   uuid REFERENCES users (id),
    cancel_reason  text,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now(),
    CHECK (ends_at > starts_at),
    -- The database itself guarantees a pitch can never be double-booked.
    CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
        pitch_id WITH =,
        tstzrange(starts_at, ends_at, '[)') WITH &&
    ) WHERE (status IN ('pending_payment', 'confirmed'))
);
CREATE INDEX bookings_booker ON bookings (booker_id, starts_at DESC);
CREATE INDEX bookings_pitch_time ON bookings (pitch_id, starts_at);
CREATE INDEX bookings_pending ON bookings (created_at) WHERE status = 'pending_payment';

CREATE TABLE payments (
    id           uuid PRIMARY KEY DEFAULT uuidv7(),
    booking_id   uuid NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
    provider     text NOT NULL,
    order_id     text NOT NULL UNIQUE,
    amount_cents integer NOT NULL CHECK (amount_cents >= 0),
    currency     text NOT NULL DEFAULT 'MAD',
    status       text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed')),
    provider_ref text,
    payload      jsonb NOT NULL DEFAULT '{}',
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payments_booking ON payments (booking_id);

-- ---------------------------------------------------------------------------
-- Groups (private communities) and recurring schedules
-- ---------------------------------------------------------------------------
CREATE TABLE groups (
    id          uuid PRIMARY KEY DEFAULT uuidv7(),
    name        text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
    description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
    owner_id    uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    city_id     text REFERENCES cities (id),
    invite_code text NOT NULL UNIQUE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE group_members (
    group_id  uuid NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
    user_id   uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role      text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
    joined_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (group_id, user_id)
);
CREATE INDEX group_members_user ON group_members (user_id);

CREATE TABLE group_invitations (
    id           uuid PRIMARY KEY DEFAULT uuidv7(),
    group_id     uuid NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
    inviter_id   uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    invitee_id   uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status       text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
    created_at   timestamptz NOT NULL DEFAULT now(),
    responded_at timestamptz
);
CREATE UNIQUE INDEX group_invitations_pending ON group_invitations (group_id, invitee_id) WHERE status = 'pending';
CREATE INDEX group_invitations_invitee ON group_invitations (invitee_id) WHERE status = 'pending';

CREATE TABLE group_schedules (
    id               uuid PRIMARY KEY DEFAULT uuidv7(),
    group_id         uuid NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
    created_by       uuid NOT NULL REFERENCES users (id),
    title            text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 80),
    weekday          smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
    start_minute     smallint NOT NULL CHECK (start_minute BETWEEN 0 AND 1439),
    duration_minutes integer NOT NULL CHECK (duration_minutes BETWEEN 30 AND 240),
    format           text NOT NULL CHECK (format IN ('5v5', '6v6', '7v7', '8v8', '11v11')),
    skill_level      text NOT NULL DEFAULT 'any'
        CHECK (skill_level IN ('any', 'beginner', 'intermediate', 'advanced', 'competitive')),
    max_players      integer NOT NULL CHECK (max_players BETWEEN 2 AND 30),
    venue_id         uuid REFERENCES venues (id) ON DELETE SET NULL,
    location_name    text NOT NULL DEFAULT '',
    lat              double precision NOT NULL,
    lng              double precision NOT NULL,
    city_id          text NOT NULL REFERENCES cities (id),
    timezone         text NOT NULL DEFAULT 'Africa/Casablanca',
    active           boolean NOT NULL DEFAULT true,
    created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX group_schedules_group ON group_schedules (group_id);

-- ---------------------------------------------------------------------------
-- Games (pick-up matches)
-- ---------------------------------------------------------------------------
CREATE TABLE games (
    id                     uuid PRIMARY KEY DEFAULT uuidv7(),
    organizer_id           uuid NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    title                  text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 80),
    description            text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
    starts_at              timestamptz NOT NULL,
    duration_minutes       integer NOT NULL CHECK (duration_minutes BETWEEN 30 AND 240),
    format                 text NOT NULL CHECK (format IN ('5v5', '6v6', '7v7', '8v8', '11v11')),
    skill_level            text NOT NULL DEFAULT 'any'
        CHECK (skill_level IN ('any', 'beginner', 'intermediate', 'advanced', 'competitive')),
    max_players            integer NOT NULL CHECK (max_players BETWEEN 2 AND 30),
    city_id                text NOT NULL REFERENCES cities (id),
    venue_id               uuid REFERENCES venues (id) ON DELETE SET NULL,
    booking_id             uuid REFERENCES bookings (id) ON DELETE SET NULL,
    location_name          text NOT NULL DEFAULT '',
    lat                    double precision NOT NULL,
    lng                    double precision NOT NULL,
    visibility             text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'group', 'private')),
    group_id               uuid REFERENCES groups (id) ON DELETE CASCADE,
    schedule_id            uuid REFERENCES group_schedules (id) ON DELETE SET NULL,
    price_per_player_cents integer NOT NULL DEFAULT 0 CHECK (price_per_player_cents >= 0),
    status                 text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'cancelled', 'completed')),
    reminder_sent_at       timestamptz,
    created_at             timestamptz NOT NULL DEFAULT now(),
    updated_at             timestamptz NOT NULL DEFAULT now(),
    CHECK (visibility <> 'group' OR group_id IS NOT NULL),
    UNIQUE (schedule_id, starts_at)
);
CREATE INDEX games_earth ON games USING gist (ll_to_earth(lat, lng)) WHERE status = 'open' AND visibility = 'public';
CREATE INDEX games_public_upcoming ON games (city_id, starts_at) WHERE status = 'open' AND visibility = 'public';
CREATE INDEX games_group ON games (group_id, starts_at);
CREATE INDEX games_organizer ON games (organizer_id, starts_at DESC);

CREATE TABLE game_participants (
    game_id    uuid NOT NULL REFERENCES games (id) ON DELETE CASCADE,
    user_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status     text NOT NULL CHECK (status IN ('joined', 'waitlisted', 'invited')),
    invited_by uuid REFERENCES users (id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (game_id, user_id)
);
CREATE INDEX game_participants_user ON game_participants (user_id);

-- ---------------------------------------------------------------------------
-- Notifications (rendered client-side from kind + data, so they are localisable)
-- ---------------------------------------------------------------------------
CREATE TABLE notifications (
    id         uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    kind       text NOT NULL,
    data       jsonb NOT NULL DEFAULT '{}',
    read_at    timestamptz,
    pushed_at  timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user ON notifications (user_id, created_at DESC);
CREATE INDEX notifications_unpushed ON notifications (created_at) WHERE pushed_at IS NULL;

-- +goose Down
DROP TABLE IF EXISTS notifications, game_participants, games, group_schedules, group_invitations,
    group_members, groups, payments, bookings, pitch_closures, pitches, opening_hours, venue_photos,
    venues, endorsements, connections, devices, password_resets, refresh_tokens, users, cities, regions;
