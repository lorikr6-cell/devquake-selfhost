-- =============================================================================
-- Venue — dummy data for a coffee shop, to try every feature (NOT a migration: do not put it in db/migrations)
--
-- Requires venue migrations up to: 0063_venue_takeaway_later
--
-- How to use (phpMyAdmin, the VENUE database selected):
--   1. Change the slug on the line "SET @slug" below to your coffee shop's slug (the part after /m/ in its public
--      menu address, or in Settings).
--   2. Import this file. The result at the end says what was done. It can be imported again: it only adds what is
--      missing and never changes or removes anything you already set.
--
-- What it fills (only what is missing; matching is by name, so what you already have is left as it is):
--   venue settings still empty (time zone, legal details for the payment note, opening hours, online booking and
--   loyalty only while their settings are still the factory ones), tables, staff with PINs, menu categories and
--   items (stations, VAT, allergens, courses), stock ingredients with levels and recipes for every item, suppliers
--   with what each delivers, sample purchase orders (draft, sent, received), hygiene points, today's and the coming
--   days' reservations (booked and online requests), this week's rota, a happy hour, gift cards, loyalty cards,
--   three open bills, a few guest ratings with comments, and (with @with_history = 1) the last 14 days of takings with VAT, the month's best sellers and the last
--   closings, for the reports and the closing screen.
--
-- Staff PINs: Anna (manager) 1111, Ben (waiter) 2222, Cora (waiter) 3333, Dani (bar) 4444, Eli (kitchen) 5555.
-- Gift cards KAFE234567 (balance 25) and BEAN892346 (10; gift card codes are unique across venues, so a code another venue
-- already has is skipped); loyalty cards KAFE2345 (3 stamps) and BEAN6789 (8 = a
-- reward is ready).
--
-- Open bills: T3, T4 and T5 get one (items already brought) to try paying by card: shares, "pay for my items" and a tip
-- after paying. Not filled (do these in the app): card payments (Stripe keys are secret), logo, pairing tablets and
-- phones, guest orders (make them on the guest pages), courses (switch them on in Settings: the
-- items already carry their course), support share. Prices are scaled to your currency (HUF x400, RON x5).
--
-- KEEP THIS FILE UP TO DATE: every Venue change that adds or changes a feature or a table must update it too, and
-- the "Requires" line above (src/demo-sql.test.ts fails otherwise). See plugins/venue/CLAUDE.md.
-- =============================================================================

SET NAMES utf8mb4;

SET @slug = 'YOUR-COFFEE-SHOP-SLUG';
SET @with_history = 1;

SET @ok = (SELECT COUNT(*) FROM schema_migrations WHERE version = '0063_venue_takeaway_later');
SET @v = IF(@ok = 1, (SELECT id FROM venues WHERE slug = @slug AND is_demo = 0 LIMIT 1), NULL);
SET @cur = (SELECT currency FROM venues WHERE id = @v);
SET @dec = (SELECT decimals FROM venues WHERE id = @v);
SET @vat_list = (SELECT vat_rates FROM venues WHERE id = @v);
SET @vat1 = CAST(SUBSTRING_INDEX(@vat_list, ',', 1) AS UNSIGNED);
SET @vat2 = IF(LOCATE(',', @vat_list) > 0, CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(@vat_list, ',', 2), ',', -1) AS UNSIGNED), @vat1);
SET @mult = CASE @cur WHEN 'HUF' THEN 400 WHEN 'RON' THEN 5 ELSE 1 END;
SET @unit = POW(10, IFNULL(@dec, 2));
SET @round = IF(@mult >= 100, -1, 2);

-- ---- Venue settings still empty -------------------------------------------------------------------------------
UPDATE venues SET time_zone = CASE country WHEN 'HU' THEN 'Europe/Budapest' WHEN 'RO' THEN 'Europe/Bucharest'
    WHEN 'DE' THEN 'Europe/Berlin' WHEN 'IT' THEN 'Europe/Rome' WHEN 'ES' THEN 'Europe/Madrid' ELSE 'Europe/Berlin' END
  WHERE id = @v AND (time_zone IS NULL OR time_zone = '');
UPDATE venues SET legal_name = name WHERE id = @v AND legal_name = '';
UPDATE venues SET legal_address = 'Example Street 1, 1000 Sample City' WHERE id = @v AND legal_address = '';
UPDATE venues SET tax_id = '00000000-0-00' WHERE id = @v AND tax_id = '';
UPDATE venues SET phone = '+00 000 000 0000' WHERE id = @v AND phone = '';
UPDATE venues SET receipt_prefix = 'CS' WHERE id = @v AND receipt_prefix = '';
UPDATE venues SET receipt_footer = 'Thank you for your visit!' WHERE id = @v AND receipt_footer = '';
UPDATE venues SET loyalty_on = 1, loyalty_stamps = 8, loyalty_min_minor = ROUND(3 * @mult * @unit),
    loyalty_reward = '10 % off your next bill', loyalty_reward_bp = 1000
  WHERE id = @v AND loyalty_on = 0 AND loyalty_reward = '';
UPDATE venues SET booking_online = 1, booking_max_party = 6, booking_days_ahead = 30, booking_notice_hours = 1
  WHERE id = @v AND booking_online = 0 AND booking_accept_text IS NULL AND booking_decline_text IS NULL
    AND booking_max_party = 8 AND booking_days_ahead = 60 AND booking_notice_hours = 2;

-- ---- Opening hours (weekday 0 = Monday) -------------------------------------------------------------------------
INSERT INTO opening_hours (venue_id, weekday, opens, closes)
SELECT @v, d.weekday, d.opens, d.closes FROM (
  SELECT 0 AS weekday, '07:30:00' AS opens, '18:00:00' AS closes UNION ALL SELECT 1, '07:30:00', '18:00:00'
  UNION ALL SELECT 2, '07:30:00', '18:00:00' UNION ALL SELECT 3, '07:30:00', '18:00:00'
  UNION ALL SELECT 4, '07:30:00', '18:00:00' UNION ALL SELECT 5, '08:00:00', '18:00:00'
  UNION ALL SELECT 6, '09:00:00', '15:00:00') d
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM opening_hours o WHERE o.venue_id = @v);

-- ---- Tables ---------------------------------------------------------------------------------------------------
DROP TEMPORARY TABLE IF EXISTS seed_tables;
CREATE TEMPORARY TABLE seed_tables (name VARCHAR(40), seats TINYINT, sort_order SMALLINT) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO seed_tables VALUES ('T1', 2, 1), ('T2', 2, 2), ('T3', 4, 3), ('T4', 4, 4), ('T5', 6, 5),
  ('Terrace 1', 4, 6), ('Terrace 2', 4, 7), ('Bar 1', 2, 8);
INSERT INTO venue_tables (venue_id, name, seats, code, sort_order)
SELECT @v, s.name, s.seats, REPLACE(REPLACE(SUBSTRING(MD5(CONCAT(UUID(), s.name)), 1, 10), '0', 'x'), '1', 'y'), s.sort_order
FROM seed_tables s
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM venue_tables t WHERE t.venue_id = @v AND t.name = s.name);

-- ---- Staff (PINs in the header) -------------------------------------------------------------------------------
DROP TEMPORARY TABLE IF EXISTS seed_staff;
CREATE TEMPORARY TABLE seed_staff (name VARCHAR(80), role VARCHAR(10), pin_hash VARCHAR(200)) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO seed_staff VALUES
  ('Anna', 'manager', '8a1b9e399e2ae7070e11ab04f104551d:fe84dcc1c8a7500eea7346fb8d0d627b44948ae5398c6ab915c368a7af58662f'),
  ('Ben', 'waiter', 'e3c13666cc909a6ea06394bca9e191e3:a65561a9c6e297c79de352f70bd291238982eab7e8dde3d525d081bcd52e87df'),
  ('Cora', 'waiter', 'a8fbdc1f6afff1d89a04c53d5f0472f5:2ca2edb1cd2f7599bbe012fc4718585190f93451b851b7e1b433aef9caf7b9a3'),
  ('Dani', 'bar', 'c2426648e4ecc574f08af4477e28dd30:fff155996459770b7269f53722730286ed971811ce4cdb760f6c5bd3495e2580'),
  ('Eli', 'kitchen', '30bbddbebf0c8800fa664ab6fa482075:083f01434a4176995f5b88060e505475f814a6b2db6ff4055c7afe891d29f8df');
INSERT INTO staff (venue_id, name, role, pin_hash, active)
SELECT @v, s.name, s.role, s.pin_hash, 1 FROM seed_staff s
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM staff x WHERE x.venue_id = @v AND x.name = s.name);

-- ---- Menu: categories and items ------------------------------------------------------------------------------
DROP TEMPORARY TABLE IF EXISTS seed_cats;
CREATE TEMPORARY TABLE seed_cats (name VARCHAR(80), sort_order SMALLINT) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO seed_cats VALUES ('Coffee', 1), ('Tea and hot drinks', 2), ('Cold drinks', 3), ('Pastries', 4), ('Light bites', 5);
INSERT INTO menu_categories (venue_id, name, sort_order)
SELECT @v, s.name, s.sort_order FROM seed_cats s
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM menu_categories c WHERE c.venue_id = @v AND c.name = s.name);

-- vat_kind 1 = the standard rate (drinks), 2 = the second rate if the venue has one (food).
DROP TEMPORARY TABLE IF EXISTS seed_items;
CREATE TEMPORARY TABLE seed_items (cat VARCHAR(80), name VARCHAR(80), description VARCHAR(400), base DECIMAL(8,2),
  vat_kind TINYINT, station VARCHAR(10), allergens SMALLINT, course TINYINT, sort_order SMALLINT) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO seed_items VALUES
  ('Coffee', 'Espresso', 'Single shot of our house blend', 2.20, 1, 'coffee', 0, 0, 1),
  ('Coffee', 'Double espresso', 'Two shots', 3.00, 1, 'coffee', 0, 0, 2),
  ('Coffee', 'Americano', 'Espresso with hot water', 2.80, 1, 'coffee', 0, 0, 3),
  ('Coffee', 'Cappuccino', 'Espresso, steamed milk and foam', 3.40, 1, 'coffee', 64, 0, 4),
  ('Coffee', 'Latte macchiato', 'Layered milk and espresso', 3.80, 1, 'coffee', 64, 0, 5),
  ('Coffee', 'Flat white', 'Double espresso with silky milk', 3.80, 1, 'coffee', 64, 0, 6),
  ('Coffee', 'Iced latte', 'Cold milk, espresso and ice', 4.20, 1, 'coffee', 64, 0, 7),
  ('Tea and hot drinks', 'Black tea', 'Pot of black tea', 2.80, 1, 'bar', 0, 0, 1),
  ('Tea and hot drinks', 'Green tea', 'Pot of green tea', 2.80, 1, 'bar', 0, 0, 2),
  ('Tea and hot drinks', 'Hot chocolate', 'Real cocoa with milk', 3.90, 1, 'bar', 64, 0, 3),
  ('Tea and hot drinks', 'Chai latte', 'Spiced tea with milk', 4.00, 1, 'bar', 64, 0, 4),
  ('Cold drinks', 'Still water 0.5 l', NULL, 2.50, 1, 'bar', 0, 0, 1),
  ('Cold drinks', 'Sparkling water 0.5 l', NULL, 2.50, 1, 'bar', 0, 0, 2),
  ('Cold drinks', 'Fresh orange juice', 'Squeezed to order', 4.50, 1, 'bar', 0, 0, 3),
  ('Cold drinks', 'Cola 0.33 l', NULL, 3.20, 1, 'bar', 0, 0, 4),
  ('Cold drinks', 'Homemade lemonade', 'Lemon, mint and a little sugar', 3.80, 1, 'bar', 0, 0, 5),
  ('Pastries', 'Butter croissant', 'Baked fresh every morning', 2.60, 2, 'kitchen', 69, 3, 1),
  ('Pastries', 'Pain au chocolat', NULL, 2.90, 2, 'kitchen', 69, 3, 2),
  ('Pastries', 'Cheesecake slice', 'New York style', 4.80, 2, 'kitchen', 69, 3, 3),
  ('Pastries', 'Chocolate brownie', 'With walnuts', 3.60, 2, 'kitchen', 197, 3, 4),
  ('Pastries', 'Banana bread', 'Served warm', 3.40, 2, 'kitchen', 133, 3, 5),
  ('Light bites', 'Avocado toast', 'Sourdough, avocado, chilli, sesame', 8.90, 2, 'kitchen', 1025, 2, 1),
  ('Light bites', 'Ham and cheese sandwich', 'Toasted, with mustard', 6.90, 2, 'kitchen', 577, 2, 2),
  ('Light bites', 'Granola bowl', 'Yoghurt, granola, honey', 6.50, 2, 'kitchen', 193, 2, 3),
  ('Light bites', 'Soup of the day', 'Ask your waiter', 5.90, 2, 'kitchen', 256, 2, 4);
INSERT INTO menu_items (venue_id, category_id, name, description, price_minor, vat_rate, station, allergens, available, sort_order, course)
SELECT @v, c.id, s.name, s.description,
       ROUND(ROUND(s.base * @mult, @round) * @unit),
       IF(s.vat_kind = 1, @vat1, @vat2), s.station, s.allergens, 1, s.sort_order, s.course
FROM seed_items s JOIN menu_categories c ON c.venue_id = @v AND c.name = s.cat
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM menu_items i WHERE i.venue_id = @v AND i.name = s.name);

-- ---- Stock: ingredients (one supplier each), levels and recipes -------------------------------------------------
DROP TEMPORARY TABLE IF EXISTS seed_ing;
CREATE TEMPORARY TABLE seed_ing (name VARCHAR(80), unit VARCHAR(5), stock DECIMAL(12,3), daily DECIMAL(12,3),
  weekly DECIMAL(12,3), supplier VARCHAR(80)) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO seed_ing VALUES
  ('Coffee beans', 'g', 4500, 800, 5000, 'Aroma Roasters'),
  ('Black tea bags', 'pcs', 180, 12, 80, 'Aroma Roasters'),
  ('Green tea bags', 'pcs', 150, 8, 50, 'Aroma Roasters'),
  ('Cocoa powder', 'g', 1200, 150, 900, 'Aroma Roasters'),
  ('Chai syrup', 'ml', 1500, 150, 900, 'Aroma Roasters'),
  ('Whole milk', 'l', 18, 9, 55, 'Green Valley Dairy'),
  ('Yoghurt', 'l', 4, 1, 6, 'Green Valley Dairy'),
  ('Butter croissants', 'pcs', 14, 20, 120, 'Daily Bakery'),
  ('Pain au chocolat', 'pcs', 10, 12, 70, 'Daily Bakery'),
  ('Cheesecake slices', 'pcs', 3, 8, 40, 'Daily Bakery'),
  ('Brownies', 'pcs', 12, 8, 40, 'Daily Bakery'),
  ('Banana bread slices', 'pcs', 0, 6, 30, 'Daily Bakery'),
  ('Sourdough slices', 'pcs', 60, 24, 140, 'Daily Bakery'),
  ('Orange juice', 'l', 6, 3, 18, 'Fresh Market Wholesale'),
  ('Lemons', 'pcs', 20, 6, 30, 'Fresh Market Wholesale'),
  ('Avocados', 'pcs', 8, 5, 25, 'Fresh Market Wholesale'),
  ('Ham', 'g', 1500, 500, 3000, 'Fresh Market Wholesale'),
  ('Cheese', 'g', 1800, 400, 2500, 'Fresh Market Wholesale'),
  ('Granola', 'g', 2500, 600, 3500, 'Fresh Market Wholesale'),
  ('Soup base', 'l', 9, 4, 20, 'Fresh Market Wholesale'),
  ('Still water 0.5 l bottles', 'pcs', 48, 20, 120, 'Drinks Depot'),
  ('Sparkling water 0.5 l bottles', 'pcs', 36, 16, 100, 'Drinks Depot'),
  ('Cola cans', 'pcs', 40, 12, 70, 'Drinks Depot'),
  ('Sugar sachets', 'pcs', 400, 60, 350, 'Drinks Depot');
INSERT INTO ingredients (venue_id, name, unit, stock, daily_target, weekly_target, counted_at)
SELECT @v, s.name, s.unit, s.stock, s.daily, s.weekly, UTC_TIMESTAMP() FROM seed_ing s
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ingredients i WHERE i.venue_id = @v AND i.name = s.name);

-- ---- What the ingredients cost (for the reports): prices where none is set, and one delivery of each ----------
DROP TEMPORARY TABLE IF EXISTS seed_cost;
CREATE TEMPORARY TABLE seed_cost (unit VARCHAR(4), cents DECIMAL(18,6), qty DECIMAL(12,3)) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO seed_cost VALUES ('g', 1.8, 2000), ('kg', 1800, 5), ('ml', 0.6, 2000), ('l', 120, 20), ('pcs', 45, 40);
-- Ingredients already there keep their price; only those without one get an example (in the venue's money).
INSERT INTO ingredients (id, venue_id, name, unit, unit_cost)
SELECT i.id, i.venue_id, i.name, i.unit, c.cents * @mult * @unit / 100
  FROM ingredients i JOIN seed_cost c ON c.unit = i.unit
 WHERE i.venue_id = @v
ON DUPLICATE KEY UPDATE unit_cost = COALESCE(ingredients.unit_cost, VALUES(unit_cost));
SET @had_purchases = (SELECT COUNT(*) FROM stock_purchases WHERE venue_id = @v);
INSERT INTO stock_purchases (venue_id, ingredient_id, name, unit, qty, amount_minor, at)
SELECT i.venue_id, i.id, i.name, i.unit, c.qty, ROUND(c.qty * i.unit_cost), UTC_TIMESTAMP() - INTERVAL (i.id % 12) DAY
  FROM ingredients i JOIN seed_cost c ON c.unit = i.unit
 WHERE i.venue_id = @v AND @had_purchases = 0;

DROP TEMPORARY TABLE IF EXISTS seed_recipe;
CREATE TEMPORARY TABLE seed_recipe (item VARCHAR(80), ing VARCHAR(80), qty DECIMAL(12,3)) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO seed_recipe VALUES
  ('Espresso', 'Coffee beans', 9), ('Double espresso', 'Coffee beans', 18), ('Americano', 'Coffee beans', 9),
  ('Cappuccino', 'Coffee beans', 9), ('Cappuccino', 'Whole milk', 0.15),
  ('Latte macchiato', 'Coffee beans', 9), ('Latte macchiato', 'Whole milk', 0.25),
  ('Flat white', 'Coffee beans', 18), ('Flat white', 'Whole milk', 0.12),
  ('Iced latte', 'Coffee beans', 9), ('Iced latte', 'Whole milk', 0.2),
  ('Black tea', 'Black tea bags', 1), ('Green tea', 'Green tea bags', 1),
  ('Hot chocolate', 'Cocoa powder', 25), ('Hot chocolate', 'Whole milk', 0.2),
  ('Chai latte', 'Chai syrup', 30), ('Chai latte', 'Whole milk', 0.2),
  ('Still water 0.5 l', 'Still water 0.5 l bottles', 1), ('Sparkling water 0.5 l', 'Sparkling water 0.5 l bottles', 1),
  ('Fresh orange juice', 'Orange juice', 0.25), ('Cola 0.33 l', 'Cola cans', 1),
  ('Homemade lemonade', 'Lemons', 2), ('Homemade lemonade', 'Sugar sachets', 2),
  ('Butter croissant', 'Butter croissants', 1), ('Pain au chocolat', 'Pain au chocolat', 1),
  ('Cheesecake slice', 'Cheesecake slices', 1), ('Chocolate brownie', 'Brownies', 1),
  ('Banana bread', 'Banana bread slices', 1),
  ('Avocado toast', 'Sourdough slices', 2), ('Avocado toast', 'Avocados', 0.5),
  ('Ham and cheese sandwich', 'Sourdough slices', 2), ('Ham and cheese sandwich', 'Ham', 40),
  ('Ham and cheese sandwich', 'Cheese', 30),
  ('Granola bowl', 'Granola', 80), ('Granola bowl', 'Yoghurt', 0.15), ('Soup of the day', 'Soup base', 0.35);
INSERT INTO recipe_lines (item_id, ingredient_id, qty)
SELECT i.id, g.id, r.qty FROM seed_recipe r
JOIN menu_items i ON i.venue_id = @v AND i.name = r.item
JOIN ingredients g ON g.venue_id = @v AND g.name = r.ing
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM recipe_lines x WHERE x.item_id = i.id AND x.ingredient_id = g.id);

-- ---- Suppliers and what each delivers ----------------------------------------------------------------------------
DROP TEMPORARY TABLE IF EXISTS seed_suppliers;
CREATE TEMPORARY TABLE seed_suppliers (name VARCHAR(80), phone VARCHAR(40), email VARCHAR(120), note VARCHAR(300)) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO seed_suppliers VALUES
  ('Aroma Roasters', '+00 000 000 0101', 'orders@aroma-roasters.example', 'Coffee, tea and syrups. Delivers Tuesdays and Fridays.'),
  ('Green Valley Dairy', '+00 000 000 0102', 'orders@green-valley-dairy.example', 'Milk and yoghurt, delivered every morning before 7.'),
  ('Daily Bakery', '+00 000 000 0103', 'orders@daily-bakery.example', 'Bread and pastries; order by 16:00 the day before.'),
  ('Fresh Market Wholesale', '+00 000 000 0104', 'orders@fresh-market.example', 'Fruit, vegetables, cold cuts and dry goods.'),
  ('Drinks Depot', '+00 000 000 0105', 'orders@drinks-depot.example', 'Water, soft drinks and sugar; weekly delivery on Mondays.');
INSERT INTO suppliers (venue_id, name, phone, email, note)
SELECT @v, s.name, s.phone, s.email, s.note FROM seed_suppliers s
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM suppliers x WHERE x.venue_id = @v AND x.name = s.name);
INSERT INTO supplier_ingredients (ingredient_id, supplier_id)
SELECT g.id, p.id FROM seed_ing s
JOIN ingredients g ON g.venue_id = @v AND g.name = s.name
JOIN suppliers p ON p.venue_id = @v AND p.name = s.supplier
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM supplier_ingredients x WHERE x.ingredient_id = g.id);

-- ---- Purchase orders: a draft, a sent one and a received one ---------------------------------------------------------
INSERT INTO purchase_orders (venue_id, supplier_id, supplier_name, status, note, by_name, created_at, sent_at, received_at)
SELECT @v, p.id, p.name, o.status, o.note, 'Anna', UTC_TIMESTAMP() - INTERVAL o.days DAY,
       IF(o.status IN ('sent', 'received'), UTC_TIMESTAMP() - INTERVAL o.days DAY, NULL),
       IF(o.status = 'received', UTC_TIMESTAMP() - INTERVAL (o.days - 1) DAY, NULL)
FROM (SELECT 'Aroma Roasters' AS supplier, 'draft' AS status, 'Sample draft order' AS note, 0 AS days
      UNION ALL SELECT 'Daily Bakery', 'sent', 'Sample sent order', 1
      UNION ALL SELECT 'Green Valley Dairy', 'received', 'Sample received order', 4) o
JOIN suppliers p ON p.venue_id = @v AND p.name = o.supplier
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM purchase_orders x WHERE x.venue_id = @v AND x.note = o.note);
INSERT INTO purchase_order_lines (order_id, ingredient_id, name, unit, qty, received_qty)
SELECT po.id, g.id, g.name, g.unit, l.qty, IF(po.status = 'received', l.qty, NULL)
FROM (SELECT 'Sample draft order' AS note, 'Coffee beans' AS ing, 5000 AS qty
      UNION ALL SELECT 'Sample draft order', 'Cocoa powder', 1000
      UNION ALL SELECT 'Sample sent order', 'Butter croissants', 60
      UNION ALL SELECT 'Sample sent order', 'Cheesecake slices', 24
      UNION ALL SELECT 'Sample received order', 'Whole milk', 40
      UNION ALL SELECT 'Sample received order', 'Yoghurt', 6) l
JOIN purchase_orders po ON po.venue_id = @v AND po.note = l.note
JOIN ingredients g ON g.venue_id = @v AND g.name = l.ing
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM purchase_order_lines x WHERE x.order_id = po.id);

-- ---- Hygiene points (temperatures in tenths of a degree) ------------------------------------------------------------
INSERT INTO haccp_points (venue_id, kind, name, min_tenths, max_tenths, active, sort_order)
SELECT @v, h.kind, h.name, h.min_t, h.max_t, 1, h.sort_order FROM (
  SELECT 'fridge' AS kind, 'Milk fridge' AS name, 0 AS min_t, 50 AS max_t, 1 AS sort_order
  UNION ALL SELECT 'fridge', 'Pastry display fridge', 20, 80, 2
  UNION ALL SELECT 'freezer', 'Freezer', -250, -180, 3
  UNION ALL SELECT 'hot', 'Soup warmer', 630, 900, 4
  UNION ALL SELECT 'cleaning', 'Clean the coffee machine', NULL, NULL, 5
  UNION ALL SELECT 'cleaning', 'Clean the milk frothers', NULL, NULL, 6
  UNION ALL SELECT 'cleaning', 'Wipe tables and counters', NULL, NULL, 7) h
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM haccp_points x WHERE x.venue_id = @v AND x.name = h.name);

-- ---- Reservations: today and the next days (booked), two online requests waiting, one cancelled ---------------------
INSERT INTO reservations (venue_id, day, at_time, party_size, table_id, table_name, guest_name, phone, note, status,
                          created_by, source, public_code)
SELECT @v, CURDATE() + INTERVAL r.d DAY, r.at_time, r.party, t.id, t.name, r.guest, '+00 000 000 0200', r.note, r.status,
       'Sample data', r.source,
       IF(r.source = 'online', REPLACE(REPLACE(SUBSTRING(MD5(CONCAT(UUID(), r.guest)), 1, 16), '0', 'x'), '1', 'y'), NULL)
FROM (SELECT 0 AS d, '09:00:00' AS at_time, 2 AS party, 'T1' AS tbl, 'Alex Sample' AS guest, NULL AS note, 'booked' AS status, 'staff' AS source
      UNION ALL SELECT 0, '10:30:00', 4, 'T3', 'Birthday group', 'Birthday cake, please', 'booked', 'staff'
      UNION ALL SELECT 0, '15:00:00', 6, 'T5', 'Book club', 'Quiet corner', 'booked', 'staff'
      UNION ALL SELECT 1, '08:30:00', 2, 'T2', 'Casey Sample', NULL, 'booked', 'staff'
      UNION ALL SELECT 1, '12:00:00', 4, 'Terrace 1', 'Dana Sample', 'Dog friendly seat', 'booked', 'staff'
      UNION ALL SELECT 2, '11:00:00', 3, 'T4', 'Eden Sample', NULL, 'requested', 'online'
      UNION ALL SELECT 3, '16:00:00', 2, 'T1', 'Finn Sample', NULL, 'requested', 'online'
      UNION ALL SELECT 1, '17:00:00', 2, 'T2', 'Gray Sample', NULL, 'cancelled', 'staff') r
LEFT JOIN venue_tables t ON t.venue_id = @v AND t.name = r.tbl
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM reservations x WHERE x.venue_id = @v AND x.created_by = 'Sample data');

-- ---- This week's rota ----------------------------------------------------------------------------------------------------
SET @monday = CURDATE() - INTERVAL WEEKDAY(CURDATE()) DAY;
INSERT INTO rota_shifts (venue_id, staff_id, name, day, start_time, end_time, note)
SELECT @v, s.id, s.name, @monday + INTERVAL w.dow DAY, w.start_time, w.end_time, 'Sample shift'
FROM (SELECT 'Anna' AS who, 0 AS dow, '08:00:00' AS start_time, '16:00:00' AS end_time
      UNION ALL SELECT 'Anna', 1, '08:00:00', '16:00:00' UNION ALL SELECT 'Anna', 2, '08:00:00', '16:00:00'
      UNION ALL SELECT 'Anna', 3, '08:00:00', '16:00:00' UNION ALL SELECT 'Anna', 4, '08:00:00', '16:00:00'
      UNION ALL SELECT 'Ben', 1, '10:00:00', '18:00:00' UNION ALL SELECT 'Ben', 2, '10:00:00', '18:00:00'
      UNION ALL SELECT 'Ben', 3, '10:00:00', '18:00:00' UNION ALL SELECT 'Ben', 4, '10:00:00', '18:00:00'
      UNION ALL SELECT 'Ben', 5, '10:00:00', '18:00:00'
      UNION ALL SELECT 'Cora', 4, '09:00:00', '17:00:00' UNION ALL SELECT 'Cora', 5, '09:00:00', '17:00:00'
      UNION ALL SELECT 'Cora', 6, '09:00:00', '15:00:00'
      UNION ALL SELECT 'Dani', 0, '07:00:00', '15:00:00' UNION ALL SELECT 'Dani', 1, '07:00:00', '15:00:00'
      UNION ALL SELECT 'Dani', 2, '07:00:00', '15:00:00' UNION ALL SELECT 'Dani', 3, '07:00:00', '15:00:00'
      UNION ALL SELECT 'Dani', 5, '07:00:00', '15:00:00'
      UNION ALL SELECT 'Eli', 0, '08:00:00', '14:00:00' UNION ALL SELECT 'Eli', 2, '08:00:00', '14:00:00'
      UNION ALL SELECT 'Eli', 4, '08:00:00', '14:00:00') w
JOIN staff s ON s.venue_id = @v AND s.name = w.who
WHERE @v IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM rota_shifts x WHERE x.venue_id = @v AND x.day BETWEEN @monday AND @monday + INTERVAL 6 DAY);

-- ---- Happy hour: 20 % off pastries on weekday afternoons (needs the time zone above) --------------------------------------
INSERT INTO happy_hours (venue_id, name, weekdays, start_time, end_time, percent_bp, category_id)
SELECT @v, 'Afternoon cake', 31, '15:00:00', '17:00:00', 2000, c.id
FROM menu_categories c
WHERE @v IS NOT NULL AND c.venue_id = @v AND c.name = 'Pastries'
  AND NOT EXISTS (SELECT 1 FROM happy_hours x WHERE x.venue_id = @v);

-- ---- Open bills to try paying by card (shares, items, a tip after paying) ------------------------------------------------
-- Three tables with an open bill, everything already brought: T3 (two guests' worth of items), T4 (four items for
-- "pay for my items") and T5 (a bigger round for equal shares). Added only for a table that has no open bill now.
DROP TEMPORARY TABLE IF EXISTS seed_bills;
CREATE TEMPORARY TABLE seed_bills (tbl VARCHAR(40), item VARCHAR(80), qty SMALLINT) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO seed_bills VALUES
  ('T3', 'Cappuccino', 2), ('T3', 'Butter croissant', 1), ('T3', 'Cheesecake slice', 1),
  ('T4', 'Latte macchiato', 1), ('T4', 'Fresh orange juice', 1), ('T4', 'Avocado toast', 1), ('T4', 'Chocolate brownie', 1),
  ('T5', 'Flat white', 2), ('T5', 'Cappuccino', 2), ('T5', 'Ham and cheese sandwich', 2), ('T5', 'Granola bowl', 1), ('T5', 'Banana bread', 2);
INSERT INTO bills (venue_id, table_id, table_name, code, status, opened_by, waiter_staff_id, waiter_name)
SELECT @v, t.id, t.name, REPLACE(REPLACE(SUBSTRING(MD5(CONCAT(UUID(), t.name)), 1, 12), '0', 'x'), '1', 'y'), 'open', 'Ben',
       (SELECT id FROM staff WHERE venue_id = @v AND name = 'Ben' LIMIT 1), 'Ben'
FROM venue_tables t
WHERE @v IS NOT NULL AND t.venue_id = @v AND t.name IN ('T3', 'T4', 'T5')
  AND EXISTS (SELECT 1 FROM menu_items i JOIN seed_bills b ON b.item = i.name WHERE i.venue_id = @v AND b.tbl = t.name)
  AND NOT EXISTS (SELECT 1 FROM bills x WHERE x.venue_id = @v AND x.table_id = t.id AND x.status = 'open');
INSERT INTO bill_lines (bill_id, item_id, name, price_minor, vat_rate, station, qty, ready, delivered, added_by)
SELECT bl.id, i.id, i.name, i.price_minor, i.vat_rate, i.station, b.qty, b.qty, b.qty, 'Ben'
FROM seed_bills b
JOIN menu_items i ON i.venue_id = @v AND i.name = b.item
JOIN bills bl ON bl.venue_id = @v AND bl.table_name = b.tbl AND bl.status = 'open' AND bl.opened_by = 'Ben'
WHERE @v IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM bill_lines x WHERE x.bill_id = bl.id);

-- ---- Guests' feedback (what the table's QR menu page collects), only while the venue has none --------------------------------
INSERT INTO venue_feedback (venue_id, table_id, table_name, rating, comment, created_at)
SELECT @v, t.id, t.name, f.rating, f.comment, UTC_TIMESTAMP() - INTERVAL f.hours_ago HOUR
FROM (
  SELECT 'T1' AS tbl, 5 AS rating, 'Best flat white in town, and so quick!' AS comment, 3 AS hours_ago
  UNION ALL SELECT 'T3', 4, 'Lovely place. The croissant was warm. A little loud at noon.', 27
  UNION ALL SELECT 'Terrace 1', 5, NULL, 51
  UNION ALL SELECT 'T4', 3, 'Good coffee but we waited a while for the bill.', 76
  UNION ALL SELECT 'Bar 1', 5, 'Friendly staff, thank you Ben!', 120
  UNION ALL SELECT 'T2', 2, 'My cappuccino was lukewarm.', 190) f
JOIN venue_tables t ON t.venue_id = @v AND t.name = f.tbl
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM venue_feedback x WHERE x.venue_id = @v);

-- ---- The venue page (/v/<slug>): switched on with a tagline, only while the venue has no page settings ----------------------
INSERT INTO venue_landing (venue_id, enabled, theme, accent, tagline, about, links, updated_at)
SELECT @v, 1, 'light', 'amber', 'Small-batch coffee and fresh pastries',
  'A neighbourhood coffee shop: beans roasted nearby, pastries baked every morning and a table for everyone.',
  '[{"label":"Our website","url":"https://example.com","icon":"website"}]', UTC_TIMESTAMP()
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM venue_landing x WHERE x.venue_id = @v);

-- ---- Gallery of the venue page (two plain sample pictures to replace with real photos), only while the venue has none ------
INSERT INTO venue_landing_photos (venue_id, photo, caption, sort_order, created_at)
SELECT @v, p.photo, p.caption, p.place, UTC_TIMESTAMP()
FROM (SELECT 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==' AS photo, 'Our counter' AS caption, 1 AS place
      UNION ALL SELECT 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'The terrace', 2) p
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM venue_landing_photos x WHERE x.venue_id = @v);

-- ---- Visit numbers of the venue page (numbers only), only while the venue has none ------------------------------------------
INSERT INTO venue_landing_views (venue_id, day, views, scans)
SELECT @v, UTC_DATE() - INTERVAL n.d DAY, 8 + n.d * 3 % 11, n.d % 4
FROM (SELECT 0 AS d UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6) n
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM venue_landing_views x WHERE x.venue_id = @v);

-- ---- Takeaway and delivery (/takeaway): settings and three sample orders, only while the venue has none --------------------------
INSERT INTO venue_takeaway (venue_id, pickup_on, delivery_on, min_minor, prep_minutes, delivery_note, later_on)
SELECT @v, 1, 1, ROUND(5 * @mult * @unit), 15, 'We deliver within 3 km of the shop.', 1
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM venue_takeaway x WHERE x.venue_id = @v);
INSERT INTO takeaway_orders (venue_id, code, kind, guest_name, phone, address, note, items, total_minor, status, answered_by, answered_at, eta_at, created_at)
SELECT @v, o.code, o.kind, o.guest_name, o.phone, o.address, o.note, o.items, ROUND(o.total * @mult * @unit), o.status,
  o.answered_by, o.answered_at, IF(o.status = 'accepted', UTC_TIMESTAMP() + INTERVAL 9 MINUTE, NULL), UTC_TIMESTAMP() - INTERVAL o.ago MINUTE
FROM (
  SELECT 'DemoPick2345' AS code, 'pickup' AS kind, 'Kata Nagy' AS guest_name, '+36 30 555 0101' AS phone, NULL AS address,
         'No sugar please' AS note,
         CONCAT('[{"qty":2,"note":null,"name":"Flat white","priceMinor":', ROUND(3.5 * @mult * @unit), '}]') AS items,
         7 AS total, 'waiting' AS status, NULL AS answered_by, NULL AS answered_at, 4 AS ago
  UNION ALL
  SELECT 'DemoCafe2345', 'pickup', 'Eva Szabo', '+36 30 555 0103', NULL, NULL,
         CONCAT('[{"qty":2,"note":"oat milk","name":"Latte","priceMinor":', ROUND(3.8 * @mult * @unit), ',"itemId":0,"station":"coffee"}]'), 8,
         'accepted', 'Anna', UTC_TIMESTAMP() - INTERVAL 6 MINUTE, 7
  UNION ALL
  SELECT 'DemoRide2345', 'delivery', 'Peter Kovacs', '+36 30 555 0102', 'Main street 12, 2nd floor', NULL,
         CONCAT('[{"qty":1,"note":null,"name":"Cappuccino","priceMinor":', ROUND(4 * @mult * @unit), '}]'), 4, 'done',
         'Anna', UTC_TIMESTAMP() - INTERVAL 80 MINUTE, 95
) o
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM takeaway_orders x WHERE x.venue_id = @v);

-- One accepted order with a dish taken off, only while none has one.
INSERT INTO takeaway_orders (venue_id, code, kind, guest_name, phone, address, note, items, total_minor, status, answered_by, answered_at, eta_at, created_at, removed_items)
SELECT @v, 'DemoPart2345', 'pickup', 'Lili Toth', '+36 30 555 0104', NULL, NULL,
  CONCAT('[{"qty":1,"note":null,"name":"Latte","priceMinor":', ROUND(3.8 * @mult * @unit), ',"itemId":0,"station":"coffee"}]'),
  ROUND(3.8 * @mult * @unit), 'accepted', 'Anna', UTC_TIMESTAMP() - INTERVAL 3 MINUTE, UTC_TIMESTAMP() + INTERVAL 12 MINUTE,
  UTC_TIMESTAMP() - INTERVAL 5 MINUTE,
  CONCAT('[{"qty":1,"name":"Carrot cake","priceMinor":', ROUND(4 * @mult * @unit), ',"reason":"We are out of an ingredient"}]')
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM takeaway_orders x WHERE x.venue_id = @v AND x.removed_items IS NOT NULL);

-- One refunded dish today, so the closing and the reports show a refund (only while there is none yet).
INSERT INTO bill_voids (venue_id, day, table_name, name, qty, amount_minor, reason, voided_by)
SELECT @v, UTC_DATE(), 'Pickup', 'Cappuccino', 1, ROUND(4 * @mult * @unit), '↩️ We got the order wrong', 'Anna'
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM bill_voids x WHERE x.venue_id = @v AND x.reason LIKE '↩️%');

-- ---- Gift cards and loyalty cards ----------------------------------------------------------------------------------------
INSERT IGNORE INTO gift_cards (venue_id, code, initial_minor, balance_minor, sold_payment, sold_by)
SELECT @v, g.code, ROUND(g.amount * @mult * @unit), ROUND(g.balance * @mult * @unit), 'cash', 'Anna'
FROM (SELECT 'KAFE234567' AS code, 25 AS amount, 25 AS balance UNION ALL SELECT 'BEAN892346', 20, 10) g
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM gift_cards x WHERE x.venue_id = @v AND x.code = g.code);
INSERT INTO loyalty_cards (venue_id, code, stamps, rewards_given, created_by, last_stamp_at)
SELECT @v, l.code, l.stamps, 0, 'Anna', UTC_TIMESTAMP() - INTERVAL 2 DAY
FROM (SELECT 'KAFE2345' AS code, 3 AS stamps UNION ALL SELECT 'BEAN6789', 8) l
WHERE @v IS NOT NULL AND NOT EXISTS (SELECT 1 FROM loyalty_cards x WHERE x.venue_id = @v AND x.code = l.code);

-- ---- History for the reports and the closing: the last 14 days that have no takings yet ----------------------------------
DROP TEMPORARY TABLE IF EXISTS seed_days;
CREATE TEMPORARY TABLE seed_days (n TINYINT, day DATE) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO seed_days (n, day)
SELECT n.n, CURDATE() - INTERVAL n.n DAY FROM (
  SELECT 1 AS n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6
  UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9 UNION ALL SELECT 10 UNION ALL SELECT 11
  UNION ALL SELECT 12 UNION ALL SELECT 13 UNION ALL SELECT 14) n
WHERE @v IS NOT NULL AND @with_history = 1
  AND NOT EXISTS (SELECT 1 FROM sales_days s WHERE s.venue_id = @v AND s.day = CURDATE() - INTERVAL n.n DAY);
-- Per day: bills, gross (7.20 a bill), a tip on most days, 70 % of the sales at the standard VAT rate.
DROP TEMPORARY TABLE IF EXISTS seed_sales;
CREATE TEMPORARY TABLE seed_sales (day DATE, bills INT, gross BIGINT, tip BIGINT, gross1 BIGINT, discount BIGINT) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO seed_sales
SELECT d.day, 38 + MOD(d.n * 7, 13),
       (38 + MOD(d.n * 7, 13)) * ROUND(7.2 * @mult * @unit),
       IF(MOD(d.n, 4) = 0, 0, ROUND((38 + MOD(d.n * 7, 13)) * ROUND(7.2 * @mult * @unit) * 0.06)),
       ROUND((38 + MOD(d.n * 7, 13)) * ROUND(7.2 * @mult * @unit) * 0.7),
       IF(MOD(d.n, 5) = 0, ROUND((38 + MOD(d.n * 7, 13)) * ROUND(7.2 * @mult * @unit) * 0.015), 0)
FROM seed_days d;
INSERT INTO sales_vat (venue_id, day, vat_rate, gross_minor, net_minor)
SELECT @v, s.day, @vat1, s.gross1, ROUND(s.gross1 * 10000 / (10000 + @vat1)) FROM seed_sales s
ON DUPLICATE KEY UPDATE gross_minor = gross_minor + VALUES(gross_minor), net_minor = net_minor + VALUES(net_minor);
INSERT INTO sales_vat (venue_id, day, vat_rate, gross_minor, net_minor)
SELECT @v, s.day, @vat2, s.gross - s.gross1, ROUND((s.gross - s.gross1) * 10000 / (10000 + @vat2)) FROM seed_sales s
ON DUPLICATE KEY UPDATE gross_minor = gross_minor + VALUES(gross_minor), net_minor = net_minor + VALUES(net_minor);
INSERT INTO sales_days (venue_id, day, bills, gross_minor, net_minor, tip_minor, cash_minor, card_minor, other_minor, discount_minor)
SELECT @v, s.day, s.bills, s.gross,
       ROUND(s.gross1 * 10000 / (10000 + @vat1)) + ROUND((s.gross - s.gross1) * 10000 / (10000 + @vat2)),
       s.tip, ROUND((s.gross + s.tip) * 0.35), s.gross + s.tip - ROUND((s.gross + s.tip) * 0.35), 0, s.discount
FROM seed_sales s;
-- The last three days are closed (the cash count is a little off on one of them).
INSERT IGNORE INTO day_closings (venue_id, day, closed_by, closed_at, float_minor, counted_cash_minor, expected_cash_minor,
                                 gross_minor, tip_minor, bills, note, discount_minor, void_minor)
SELECT @v, s.day, 'Anna', TIMESTAMP(s.day, '18:30:00'), ROUND(50 * @mult * @unit),
       ROUND(50 * @mult * @unit) + ROUND((s.gross + s.tip) * 0.35) - IF(d.n = 2, ROUND(1 * @mult * @unit), 0),
       ROUND(50 * @mult * @unit) + ROUND((s.gross + s.tip) * 0.35),
       s.gross, s.tip, s.bills, IF(d.n = 2, 'One coin short', NULL), s.discount, 0
FROM seed_sales s JOIN seed_days d ON d.day = s.day WHERE d.n <= 3;
-- The month's best sellers (only when the month has none yet).
INSERT INTO sales_items (venue_id, month, name, qty, gross_minor)
SELECT @v, DATE_FORMAT(CURDATE(), '%Y-%m'), i.name, 20 + MOD(CRC32(i.name), 140), (20 + MOD(CRC32(i.name), 140)) * i.price_minor
FROM menu_items i JOIN seed_items s ON s.name = i.name
WHERE @v IS NOT NULL AND @with_history = 1 AND i.venue_id = @v
  AND NOT EXISTS (SELECT 1 FROM sales_items x WHERE x.venue_id = @v AND x.month = DATE_FORMAT(CURDATE(), '%Y-%m'));

-- ---- Result -------------------------------------------------------------------------------------------------------------------
SELECT IF(@v IS NULL,
  'NOTHING DONE: set @slug to your coffee shop''s slug at the top (and import the venue migrations up to 0042 first)',
  CONCAT('Done for the venue "', (SELECT name FROM venues WHERE id = @v), '": ',
    (SELECT COUNT(*) FROM menu_items WHERE venue_id = @v), ' menu items, ',
    (SELECT COUNT(*) FROM ingredients WHERE venue_id = @v), ' ingredients, ',
    (SELECT COUNT(*) FROM suppliers WHERE venue_id = @v), ' suppliers, ',
    (SELECT COUNT(*) FROM venue_tables WHERE venue_id = @v), ' tables, ',
    (SELECT COUNT(*) FROM staff WHERE venue_id = @v), ' staff')) AS result;
