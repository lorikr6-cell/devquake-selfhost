-- =============================================================================
-- venue 0034 — The optional, voluntary support share for DevQuake (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0033:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venues.support_bp         the share of the net sales the owner chose to give DevQuake, in basis points
--                           (100 = 1 %); 0 (the default) = off. Voluntary: nothing is taken automatically.
-- venues.support_period     'day' or 'month': how often the amount is worked out.
-- venues.support_agreed_at  when the owner ticked "it is voluntary" (UTC), NULL while off.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE venues ADD COLUMN support_bp INT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'support_bp');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE venues ADD COLUMN support_period VARCHAR(5) NOT NULL DEFAULT ''month''',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'support_period');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE venues ADD COLUMN support_agreed_at DATETIME NULL',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'support_agreed_at');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0034_venue_support_share');
