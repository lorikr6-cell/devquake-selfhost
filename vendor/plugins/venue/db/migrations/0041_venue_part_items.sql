-- =============================================================================
-- venue 0041 — Card payments: a guest pays for the items they chose (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0040:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- bill_part_pays.items   the items a guest chose to pay for ("<line id>:<quantity>,…", at most 600 characters;
--                  NULL for an equal share or a typed amount). While such a part is pending (25 minutes) or paid,
--                  those quantities are taken: no other guest can pick them again. The amount is always worked out
--                  by the server from the lines. No guest data.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE bill_part_pays ADD COLUMN items VARCHAR(600) NULL',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'bill_part_pays' AND COLUMN_NAME = 'items');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0041_venue_part_items');
