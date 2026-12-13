-- Venue 0.126.0: a takeaway guest who left an email address also hears the venue's answer. The address (with the
-- guest's language and time zone, to write that email) is kept only until the order is handed over, refused or
-- cancelled.

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'takeaway_orders' AND COLUMN_NAME = 'guest_email') = 0,
  'ALTER TABLE takeaway_orders ADD COLUMN guest_email VARCHAR(254) NULL,
     ADD COLUMN guest_locale VARCHAR(5) NULL,
     ADD COLUMN guest_tz VARCHAR(64) NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0061_venue_takeaway_email');
