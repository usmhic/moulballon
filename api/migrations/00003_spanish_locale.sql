-- +goose Up
-- Spanish joins French, English and Arabic as an interface language.
ALTER TABLE users DROP CONSTRAINT users_locale_check;
ALTER TABLE users ADD CONSTRAINT users_locale_check CHECK (locale IN ('en', 'fr', 'ar', 'es'));

-- +goose Down
UPDATE users SET locale = 'fr' WHERE locale = 'es';
ALTER TABLE users DROP CONSTRAINT users_locale_check;
ALTER TABLE users ADD CONSTRAINT users_locale_check CHECK (locale IN ('en', 'fr', 'ar'));
