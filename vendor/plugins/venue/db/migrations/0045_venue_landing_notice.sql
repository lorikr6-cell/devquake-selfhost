-- =============================================================================
-- venue 0045 — A notice on the venue page (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0044:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venue_landing.notice     a short message the owner shows at the top of the page venue.devquake.com/v/<slug> (holiday
--                          hours, closed today), at most 300 characters; business text the owner chose to publish.
-- venue_landing.notice_on  whether it is shown (off by default).
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @has = (SELECT COUNT(*) FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venue_landing' AND COLUMN_NAME = 'notice');
SET @sql = IF(@has = 0, 'ALTER TABLE venue_landing ADD COLUMN notice VARCHAR(300) NOT NULL DEFAULT \'\', ADD COLUMN notice_on TINYINT(1) NOT NULL DEFAULT 0', 'DO 0');
PREPARE s FROM @sql;
EXECUTE s;
DEALLOCATE PREPARE s;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0045_venue_landing_notice');
