-- Venue 0.103.0: the owner can move gallery photos earlier or later. venue_landing_photos.sort_order is the place of a
-- photo in the gallery (small first); photos added before this release start in the order they were added.

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'venue_landing_photos' AND COLUMN_NAME = 'sort_order') = 0,
  'ALTER TABLE venue_landing_photos ADD COLUMN sort_order INT UNSIGNED NOT NULL DEFAULT 0 AFTER caption',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

UPDATE venue_landing_photos SET sort_order = id WHERE sort_order = 0;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0050_venue_landing_photos_order');
