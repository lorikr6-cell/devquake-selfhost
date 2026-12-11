-- =============================================================================
-- venue 0032 — Daily totals of the loyalty programme, for the report (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0031:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- loyalty_days   per venue and calendar day (the venue's own day): cards made, stamps given, rewards given.
--                Only counts: no card code, no guest data. Deleted after 730 days by the scheduled run.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS loyalty_days (
  venue_id   INT UNSIGNED NOT NULL,
  day        DATE         NOT NULL,
  cards_made INT UNSIGNED NOT NULL DEFAULT 0,
  stamps     INT UNSIGNED NOT NULL DEFAULT 0,
  rewards    INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (venue_id, day),
  CONSTRAINT fk_loyalty_days_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0032_venue_loyalty_days');
