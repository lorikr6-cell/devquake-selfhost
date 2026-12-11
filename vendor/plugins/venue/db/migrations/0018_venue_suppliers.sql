-- =============================================================================
-- venue 0018 — Suppliers and purchase orders (the plugin's OWN database, ADR 0007)
--
-- Apply to the venue database, after 0017:
--   pnpm db:migrate --plugin venue     (uses VENUE_DB_*)
--   or import this file in phpMyAdmin with that database selected.
--
-- suppliers: who the venue buys from (a name and, if the owner wants, a phone, an email address and a
-- note). supplier_ingredients: which ingredients come from which supplier (one supplier per ingredient).
-- purchase_orders and their lines: what was ordered, sent and received; a delivery received adds to the
-- stock (stock_moves, reason 'delivery'). An order keeps the supplier's and ingredients' names, so it
-- stays readable when they are removed; orders are deleted two years after they were made.
-- SAFE TO RE-RUN.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS suppliers (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  venue_id    INT UNSIGNED NOT NULL,
  name        VARCHAR(80)  NOT NULL,
  phone       VARCHAR(40)  NULL,
  email       VARCHAR(120) NULL,
  note        VARCHAR(300) NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_suppliers_venue (venue_id, name),
  CONSTRAINT fk_suppliers_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS supplier_ingredients (
  ingredient_id  INT UNSIGNED NOT NULL,
  supplier_id    INT UNSIGNED NOT NULL,
  PRIMARY KEY (ingredient_id),
  KEY ix_supplier_ingredients_supplier (supplier_id),
  CONSTRAINT fk_supplier_ingredients_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE CASCADE,
  CONSTRAINT fk_supplier_ingredients_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS purchase_orders (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  venue_id       INT UNSIGNED NOT NULL,
  supplier_id    INT UNSIGNED NULL,
  supplier_name  VARCHAR(80)  NOT NULL,
  status         ENUM('draft', 'sent', 'received', 'cancelled') NOT NULL DEFAULT 'draft',
  note           VARCHAR(300) NULL,
  by_name        VARCHAR(80)  NOT NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at        DATETIME     NULL,
  received_at    DATETIME     NULL,
  PRIMARY KEY (id),
  KEY ix_purchase_orders_venue (venue_id, created_at),
  CONSTRAINT fk_purchase_orders_venue FOREIGN KEY (venue_id) REFERENCES venues (id) ON DELETE CASCADE,
  CONSTRAINT fk_purchase_orders_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS purchase_order_lines (
  id             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  order_id       INT UNSIGNED  NOT NULL,
  ingredient_id  INT UNSIGNED  NULL,
  name           VARCHAR(80)   NOT NULL,
  unit           ENUM('g', 'kg', 'ml', 'l', 'pcs') NOT NULL,
  qty            DECIMAL(12,3) NOT NULL,
  received_qty   DECIMAL(12,3) NULL,
  PRIMARY KEY (id),
  KEY ix_purchase_order_lines_order (order_id),
  CONSTRAINT fk_purchase_order_lines_order FOREIGN KEY (order_id) REFERENCES purchase_orders (id) ON DELETE CASCADE,
  CONSTRAINT fk_purchase_order_lines_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('0018_venue_suppliers');
