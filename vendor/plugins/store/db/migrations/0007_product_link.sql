-- =============================================================================
-- Store 0007 — a product's link (digital goods): products.link_url
-- Import into the Store's database (STORE_DB_*). SAFE TO RE-RUN.
-- A digital good is a product whose card and page lead to where it lives (https:// or a path in the
-- shop); empty for every other product.
-- =============================================================================

SET NAMES utf8mb4;

SET @dq_sql = IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products' AND COLUMN_NAME = 'link_url') = 0,
  'ALTER TABLE products ADD COLUMN link_url VARCHAR(500) NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0007_product_link');
