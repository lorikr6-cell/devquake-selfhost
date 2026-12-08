-- =============================================================================
-- venue 0015 — Reservations (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0014:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- reservations: a booking for a day and time (the venue's own wall-clock day and time, like its
-- opening hours: not a UTC instant), a party size, a guest's name and optional phone and note,
-- and optionally a table. The scheduled run deletes a reservation 30 days after its day (it holds
-- a guest's name and phone). SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS reservations (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  venue_id    INT UNSIGNED  NOT NULL,
  day         DATE          NOT NULL,
  at_time     TIME          NOT NULL,
  party_size  SMALLINT UNSIGNED NOT NULL,
  table_id    INT UNSIGNED  NULL,
  table_name  VARCHAR(40)   NULL,
  guest_name  VARCHAR(80)   NOT NULL,
  phone       VARCHAR(40)   NULL,
  note        VARCHAR(200)  NULL,
  status      ENUM('booked', 'seated', 'cancelled', 'no_show') NOT NULL DEFAULT 'booked',
  created_by  VARCHAR(80)   NOT NULL,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_reservations_day (venue_id, day, at_time),
  CONSTRAINT fk_reservations_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0015_venue_reservations');
