-- =============================================================================
-- venue 0038 — A tip left after the bill was paid, by card on the guest's phone (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0037:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- bill_tips   every Stripe Checkout Session made for a tip on a paid bill: its id, hosted page address, the amount
--             in the venue's minor units, 'pending' until Stripe's signed webhook says it was paid, then 'paid'
--             (and the day's tips and card takings grow by that amount, once). Goes with its bill (183 days).
--             No guest data, no card data.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS bill_tips (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  bill_id       INT UNSIGNED  NOT NULL,
  venue_id      INT UNSIGNED  NOT NULL,
  session_id    VARCHAR(120)  NOT NULL,
  url           VARCHAR(600)  NOT NULL,
  amount_minor  BIGINT        NOT NULL,
  status        VARCHAR(8)    NOT NULL DEFAULT 'pending',
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at       DATETIME      NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_bill_tip_session (session_id),
  KEY idx_bill_tips_bill (bill_id, created_at),
  CONSTRAINT fk_bill_tips_bill FOREIGN KEY (bill_id) REFERENCES bills (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0038_venue_tips_later');
