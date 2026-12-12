-- =============================================================================
-- venue 0037 — What each paired phone's app can show (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0036:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- phone_push.caps   The kinds of notification this phone's app knows beyond the first three (call, order, booking),
--                   comma separated; the app sends them when it registers its push address. A new kind is only
--                   sent to phones that list it: an older app would show it wrongly (iPhone) or ignore it.
--                   Today: 'cardflag' (an online card payment the bill could not take).
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE phone_push ADD COLUMN caps VARCHAR(60) NOT NULL DEFAULT ''''',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'phone_push' AND COLUMN_NAME = 'caps');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0037_venue_phone_caps');
