-- =============================================================================
-- venue 0024 — Courses: the waiter fires each course (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0023:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venues.courses_on          the owner switches courses on (default off: everything goes to the stations at once).
-- menu_items.course          0 = no course (drinks, anything that goes at once), 1 starters, 2 mains, 3 desserts.
-- bill_lines.course          the item's course when the line was added (0 whenever the venue had courses off).
-- bills.courses_fired        the highest course the waiter has sent to the stations; lines of a later course are held.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'courses_on') = 0,
  'ALTER TABLE venues ADD COLUMN courses_on TINYINT(1) NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'menu_items' AND COLUMN_NAME = 'course') = 0,
  'ALTER TABLE menu_items ADD COLUMN course TINYINT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bill_lines' AND COLUMN_NAME = 'course') = 0,
  'ALTER TABLE bill_lines ADD COLUMN course TINYINT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bills' AND COLUMN_NAME = 'courses_fired') = 0,
  'ALTER TABLE bills ADD COLUMN courses_fired TINYINT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0024_venue_courses');
