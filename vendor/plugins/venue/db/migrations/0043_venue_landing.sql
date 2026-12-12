-- =============================================================================
-- venue 0043 — The venue's own landing page (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0042:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venue_landing   what the owner chose for the public page venue.devquake.com/v/<slug>: on or off (off by default), a
--                 light or dark preset and an accent colour, a tagline and an "about" text, which sections to show
--                 (menu, opening hours, the average rating), the footer's address, phone and email (empty: the details
--                 from the payment note are used) and up to 8 links as JSON [{label, url, icon}]. Business details the
--                 owner chooses to publish; nothing about guests. Goes with the venue.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS venue_landing (
  venue_id     INT UNSIGNED  NOT NULL,
  enabled      TINYINT(1)    NOT NULL DEFAULT 0,
  theme        VARCHAR(8)    NOT NULL DEFAULT 'light',
  accent       VARCHAR(10)   NOT NULL DEFAULT 'amber',
  tagline      VARCHAR(160)  NOT NULL DEFAULT '',
  about        VARCHAR(1200) NOT NULL DEFAULT '',
  show_menu    TINYINT(1)    NOT NULL DEFAULT 1,
  show_hours   TINYINT(1)    NOT NULL DEFAULT 1,
  show_rating  TINYINT(1)    NOT NULL DEFAULT 1,
  address      VARCHAR(200)  NOT NULL DEFAULT '',
  phone        VARCHAR(40)   NOT NULL DEFAULT '',
  email        VARCHAR(120)  NOT NULL DEFAULT '',
  links        TEXT          NULL,
  updated_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (venue_id),
  CONSTRAINT fk_landing_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0043_venue_landing');
