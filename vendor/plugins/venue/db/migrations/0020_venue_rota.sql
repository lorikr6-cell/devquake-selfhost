-- =============================================================================
-- venue 0020 — The weekly rota (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0019:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- rota_shifts: a planned shift of a staff member: the venue's own calendar day and wall-clock start and end
-- (like opening hours and reservations: the venue's time zone is not stored; an end at or before the start
-- means the shift ends the next day), with a copy of the person's name so the plan stays readable when they
-- are removed. The scheduled run deletes shifts 400 days after their day. SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS rota_shifts (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  venue_id    INT UNSIGNED  NOT NULL,
  staff_id    INT UNSIGNED  NULL,
  name        VARCHAR(80)   NOT NULL,
  day         DATE          NOT NULL,
  start_time  TIME          NOT NULL,
  end_time    TIME          NOT NULL,
  note        VARCHAR(120)  NULL,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_rota_shifts_day (venue_id, day, start_time),
  KEY ix_rota_shifts_staff (staff_id, day),
  CONSTRAINT fk_rota_shifts_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE,
  CONSTRAINT fk_rota_shifts_staff FOREIGN KEY (staff_id) REFERENCES staff (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0020_venue_rota');
