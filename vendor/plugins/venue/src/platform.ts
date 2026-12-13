import type { PluginPlatformModule } from '@devquake/plugin-sdk';

/** Hooks the platform calls (ADR 0007): dashboard numbers, public totals, removing a member. */

export const getStats: PluginPlatformModule['getStats'] = async ({ db }) => {
  if (!db) return [];
  const { totals } = await import('./lib/data');
  const t = await totals(db);
  return [
    { label: 'Venues', value: t.venues },
    { label: 'Menu items', value: t.items },
  ];
};

/** Public totals (ADR 0038): never about a person. */
export const getHighlights: PluginPlatformModule['getHighlights'] = async ({ db }) => {
  if (!db) return [];
  const { totals } = await import('./lib/data');
  const t = await totals(db);
  return [
    {
      value: t.venues,
      label: {
        en: 'Venues',
        de: 'Lokale',
        ro: 'Localuri',
        hu: 'Vendéglátóhelyek',
        it: 'Locali',
        es: 'Locales',
      },
      icon: '☕',
    },
    {
      value: t.items,
      label: {
        en: 'Menu items',
        de: 'Gerichte und Getränke',
        ro: 'Produse în meniu',
        hu: 'Étlap tételei',
        it: 'Voci di menu',
        es: 'Platos y bebidas',
      },
      icon: '🍽️',
    },
  ];
};

/** The member's venue with its staff, tablets and menu goes with them. */
export const deleteUserData: PluginPlatformModule['deleteUserData'] = async (userId, { db }) => {
  if (!db) return;
  const { deleteVenueOf } = await import('./lib/data');
  await deleteVenueOf(db, userId);
};

/**
 * The scheduled run (ADR 0014; no timers of our own): finalised bills older than six months go;
 * the sales numbers stay for the owner's reports.
 */
export const scheduled: PluginPlatformModule['scheduled'] = async ({ db }) => {
  if (!db) return;
  const { deleteOldBills } = await import('./lib/floor');
  const { deleteOldCalls } = await import('./lib/calls');
  const { deleteOldMoves } = await import('./lib/stock');
  const { deleteOldPurchases } = await import('./lib/reports-data');
  await deleteOldBills(db);
  const { deleteUnusedSellers } = await import('./lib/seller-data');
  await deleteUnusedSellers(db);
  const { deleteOldEvents } = await import('./lib/stripe-data');
  await deleteOldEvents(db);
  const { deleteOldChecks } = await import('./lib/haccp-data');
  await deleteOldChecks(db);
  const { deleteOldEntries } = await import('./lib/clock-data');
  await deleteOldEntries(db);
  const { deleteOldShifts } = await import('./lib/rota-data');
  await deleteOldShifts(db);
  const { deleteOldReservations } = await import('./lib/reservations-data');
  await deleteOldReservations(db);
  const { deleteOldOrders: deleteOldPurchaseOrders } = await import('./lib/purchasing-data');
  await deleteOldPurchaseOrders(db);
  const { deleteOldCards } = await import('./lib/gift-data');
  await deleteOldCards(db);
  const { deleteOldCards: deleteOldLoyaltyCards } = await import('./lib/loyalty-data');
  await deleteOldLoyaltyCards(db);
  await deleteOldCalls(db);
  await deleteOldMoves(db);
  await deleteOldPurchases(db);
  const { deleteOldOrders } = await import('./lib/guest-orders');
  await deleteOldOrders(db);
  const { deleteOldFeedback } = await import('./lib/feedback-data');
  await deleteOldFeedback(db);
  const { deleteOldViews } = await import('./lib/landing-views');
  await deleteOldViews(db);
  const { deleteOldTakeaway } = await import('./lib/takeaway-data');
  await deleteOldTakeaway(db);
  const { deleteOldGuestContacts } = await import('./lib/takeaway-guest-contact');
  await deleteOldGuestContacts(db);
  const { deleteOldTakeawayPays } = await import('./lib/takeaway-pay-data');
  const { KEEP_DAYS: takeawayDays } = await import('./lib/takeaway');
  await deleteOldTakeawayPays(db, takeawayDays);
};
