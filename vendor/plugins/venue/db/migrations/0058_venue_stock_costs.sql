-- Venue 0.119.0: what ingredients cost, for the reports (stock value and money invested). ingredients.unit_cost is
-- minor units for ONE unit of the ingredient (a gram, a litre, a piece). stock_purchases keeps every delivery with
-- what it cost then (NULL: no price was set, the report values it at the current price). Deliveries of the last
-- 90 days are copied from the stock's history.

SET NAMES utf8mb4;

SET @dq_sql := IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'ingredients' AND COLUMN_NAME = 'unit_cost') = 0,
  'ALTER TABLE ingredients ADD COLUMN unit_cost DECIMAL(18,6) NULL',
  'DO 0');
PREPARE dq_stmt FROM @dq_sql;
EXECUTE dq_stmt;
DEALLOCATE PREPARE dq_stmt;

CREATE TABLE IF NOT EXISTS stock_purchases (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  venue_id      INT UNSIGNED  NOT NULL,
  ingredient_id INT UNSIGNED  NULL,
  name          VARCHAR(80)   NOT NULL,
  unit          VARCHAR(4)    NOT NULL,
  qty           DECIMAL(12,3) NOT NULL,
  amount_minor  BIGINT        NULL,
  at            DATETIME      NOT NULL,
  PRIMARY KEY (id),
  KEY ix_stock_purchases_venue (venue_id, at),
  CONSTRAINT fk_stock_purchases_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @dq_had := (SELECT COUNT(*) FROM stock_purchases);
INSERT INTO stock_purchases (venue_id, ingredient_id, name, unit, qty, at)
SELECT m.venue_id, i.id, i.name, i.unit, m.change_qty, m.at FROM stock_moves m
  JOIN ingredients i ON i.id = m.ingredient_id AND i.venue_id = m.venue_id
 WHERE @dq_had = 0 AND m.reason = 'delivery' AND m.change_qty > 0;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0058_venue_stock_costs');
