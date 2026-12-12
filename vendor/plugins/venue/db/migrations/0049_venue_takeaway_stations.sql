-- Venue 0.102.0: accepted takeaway and delivery orders show on the kitchen, bar and coffee screens.
-- takeaway_orders.made: the stations that already made their part ("kitchen,bar"), empty at first; each station's
-- screen marks its own part made with one guarded UPDATE. The items' station comes from the menu when the order is
-- placed (stored in the items JSON), so orders placed before this release show on no station screen.

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'takeaway_orders' AND COLUMN_NAME = 'made') = 0,
  'ALTER TABLE takeaway_orders ADD COLUMN made VARCHAR(30) NOT NULL DEFAULT '''' AFTER status',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0049_venue_takeaway_stations');
