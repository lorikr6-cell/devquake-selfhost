import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The coffee shop's dummy-data script (db/demo/coffee-shop-demo.sql) must follow the app: the owner uses it to try
// every feature. It is not a migration. These checks fail when a migration or a table was added and the script was
// not updated (see CLAUDE.md: "Keep the demo SQL up to date").

const root = join(__dirname, '..', 'db');
const demo = readFileSync(join(root, 'demo', 'coffee-shop-demo.sql'), 'utf8');
const migrations = readdirSync(join(root, 'migrations'))
  .filter((f) => f.endsWith('.sql'))
  .sort();

describe('demo SQL', () => {
  it('names the latest migration it was written for', () => {
    const latest = migrations[migrations.length - 1]!.replace(/\.sql$/, '');
    const named = /^-- Requires venue migrations up to: (\S+)$/m.exec(demo)?.[1];
    expect(named).toBe(latest);
    expect(demo).toContain(`version = '${latest}'`);
  });

  it('only writes to tables that exist', () => {
    const created = new Set<string>();
    for (const f of migrations) {
      const sql = readFileSync(join(root, 'migrations', f), 'utf8');
      for (const m of sql.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)/g)) created.add(m[1]!);
    }
    const temp = new Set<string>();
    for (const m of demo.matchAll(/CREATE TEMPORARY TABLE (\w+)/g)) temp.add(m[1]!);
    const written = [...demo.matchAll(/INSERT (?:IGNORE )?INTO (\w+)/g)].map((m) => m[1]!);
    expect(written.length).toBeGreaterThan(10);
    for (const table of written) expect(created.has(table) || temp.has(table), table).toBe(true);
  });

  it('is safe to import: no slug typed in, no migration records, nothing destructive', () => {
    expect(demo).toContain("SET @slug = 'YOUR-COFFEE-SHOP-SLUG';");
    expect(demo).not.toMatch(/INSERT[^;]*schema_migrations/i);
    expect(demo).not.toMatch(/^\s*(DELETE FROM|TRUNCATE|DROP TABLE(?! IF EXISTS)|DROP DATABASE)/im);
    expect(demo).not.toMatch(/^\s*UPDATE (?!venues\b)/im);
  });

  it('gives its open bills codes the guests’ page accepts (no 0 or 1)', () => {
    expect(demo).toMatch(
      /SUBSTRING\(MD5\(CONCAT\(UUID\(\), t\.name\)\), 1, 12\), '0', 'x'\), '1', 'y'\), 'open'/,
    );
  });

  it('covers every feature area that has its own table', () => {
    const feature = [
      'venue_tables',
      'staff',
      'menu_categories',
      'menu_items',
      'ingredients',
      'recipe_lines',
      'suppliers',
      'supplier_ingredients',
      'purchase_orders',
      'purchase_order_lines',
      'haccp_points',
      'opening_hours',
      'happy_hours',
      'reservations',
      'rota_shifts',
      'gift_cards',
      'loyalty_cards',
      'sales_days',
      'sales_vat',
      'sales_items',
      'day_closings',
      'bills',
      'bill_lines',
      'venue_feedback',
      'venue_landing',
      'venue_landing_views',
      'venue_landing_photos',
      'venue_takeaway',
      'takeaway_orders',
      'stock_purchases',
    ];
    for (const table of feature)
      expect(demo, table).toMatch(new RegExp(`INSERT (?:IGNORE )?INTO ${table}\\b`));
  });
});
