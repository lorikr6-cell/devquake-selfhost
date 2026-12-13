-- Venue 0.128.0: a takeaway guest can ask for a time later today. `wanted_time` is the venue's wall clock (as the
-- guest picked it), `wanted_at` the same moment in UTC, for the ready time.

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venue_takeaway' AND COLUMN_NAME = 'later_on') = 0,
  'ALTER TABLE venue_takeaway ADD COLUMN later_on TINYINT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'takeaway_orders' AND COLUMN_NAME = 'wanted_at') = 0,
  'ALTER TABLE takeaway_orders ADD COLUMN wanted_time CHAR(5) NULL, ADD COLUMN wanted_at DATETIME NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0063_venue_takeaway_later');
