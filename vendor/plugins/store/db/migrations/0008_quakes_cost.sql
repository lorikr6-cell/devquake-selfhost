-- =============================================================================
-- Store 0008 — a digital good's price in Quakes: products.quakes_cost
-- Import into the Store's database (STORE_DB_*). SAFE TO RE-RUN.
-- NULL: the product has no Quakes price. 0: free (the art gallery). 1 or more: the app costs that
-- many Quakes on DevQuake, which a signed-in member can also give to someone else from the product's
-- page. The shop only shows the number; DevQuake's own project cost is what is really charged.
-- =============================================================================

SET NAMES utf8mb4;

SET @dq_sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products' AND COLUMN_NAME = 'quakes_cost') = 0,
  'ALTER TABLE products ADD COLUMN quakes_cost SMALLINT UNSIGNED NULL AFTER link_url',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

-- DevQuake's own two digital goods: the art gallery is free, Watchtower costs 3 Quakes.
UPDATE products SET quakes_cost = 0 WHERE slug = 'devquake-art-gallery' AND quakes_cost IS NULL;
UPDATE products SET quakes_cost = 3 WHERE slug = 'devquake-watchtower' AND quakes_cost IS NULL;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0008_quakes_cost');
