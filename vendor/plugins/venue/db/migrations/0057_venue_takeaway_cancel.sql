-- Venue 0.118.0: the staff can cancel an accepted or ready takeaway order and refund a handed-over one. The order
-- keeps why (shown to the guest), who and when, and how the money was given back ('due' while a card payment still
-- has to be refunded). It all goes with the order after 30 days.

SET NAMES utf8mb4;

ALTER TABLE takeaway_orders
  MODIFY status ENUM('waiting','accepted','ready','done','refused','unpaid','cancelled') NOT NULL DEFAULT 'waiting';

ALTER TABLE takeaway_pays
  MODIFY status ENUM('pending','paid','refund','refunded') NOT NULL DEFAULT 'pending';

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'takeaway_orders' AND COLUMN_NAME = 'cancel_reason') = 0,
  'ALTER TABLE takeaway_orders ADD COLUMN cancel_reason VARCHAR(120) NULL, ADD COLUMN cancelled_by VARCHAR(80) NULL,
     ADD COLUMN cancelled_at DATETIME NULL, ADD COLUMN money_back ENUM(''due'',''stripe'',''cash'',''card'',''other'') NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0057_venue_takeaway_cancel');
