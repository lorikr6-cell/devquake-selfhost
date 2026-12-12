-- =============================================================================
-- venue 0035 — Card payments at the table through the venue's OWN Stripe account (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0034:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venue_payment_accounts   one row per venue: the venue's Stripe restricted API key and webhook signing secret,
--                          each ENCRYPTED (AES-256-GCM under the environment variable VENUE_SECRET_KEY; the
--                          database never holds them in the clear), a short hint of each (kind and last four
--                          characters, to show the owner what is saved), the mode (test or live) and whether
--                          card payments are switched on. No card data and no guest data ever.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS venue_payment_accounts (
  venue_id          INT UNSIGNED NOT NULL PRIMARY KEY,
  api_key_enc       TEXT         NULL,
  api_key_hint      VARCHAR(40)  NULL,
  webhook_enc       TEXT         NULL,
  webhook_hint      VARCHAR(40)  NULL,
  mode              VARCHAR(4)   NOT NULL DEFAULT 'test',
  enabled           TINYINT(1)   NOT NULL DEFAULT 0,
  updated_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_payment_accounts_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0035_venue_card_payments');
