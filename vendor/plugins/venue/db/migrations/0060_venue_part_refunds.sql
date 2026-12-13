-- Venue 0.122.0: single dishes can be taken off a takeaway order. The order keeps what was taken off and why, and
-- the card money still to send back for it; its payment note keeps the amount refunded.

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'takeaway_orders' AND COLUMN_NAME = 'removed_items') = 0,
  'ALTER TABLE takeaway_orders ADD COLUMN removed_items TEXT NULL,
     ADD COLUMN refund_minor BIGINT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'refunded_minor') = 0,
  'ALTER TABLE bills ADD COLUMN refunded_minor BIGINT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0060_venue_part_refunds');
