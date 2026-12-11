-- =============================================================================
-- venue 0027 — Payment notes: the venue's legal details and a serial number per paid bill
-- (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0026:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venues.legal_name / legal_address / tax_id / reg_no / phone / receipt_prefix / receipt_footer
--                           what the printed payment note must show about the seller (EU VAT Directive art. 226 / 226b:
--                           name, address, VAT or tax number); the owner fills them in Settings.
-- venues.receipt_seq        the last serial number given (one gapless counter per venue).
-- bills.receipt_no          the serial number of a paid bill (NULL while open and on bills paid before this migration).
-- bills.res_time/res_party  the booking that sat at the table (its time and number of guests only, no guest data).
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE venues ADD COLUMN legal_name VARCHAR(160) NOT NULL DEFAULT '''', ADD COLUMN legal_address VARCHAR(240) NOT NULL DEFAULT '''', ADD COLUMN tax_id VARCHAR(40) NOT NULL DEFAULT '''', ADD COLUMN reg_no VARCHAR(40) NOT NULL DEFAULT '''', ADD COLUMN phone VARCHAR(40) NOT NULL DEFAULT '''', ADD COLUMN receipt_prefix VARCHAR(8) NOT NULL DEFAULT '''', ADD COLUMN receipt_footer VARCHAR(240) NOT NULL DEFAULT '''', ADD COLUMN receipt_seq INT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'receipt_seq');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE bills ADD COLUMN receipt_no INT UNSIGNED NULL, ADD COLUMN res_time TIME NULL, ADD COLUMN res_party SMALLINT UNSIGNED NULL, ADD UNIQUE KEY uq_bills_receipt (venue_id, receipt_no)',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'receipt_no');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0027_venue_receipts');
