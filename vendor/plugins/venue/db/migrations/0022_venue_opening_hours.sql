-- =============================================================================
-- venue 0022 — Opening hours and freeing a table when its bill is paid (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0021:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- opening_hours: one row per weekday (0 = Monday … 6 = Sunday) with the venue's own wall-clock opening and
-- closing time (like reservations: the venue's time zone is not stored); NULL times mean closed that day. A
-- venue with no rows is treated as open every day 10:00-23:00. Online booking offers only times inside them.
-- reservations: a new status `done` (the party came and paid: the table is free again).
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS opening_hours (
  venue_id  INT UNSIGNED  NOT NULL,
  weekday   TINYINT UNSIGNED NOT NULL,
  opens     TIME          NULL,
  closes    TIME          NULL,
  PRIMARY KEY (venue_id, weekday),
  CONSTRAINT fk_opening_hours_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE reservations
  MODIFY COLUMN status ENUM('requested', 'booked', 'seated', 'cancelled', 'no_show', 'declined', 'done')
    NOT NULL DEFAULT 'booked';

INSERT IGNORE INTO schema_migrations (version) VALUES ('0022_venue_opening_hours');
