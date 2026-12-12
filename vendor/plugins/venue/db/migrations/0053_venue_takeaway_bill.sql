-- Venue 0.107.0: a handed-over takeaway or delivery order can be recorded on a paid bill, so it counts in the sales,
-- the closing and the reports and has a payment note. takeaway_orders.bill_id is that bill (NULL: not on a bill); it
-- keeps the same order from being put on two. The bill holds no guest data.

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'takeaway_orders' AND COLUMN_NAME = 'bill_id') = 0,
  'ALTER TABLE takeaway_orders ADD COLUMN bill_id INT UNSIGNED NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0053_venue_takeaway_bill');
