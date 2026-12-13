-- Venue 0.117.0: guests can pay a takeaway or delivery order by card when they order, through the venue's own
-- Stripe account. venue_takeaway.online_pay is the owner's choice (0 not offered, 1 the guest may, 2 required).
-- An order that must be paid first is 'unpaid' and the staff do not see it until Stripe confirms the payment.
-- takeaway_pays holds the Checkout Session of an order (no card data): 'pending' until paid, 'refund' when money
-- arrived that the order could not take.

SET NAMES utf8mb4;

ALTER TABLE takeaway_orders
  MODIFY status ENUM('waiting','accepted','ready','done','refused','unpaid') NOT NULL DEFAULT 'waiting';

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venue_takeaway' AND COLUMN_NAME = 'online_pay') = 0,
  'ALTER TABLE venue_takeaway ADD COLUMN online_pay TINYINT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

CREATE TABLE IF NOT EXISTS takeaway_pays (
  session_id   VARCHAR(255)    NOT NULL,
  venue_id     INT UNSIGNED    NOT NULL,
  order_id     INT UNSIGNED    NOT NULL,
  url          VARCHAR(1000)   NOT NULL,
  amount_minor BIGINT UNSIGNED NOT NULL,
  status       ENUM('pending','paid','refund') NOT NULL DEFAULT 'pending',
  created_at   DATETIME        NOT NULL,
  paid_at      DATETIME        NULL,
  PRIMARY KEY (session_id),
  KEY ix_takeaway_pays_order (venue_id, order_id),
  CONSTRAINT fk_takeaway_pays_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0055_venue_takeaway_pay');
