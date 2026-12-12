-- =============================================================================
-- venue 0046 — Visit numbers of the venue page (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0045:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venue_landing_views   how many times the public page venue.devquake.com/v/<slug> was opened per UTC day, and how many of
--                       those came from the printed QR code. Numbers only: no visitor, address, device or time of day is
--                       kept. Deleted after 400 days by the scheduled run; goes with the venue.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS venue_landing_views (
  venue_id  INT UNSIGNED NOT NULL,
  day       DATE         NOT NULL,
  views     INT UNSIGNED NOT NULL DEFAULT 0,
  scans     INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (venue_id, day),
  CONSTRAINT fk_landing_views_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0046_venue_landing_views');
