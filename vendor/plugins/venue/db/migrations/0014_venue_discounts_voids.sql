-- =============================================================================
-- venue 0014 — Discounts and voids (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0013:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- bills.discount_percent (basis points) or bills.discount_minor: a discount the owner or a manager
-- gives on an open bill. sales_days.discount_minor and day_closings.discount_minor / void_minor:
-- the day's totals. bill_voids: an item taken off a bill after it was brought, with the reason,
-- who and when; kept 400 days by the scheduled run. SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'discount_minor') = 0,
  'ALTER TABLE bills ADD COLUMN discount_percent SMALLINT UNSIGNED NULL,
     ADD COLUMN discount_minor BIGINT NOT NULL DEFAULT 0,
     ADD COLUMN discounted_by VARCHAR(80) NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sales_days' AND COLUMN_NAME = 'discount_minor') = 0,
  'ALTER TABLE sales_days ADD COLUMN discount_minor BIGINT NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'day_closings' AND COLUMN_NAME = 'discount_minor') = 0,
  'ALTER TABLE day_closings ADD COLUMN discount_minor BIGINT NOT NULL DEFAULT 0,
     ADD COLUMN void_minor BIGINT NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

CREATE TABLE IF NOT EXISTS bill_voids (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  venue_id      INT UNSIGNED  NOT NULL,
  day           DATE          NOT NULL,
  table_name    VARCHAR(40)   NULL,
  name          VARCHAR(80)   NOT NULL,
  qty           SMALLINT UNSIGNED NOT NULL,
  amount_minor  BIGINT        NOT NULL,
  reason        VARCHAR(80)   NOT NULL,
  voided_by     VARCHAR(80)   NOT NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_bill_voids_day (venue_id, day),
  CONSTRAINT fk_bill_voids_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0014_venue_discounts_voids');
