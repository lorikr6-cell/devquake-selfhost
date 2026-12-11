-- =============================================================================
-- venue 0019 — Staff clocking and hours (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0018:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- clock_entries: one row per shift worked: who (a copy of the name, so the record survives removing the
-- staff member), the venue's calendar day of clocking in, when they clocked in and out (UTC; clock_out is NULL
-- while the person is on shift), whether the entry was closed automatically because the person forgot to clock
-- out (auto_closed: it counts as 0 hours until a manager fixes it), and who last corrected it by hand. The
-- scheduled run deletes entries after 3 years. SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS clock_entries (
  id           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  venue_id     INT UNSIGNED  NOT NULL,
  staff_id     INT UNSIGNED  NULL,
  name         VARCHAR(80)   NOT NULL,
  day          DATE          NOT NULL,
  clock_in     DATETIME      NOT NULL,
  clock_out    DATETIME      NULL,
  auto_closed  TINYINT(1)    NOT NULL DEFAULT 0,
  edited_by    VARCHAR(80)   NULL,
  note         VARCHAR(200)  NULL,
  PRIMARY KEY (id),
  KEY ix_clock_entries_day (venue_id, day),
  KEY ix_clock_entries_staff (staff_id, clock_out),
  CONSTRAINT fk_clock_entries_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE,
  CONSTRAINT fk_clock_entries_staff FOREIGN KEY (staff_id) REFERENCES staff (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0019_venue_clock');
