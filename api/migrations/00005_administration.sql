-- +goose Up
-- The admin panel: suspended accounts, refunds made at the bank, and a log of
-- what admins did.
ALTER TABLE users ADD COLUMN suspended_at timestamptz;
ALTER TABLE users ADD COLUMN suspended_reason text;
ALTER TABLE payments ADD COLUMN refunded_at timestamptz;

CREATE TABLE admin_actions (
    id          uuid PRIMARY KEY DEFAULT uuidv7(),
    admin_id    uuid REFERENCES users (id) ON DELETE SET NULL,
    action      text NOT NULL,
    target_id   text NOT NULL,
    -- A copy of the name, so that the log still reads well once the target is gone.
    target_name text NOT NULL,
    detail      text NOT NULL DEFAULT '',
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_actions_recent ON admin_actions (created_at DESC);

CREATE INDEX bookings_created ON bookings (created_at);
CREATE INDEX users_created ON users (created_at);

-- +goose Down
DROP INDEX users_created;
DROP INDEX bookings_created;
DROP TABLE admin_actions;
ALTER TABLE payments DROP COLUMN refunded_at;
ALTER TABLE users DROP COLUMN suspended_reason;
ALTER TABLE users DROP COLUMN suspended_at;
