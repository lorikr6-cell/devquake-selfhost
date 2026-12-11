-- =============================================================================
-- venue 0026 — Gift cards (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0025:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- gift_cards                a card sold at the till: a random code, the amount it was sold for, what is left, who sold
--                           it and how it was paid for. No guest data. A voided card keeps its row with balance 0.
-- bills.gift_minor          how much of a bill a gift card paid (the rest is paid in cash, card or other as before),
-- bills.gift_card_id        and which card.
-- sales_days.gift_used_minor           the day's bills paid by gift cards (counted in gross, not in cash/card/other).
-- sales_days.gift_sold_*_minor         what the day's gift card sales took in: they belong to the drawer (cash) but are not
--                                      sales of the venue yet (the sale happens when the card is used).
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS gift_cards (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  venue_id      INT UNSIGNED NOT NULL,
  code          CHAR(10)     NOT NULL,
  initial_minor BIGINT       NOT NULL,
  balance_minor BIGINT       NOT NULL,
  sold_payment  ENUM('cash', 'card', 'other') NOT NULL,
  sold_by       VARCHAR(80)  NOT NULL,
  sold_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_used_at  DATETIME     NULL,
  voided_at     DATETIME     NULL,
  UNIQUE KEY uq_gift_cards_code (code),
  KEY idx_gift_cards_venue (venue_id, sold_at),
  CONSTRAINT fk_gift_cards_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sales_days' AND COLUMN_NAME = 'gift_used_minor') = 0,
  'ALTER TABLE sales_days ADD COLUMN gift_used_minor BIGINT NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sales_days' AND COLUMN_NAME = 'gift_sold_cash_minor') = 0,
  'ALTER TABLE sales_days ADD COLUMN gift_sold_cash_minor BIGINT NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sales_days' AND COLUMN_NAME = 'gift_sold_card_minor') = 0,
  'ALTER TABLE sales_days ADD COLUMN gift_sold_card_minor BIGINT NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sales_days' AND COLUMN_NAME = 'gift_sold_other_minor') = 0,
  'ALTER TABLE sales_days ADD COLUMN gift_sold_other_minor BIGINT NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'gift_minor') = 0,
  'ALTER TABLE bills ADD COLUMN gift_minor BIGINT NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'gift_card_id') = 0,
  'ALTER TABLE bills ADD COLUMN gift_card_id INT UNSIGNED NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0026_venue_gift_cards');
