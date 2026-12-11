-- =============================================================================
-- venue 0023 — The guest's email on an online booking and the owner's answer texts (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0022:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- reservations.email / locale: the address a guest typed on the booking page and their language, kept only
-- until the venue's answer (accepted or declined) is emailed, then emptied; deleted with the booking
-- 30 days after its day at the latest.
-- venues.booking_accept_text / booking_decline_text: the owner's own text for those emails; NULL = the
-- friendly default of the app (in the guest's language).
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reservations' AND COLUMN_NAME = 'email') = 0,
  'ALTER TABLE reservations ADD COLUMN email VARCHAR(254) CHARACTER SET ascii NULL AFTER phone,
     ADD COLUMN locale CHAR(2) CHARACTER SET ascii NULL AFTER email',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'booking_accept_text') = 0,
  'ALTER TABLE venues ADD COLUMN booking_accept_text TEXT NULL,
     ADD COLUMN booking_decline_text TEXT NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0023_venue_booking_email');
