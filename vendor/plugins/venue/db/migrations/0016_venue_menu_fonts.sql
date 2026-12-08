-- =============================================================================
-- venue 0016 — More menu fonts and the owner's own fonts (the plugin's OWN database)
--
-- Apply to the venue database (e.g. u962314563_venue), after 0015:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- menu_designs.font was a list of five names; it now holds any bundled font's id or the owner's
-- own font ('c<id>'). menu_fonts: up to 3 fonts the owner uploads for the menu (woff2, woff, ttf
-- or otf, at most 400 KB each, kept in the database, never on disk). SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'menu_designs' AND COLUMN_NAME = 'font'
      AND DATA_TYPE = 'enum') = 1,
  'ALTER TABLE menu_designs MODIFY COLUMN font VARCHAR(32) CHARACTER SET ascii NOT NULL DEFAULT ''serif''',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

CREATE TABLE IF NOT EXISTS menu_fonts (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  venue_id    INT UNSIGNED  NOT NULL,
  name        VARCHAR(40)   NOT NULL,
  mime        VARCHAR(16)   CHARACTER SET ascii NOT NULL,
  bytes       INT UNSIGNED  NOT NULL,
  data        MEDIUMBLOB    NOT NULL,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_menu_fonts_venue (venue_id),
  CONSTRAINT fk_menu_fonts_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0016_venue_menu_fonts');
