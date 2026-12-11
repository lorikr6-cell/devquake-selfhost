import { menuOf } from '../lib/data';
import { withHappyPrices } from '../lib/happy-data';
import { floorApi } from '../lib/floor-api';
import { allergensOf } from '../lib/model';

// GET /api/floor/menu: the whole menu for staff (the waiters' app): every item with its
// details, price, allergens (keys; the app names them) and whether it can be ordered now: off
// the menu (available false) or an ingredient short (short lists them).
export const GET = floorApi(async ({ db, venue }) => {
  const menu = await menuOf(db, venue.id);
  // The price now: happy hours take their percentage off while they run (`wasMinor` is the list price then).
  const priced = await withHappyPrices(db, venue.id, menu.items).catch(() =>
    menu.items.map((i) => ({ ...i, wasMinor: null, happy: null })),
  );
  return {
    currency: venue.currency,
    decimals: venue.decimals,
    categories: menu.categories,
    items: priced.map((i) => ({
      id: i.id,
      categoryId: i.categoryId,
      name: i.name,
      description: i.description,
      priceMinor: i.priceMinor,
      wasMinor: i.wasMinor,
      happy: i.happy,
      station: i.station,
      allergens: allergensOf(i.allergens),
      available: i.available,
      short: i.short,
    })),
  };
});
