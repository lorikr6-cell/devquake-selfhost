-- Venue 0.127.0: the staff can pause new takeaway and delivery orders for a while.

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venue_takeaway' AND COLUMN_NAME = 'paused_until') = 0,
  'ALTER TABLE venue_takeaway ADD COLUMN paused_until DATETIME NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0062_venue_takeaway_pause');
