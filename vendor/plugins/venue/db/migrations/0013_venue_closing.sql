-- =============================================================================
-- venue 0013 — The daily closing (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0012:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- sales_vat: each day's takings by VAT rate, added up when a bill is paid (like sales_days, it
-- stays after the bills are deleted). day_closings: the end-of-day record: the cash that was in
-- the drawer at the start (float), the cash counted at the end, what it should have been, and the
-- difference; one row per venue and day (closing again replaces it). Money in minor units.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS sales_vat (
  venue_id     INT UNSIGNED  NOT NULL,
  day          DATE          NOT NULL,
  vat_rate     SMALLINT UNSIGNED NOT NULL,
  gross_minor  BIGINT        NOT NULL DEFAULT 0,
  net_minor    BIGINT        NOT NULL DEFAULT 0,
  PRIMARY KEY (venue_id, day, vat_rate),
  CONSTRAINT fk_sales_vat_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS day_closings (
  venue_id              INT UNSIGNED  NOT NULL,
  day                   DATE          NOT NULL,
  closed_by             VARCHAR(80)   NOT NULL,
  closed_at             DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  float_minor           BIGINT        NOT NULL DEFAULT 0,
  counted_cash_minor    BIGINT        NOT NULL DEFAULT 0,
  expected_cash_minor   BIGINT        NOT NULL DEFAULT 0,
  gross_minor           BIGINT        NOT NULL DEFAULT 0,
  tip_minor             BIGINT        NOT NULL DEFAULT 0,
  bills                 INT UNSIGNED  NOT NULL DEFAULT 0,
  note                  VARCHAR(200)  NULL,
  PRIMARY KEY (venue_id, day),
  CONSTRAINT fk_day_closings_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0013_venue_closing');
