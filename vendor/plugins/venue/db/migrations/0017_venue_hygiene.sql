-- =============================================================================
-- venue 0017 — Hygiene (HACCP) logs (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0016:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- haccp_points: what the venue checks: fridges, freezers and hot-holding units (with their allowed
-- temperature range, in tenths of a degree Celsius) and cleaning tasks. haccp_checks: every check
-- and every delivery inspected, with the value, whether it was in order, the corrective action
-- when it was not, who and when. A check keeps a copy of its point's name, so the record stays
-- readable when a point is removed. The scheduled run deletes checks after 2 years. SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS haccp_points (
  id           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  venue_id     INT UNSIGNED  NOT NULL,
  kind         ENUM('fridge', 'freezer', 'hot', 'cleaning') NOT NULL,
  name         VARCHAR(60)   NOT NULL,
  min_tenths   SMALLINT      NULL,
  max_tenths   SMALLINT      NULL,
  active       TINYINT(1)    NOT NULL DEFAULT 1,
  sort_order   SMALLINT      NOT NULL DEFAULT 0,
  created_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_haccp_points_venue (venue_id, active, sort_order),
  CONSTRAINT fk_haccp_points_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS haccp_checks (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  venue_id      INT UNSIGNED  NOT NULL,
  point_id      INT UNSIGNED  NULL,
  kind          ENUM('fridge', 'freezer', 'hot', 'cleaning', 'delivery') NOT NULL,
  name          VARCHAR(80)   NOT NULL,
  value_tenths  SMALLINT      NULL,
  ok            TINYINT(1)    NOT NULL DEFAULT 1,
  note          VARCHAR(200)  NULL,
  by_name       VARCHAR(80)   NOT NULL,
  day           DATE          NOT NULL,
  at            DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_haccp_checks_day (venue_id, day, at),
  KEY ix_haccp_checks_point (point_id, day),
  CONSTRAINT fk_haccp_checks_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE,
  CONSTRAINT fk_haccp_checks_point FOREIGN KEY (point_id) REFERENCES haccp_points (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0017_venue_hygiene');
