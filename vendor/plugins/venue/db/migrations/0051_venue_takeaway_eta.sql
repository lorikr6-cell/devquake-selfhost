-- Venue 0.104.0: the time a takeaway or delivery order should be ready. takeaway_orders.eta_at (UTC) is set when the staff
-- accept the order (the minutes they typed, else the venue's usual preparation time) and shown to the guest on their
-- order page. Orders accepted before this release have none.

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'takeaway_orders' AND COLUMN_NAME = 'eta_at') = 0,
  'ALTER TABLE takeaway_orders ADD COLUMN eta_at DATETIME NULL AFTER answered_at',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0051_venue_takeaway_eta');
