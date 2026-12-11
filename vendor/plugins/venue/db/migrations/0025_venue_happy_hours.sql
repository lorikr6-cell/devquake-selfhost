-- =============================================================================
-- venue 0025 — Happy hours: timed discounts on the menu (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0024:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venues.time_zone   the venue's IANA time zone (e.g. Europe/Budapest), set by the owner when saving happy hours:
--                    the rules are the venue's wall clock and the tablets and phones have no reliable zone of their own.
-- happy_hours        one rule: weekdays (bit mask, Monday = 1 ... Sunday = 64), start and end time (same day, end
--                    after start), percent_bp = the discount in basis points (1000 = 10 %), category_id = one menu
--                    category or NULL for the whole menu. The price a line is charged is fixed when it is added.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'time_zone') = 0,
  'ALTER TABLE venues ADD COLUMN time_zone VARCHAR(64) NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

CREATE TABLE IF NOT EXISTS happy_hours (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT PRIMARY KEY,
  venue_id    INT UNSIGNED  NOT NULL,
  name        VARCHAR(60)   NOT NULL,
  weekdays    TINYINT UNSIGNED NOT NULL,
  start_time  TIME          NOT NULL,
  end_time    TIME          NOT NULL,
  percent_bp  SMALLINT UNSIGNED NOT NULL,
  category_id INT UNSIGNED  NULL,
  KEY idx_happy_hours_venue (venue_id),
  CONSTRAINT fk_happy_hours_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0025_venue_happy_hours');
