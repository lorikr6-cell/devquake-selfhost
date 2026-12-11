-- =============================================================================
-- venue 0030 — Loyalty stamp cards (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0029:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- venues.loyalty_on / loyalty_stamps / loyalty_min_minor / loyalty_reward
--     the owner's settings: switched on, stamps for a reward, the smallest bill (minor units) that earns a stamp,
--     and what the reward is (a short text).
-- loyalty_cards   a card is a random code with a number of stamps: no name, no phone, no email of the guest.
--                 stamps counts up per paid bill; a reward takes `loyalty_stamps` of them off again.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @s = (SELECT IF(COUNT(*) = 0,
  'ALTER TABLE venues ADD COLUMN loyalty_on TINYINT(1) NOT NULL DEFAULT 0, ADD COLUMN loyalty_stamps SMALLINT UNSIGNED NOT NULL DEFAULT 10, ADD COLUMN loyalty_min_minor BIGINT NOT NULL DEFAULT 0, ADD COLUMN loyalty_reward VARCHAR(80) NOT NULL DEFAULT ''''',
  'DO 0') FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venues' AND COLUMN_NAME = 'loyalty_on');
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

CREATE TABLE IF NOT EXISTS loyalty_cards (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  venue_id      INT UNSIGNED NOT NULL,
  code          CHAR(8)      NOT NULL,
  stamps        INT UNSIGNED NOT NULL DEFAULT 0,
  rewards_given INT UNSIGNED NOT NULL DEFAULT 0,
  created_by    VARCHAR(80)  NOT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_stamp_at DATETIME     NULL,
  UNIQUE KEY uq_loyalty_code (venue_id, code),
  KEY ix_loyalty_cards_venue (venue_id, id),
  CONSTRAINT fk_loyalty_cards_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0030_venue_loyalty');
