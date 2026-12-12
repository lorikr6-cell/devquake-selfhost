-- Venue 0.106.0: payment notes keep the seller's details as they were at payment.
-- receipt_sellers: one row per distinct set of details a venue had when a bill was paid (name, country, currency,
-- decimals, tip settings, the details printed on payment notes and the logo), shared by every bill paid with the same
-- set, so the logo is not copied per bill. bills.seller_id points at it. A row no bill uses any more is removed by the
-- scheduled run. Bills paid before this migration have none: their notes follow the venue's current details.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS receipt_sellers (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  venue_id   INT UNSIGNED NOT NULL,
  hash       CHAR(64)     NOT NULL,
  data       MEDIUMTEXT   NOT NULL,
  used_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_receipt_seller (venue_id, hash),
  CONSTRAINT fk_receipt_seller_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'seller_id') = 0,
  'ALTER TABLE bills ADD COLUMN seller_id INT UNSIGNED NULL, ADD KEY ix_bills_seller (seller_id)',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0052_venue_receipt_sellers');
