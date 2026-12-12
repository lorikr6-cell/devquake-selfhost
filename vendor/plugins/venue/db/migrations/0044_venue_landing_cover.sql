-- =============================================================================
-- venue 0044 — A cover picture for the venue page (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0043:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venue_landing.cover     one banner picture for the top of the page venue.devquake.com/v/<slug>, a PNG, JPEG or WebP
--                         data address of at most 250 000 characters that the owner's browser made (never a file on disk:
--                         a redeploy replaces the folder). Read only by the editor and by /api/landing-cover/<slug>.
-- venue_landing.cover_at  when it was set (the picture's address carries it, so browsers keep it for a year).
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @has = (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venue_landing' AND COLUMN_NAME = 'cover');
SET @sql = IF(@has = 0, 'ALTER TABLE venue_landing ADD COLUMN cover MEDIUMTEXT NULL, ADD COLUMN cover_at DATETIME NULL', 'DO 0');
PREPARE s FROM @sql;
EXECUTE s;
DEALLOCATE PREPARE s;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0044_venue_landing_cover');
