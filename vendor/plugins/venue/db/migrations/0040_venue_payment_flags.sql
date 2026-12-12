-- =============================================================================
-- venue 0040 — Card payments: what to refund (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0039:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- payment_flags   one row for each online card payment the bill could not take (the amount and Stripe's checkout
--                 session number), so the staff can find it in the Stripe dashboard and refund it. Removed when
--                 the staff mark the bill as handled, and with its bill. No card data and no guest data ever.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS payment_flags (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  bill_id       INT UNSIGNED  NOT NULL,
  venue_id      INT UNSIGNED  NOT NULL,
  session_id    VARCHAR(120)  NOT NULL,
  amount_minor  BIGINT        NOT NULL,
  reason        VARCHAR(20)   NOT NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payment_flag_session (session_id),
  KEY idx_payment_flags_bill (bill_id),
  CONSTRAINT fk_payment_flags_bill FOREIGN KEY (bill_id) REFERENCES bills (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0040_venue_payment_flags');
