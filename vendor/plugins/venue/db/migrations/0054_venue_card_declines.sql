-- Venue 0.115.0: a declined card payment of an open bill is shown to the staff on the table's screen.
-- bills.online_decline is only the kind of reason ('funds', 'expired', 'cvc', …), never card data;
-- online_decline_at is when Stripe reported it (UTC).

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'online_decline') = 0,
  'ALTER TABLE bills ADD COLUMN online_decline VARCHAR(16) NULL, ADD COLUMN online_decline_at DATETIME NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0054_venue_card_declines');
