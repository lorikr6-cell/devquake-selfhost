-- Venue 0.121.0: a refunded bill says so on its payment note and in the lists. The bill is kept six months, longer
-- than the takeaway order (30 days), so it keeps its own mark. `refund_due`: the card money is still to be sent back.

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'refunded_at') = 0,
  'ALTER TABLE bills ADD COLUMN refunded_at DATETIME NULL, ADD COLUMN refund_due TINYINT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

-- Refunds already made (while their takeaway order is still kept).
UPDATE bills b JOIN takeaway_orders o ON o.bill_id = b.id AND o.venue_id = b.venue_id
   SET b.refunded_at = o.cancelled_at, b.refund_due = IF(o.money_back = 'due', 1, 0)
 WHERE o.cancelled_at IS NOT NULL AND b.refunded_at IS NULL;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0059_venue_bill_refunds');
