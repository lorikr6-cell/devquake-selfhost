-- =============================================================================
-- venue 0028 — The venue's logo on the printed payment note (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0027:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venues.receipt_logo   the owner's logo as a small picture (a data address, at most 60 000 characters; the browser
--                       shrinks it before it is sent). NULL = none. It is not part of the venue row everywhere: only the
--                       payment note and Settings read it.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE venues ADD COLUMN receipt_logo MEDIUMTEXT NULL',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'receipt_logo');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0028_venue_receipt_logo');
