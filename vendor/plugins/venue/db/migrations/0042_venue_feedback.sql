-- =============================================================================
-- venue 0042 — Guests' feedback and star ratings from the table's menu page (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0041:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venue_feedback   what a guest sent after scanning a table's QR code: a rating from 1 to 5 stars, an optional
--                  comment (up to 1000 characters) and the table's name. No name, contact or other data of the guest.
--                  `table_id` is only used to limit how often one table can send one. Deleted 400 days after it was
--                  sent (the scheduled run) and with the venue.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS venue_feedback (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  venue_id    INT UNSIGNED  NOT NULL,
  table_id    INT UNSIGNED  NULL,
  table_name  VARCHAR(40)   NULL,
  rating      TINYINT UNSIGNED NOT NULL,
  comment     VARCHAR(1000) NULL,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_feedback_venue (venue_id, created_at),
  KEY ix_feedback_table (venue_id, table_id, created_at),
  CONSTRAINT fk_feedback_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0042_venue_feedback');
