-- =============================================================================
-- venue 0033 — The loyalty reward as a percentage off the bill (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0032:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venues.loyalty_reward_bp   the reward as a discount in basis points of the bill (1000 = 10 %), given at payment
--                            from a full card; 0 (the default) = the reward is something handed over (a free coffee)
--                            and no discount is made.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE venues ADD COLUMN loyalty_reward_bp INT UNSIGNED NOT NULL DEFAULT 0',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'loyalty_reward_bp');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0033_venue_loyalty_reward_percent');
