-- =============================================================================
-- venue 0031 — Numbers for the bill printed before it is paid (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0030:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venues.prebill_seq   the last number given to a printed unpaid bill (its own series, apart from receipt_seq).
-- bills.prebill_no     the number a bill got when it was first printed unpaid; NULL when it never was. It is only
--                      a reference (not an accounting document): the payment note's serial number stays gapless.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE venues ADD COLUMN prebill_seq BIGINT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'prebill_seq');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE bills ADD COLUMN prebill_no BIGINT UNSIGNED NULL',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'prebill_no');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0031_venue_prebill');
