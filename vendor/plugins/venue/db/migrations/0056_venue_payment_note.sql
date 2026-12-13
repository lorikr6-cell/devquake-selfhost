-- Venue 0.117.3: a bill paid "another way" keeps a short note saying how (a voucher, a bank transfer, ...), for the
-- staff and the owner. It is deleted with the bill.

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'pay_note') = 0,
  'ALTER TABLE bills ADD COLUMN pay_note VARCHAR(120) NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0056_venue_payment_note');
