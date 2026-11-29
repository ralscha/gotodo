-- +goose Up
ALTER TABLE todo ADD COLUMN completed boolean NOT NULL DEFAULT false;

-- +goose Down
ALTER TABLE todo DROP COLUMN completed;
