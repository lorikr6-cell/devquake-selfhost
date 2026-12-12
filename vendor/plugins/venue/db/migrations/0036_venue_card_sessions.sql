-- =============================================================================
-- venue 0036 — Card payments at the table, stages 2 and 3: Checkout Sessions and the webhook (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0035:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- bill_pay_sessions   every Stripe Checkout Session made for a bill (its id, hosted page address, the amount in
--                     the venue's minor units): one open session per bill, at most 10 per bill, one every 20
--                     seconds, and the proof of what was asked when the webhook arrives. Goes with its bill.
-- payment_events      Stripe event ids already handled (a webhook may arrive twice); deleted after 90 days.
-- bills.online_paid   1 when the guests paid by card on their phone (the bill was closed by Stripe's signed webhook).
-- bills.online_flag   set when money arrived that the bill could not take: 'amountDiffers' (the bill changed after the
--                     session was made), 'billClosed' (it was paid at the table meanwhile). Staff see it and refund
--                     in the Stripe dashboard. No card data and no guest data ever.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS bill_pay_sessions (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  bill_id       INT UNSIGNED  NOT NULL,
  venue_id      INT UNSIGNED  NOT NULL,
  session_id    VARCHAR(120)  NOT NULL,
  url           VARCHAR(600)  NOT NULL,
  amount_minor  BIGINT        NOT NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pay_session (session_id),
  KEY idx_pay_sessions_bill (bill_id, created_at),
  CONSTRAINT fk_pay_sessions_bill FOREIGN KEY (bill_id) REFERENCES bills (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_events (
  event_id    VARCHAR(80)   NOT NULL,
  venue_id    INT UNSIGNED  NOT NULL,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (event_id),
  KEY idx_payment_events_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE bills ADD COLUMN online_paid TINYINT(1) NOT NULL DEFAULT 0',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'online_paid');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE bills ADD COLUMN online_flag VARCHAR(20) NULL',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'online_flag');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0036_venue_card_sessions');
