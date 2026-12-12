-- =============================================================================
-- venue 0039 — Card payments: a guest pays only their share (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0038:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- bill_part_pays   every Stripe Checkout Session that asks for a PART of an open bill (a guest's share): its id,
--                  hosted page address, the amount in the venue's minor units and whether Stripe's signed webhook
--                  has confirmed it (`paid`). The paid parts of an open bill are what it has "prepaid": the till
--                  asks only for the rest, and the bill closes by itself when the parts reach its total. Goes
--                  with its bill. No card data and no guest data ever.
-- bills.prepaid_minor   what was paid online in parts before the bill was closed (0 for every other bill); it is
--                  part of the card amount of the bill's payment.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS bill_part_pays (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  bill_id       INT UNSIGNED  NOT NULL,
  venue_id      INT UNSIGNED  NOT NULL,
  session_id    VARCHAR(120)  NOT NULL,
  url           VARCHAR(600)  NOT NULL,
  amount_minor  BIGINT        NOT NULL,
  status        VARCHAR(10)   NOT NULL DEFAULT 'pending',
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at       DATETIME      NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_part_session (session_id),
  KEY idx_part_pays_bill (bill_id, status, created_at),
  CONSTRAINT fk_part_pays_bill FOREIGN KEY (bill_id) REFERENCES bills (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE bills ADD COLUMN prepaid_minor BIGINT NOT NULL DEFAULT 0',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'prepaid_minor');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0039_venue_part_pays');
