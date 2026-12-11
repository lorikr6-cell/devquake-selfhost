-- =============================================================================
-- venue 0029 — Paying one bill with more than one method (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0028:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- bills.pay_cash_minor / pay_card_minor / pay_other_minor
--     what was paid in each method (tip included, a gift card's part not included); they add up to the bill's total
--     minus bills.gift_minor. NULL on bills paid before this migration (they were paid with the one method in `payment`).
--     `payment` keeps the method with the most money, so lists that show one method keep working.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE bills ADD COLUMN pay_cash_minor BIGINT NULL, ADD COLUMN pay_card_minor BIGINT NULL, ADD COLUMN pay_other_minor BIGINT NULL',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'pay_cash_minor');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0029_venue_mixed_payment');
