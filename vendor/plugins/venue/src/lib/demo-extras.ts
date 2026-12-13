// The newer features of the demo venue (0.112.0): takeaway, the venue page with ratings, opening hours and online
// booking, happy hour, gift and loyalty cards, suppliers, clocking and the rota, and the payment note's seller. Made
// with the same functions as the app; every name, address and number is invented.

import { randomBytes } from 'node:crypto';
import type { PluginDatabase as Db } from '@devquake/plugin-sdk';
import { defaultWeek } from './availability';
import { codeFromBytes } from './booking';
import { createOnlineRequest } from './booking-data';
import { clockIn, addEntry } from './clock-data';
import { setBooking, setLegal, venueById, type Venue } from './data';
import { addDays, type IsoDate } from './dates';
import { addFeedback } from './feedback-data';
import { billTakeaway } from './floor';
import { cancelTakeaway, removeDishes } from './takeaway-cancel-data';
import { sellCard } from './gift-data';
import { checkOrder } from './guest-orders';
import { saveRules } from './happy-data';
import { setWeekHours } from './hours-data';
import { setLandingEnabled, saveLanding } from './landing-data';
import { setNotice } from './landing-notice';
import { createCard, setLoyalty, stampCard } from './loyalty-data';
import { createOrder, createSupplier, sendOrder } from './purchasing-data';
import { addShift } from './rota-data';
import { moveTakeaway, placeTakeaway, saveTakeaway } from './takeaway-data';
import { keepWanted, saveLater } from './takeaway-later';

/** The course of the demo's dishes, so that switching courses on in Settings has something to order. */
export const DEMO_COURSES: Record<string, number> = { Breakfast: 2, Cakes: 3 };

/** The seller on the demo's payment notes and its booking settings; set before any bill is paid. */
export async function setUpDemoSeller(db: Db, venue: Venue): Promise<Venue> {
  await setLegal(db, venue.id, {
    legalName: 'Demo Café Lumen (not a real company)',
    address: '1 Example Street, 1010 Demo Town',
    taxId: 'ATU00000000',
    regNo: '',
    phone: '+43 000 000 000',
    prefix: 'DEMO',
    footer: 'A sample payment note from the demo venue.',
  });
  await setBooking(db, venue.id, { online: true, maxParty: 8, daysAhead: 30, noticeHours: 2 });
  return (await venueById(db, venue.id))!;
}

export interface DemoRefs {
  /** Menu items by name. */
  items: Map<string, { id: number }>;
  categories: Map<string, number>;
  staff: Map<string, number>;
  tables: { id: number; name: string }[];
  ingredients: Map<string, number>;
  menu: Parameters<typeof checkOrder>[1] & Parameters<typeof placeTakeaway>[4];
}

/** Everything that uses the menu, the staff and the tables. Call before the last stock count. */
export async function fillDemoExtras(
  db: Parameters<typeof billTakeaway>[0],
  venue: Venue,
  today: IsoDate,
  me: string,
  refs: DemoRefs,
) {
  const id = venue.id;
  const item = (name: string) => refs.items.get(name)!.id;

  // Takeaway and delivery: one order in each state the staff meet.
  await saveTakeaway(db, id, {
    pickupOn: true,
    deliveryOn: true,
    minMinor: 800,
    prepMinutes: 20,
    deliveryNote: 'Within 3 km of the café, cash or card at the door.',
  });
  await saveLater(db, id, true);
  const order = async (
    kind: 'pickup' | 'delivery',
    name: string,
    phone: string,
    picks: [string, number, string?][],
    moves: ('accepted' | 'ready')[],
    note: string | null = null,
  ) => {
    const lines = checkOrder(
      picks.map(([dish, qty, wish]) => ({ itemId: item(dish), qty, note: wish })),
      refs.menu,
    );
    if (!lines) return null;
    const placed = await placeTakeaway(
      db,
      id,
      {
        kind,
        name,
        phone,
        address: kind === 'delivery' ? '12 Sample Lane, 2nd floor' : null,
        note,
      },
      lines,
      refs.menu,
    );
    if (placed === 'busy') return null;
    for (const to of moves) await moveTakeaway(db, id, placed.id, to, 'Anna');
    return placed.id;
  };
  const paid = await order(
    'pickup',
    'Jonas W.',
    '+43 000 100 001',
    [['Cappuccino', 2]],
    ['accepted', 'ready'],
  );
  if (paid) {
    // Paid half in cash, half by card, to show a payment with several methods.
    const [row] = await db.query<{ total_minor: number | string }>(
      'SELECT total_minor FROM takeaway_orders WHERE id = ? AND venue_id = ?',
      [paid, id],
    );
    const total = Number(row?.total_minor ?? 0);
    const cash = Math.floor(total / 2);
    await billTakeaway(db, venue, paid, 'card', 'Anna', today, () => 'Pickup', null, {
      parts: { cash, card: total - cash },
    });
  }
  // One with a dish taken off, so the list shows what that looks like.
  const fewer = await order(
    'pickup',
    'Sara N.',
    '+43 000 100 006',
    [['Cappuccino', 2]],
    ['accepted'],
  );
  if (fewer)
    await removeDishes(
      db,
      venue,
      fewer,
      [{ line: 0, name: 'Cappuccino', qty: 1 }],
      'We are out of an ingredient',
      'Anna',
      today,
    );
  // One handed over, paid and then refunded, so the closing and the reports show a refund.
  const back = await order(
    'pickup',
    'Lena F.',
    '+43 000 100 005',
    [['Cappuccino', 1]],
    ['accepted', 'ready'],
  );
  if (back) {
    await billTakeaway(db, venue, back, 'cash', 'Anna', today, () => 'Pickup');
    await cancelTakeaway(db, venue, back, 'We got the order wrong', 'Anna', today);
  }
  await order('pickup', 'Mira K.', '+43 000 100 002', [['Carrot cake', 2]], ['accepted', 'ready']);
  // One asked for later today.
  const later = await order('pickup', 'Noah B.', '+43 000 100 007', [['Cappuccino', 1]], []);
  if (later) await keepWanted(db, id, later, '18:00', 'UTC');
  await order(
    'delivery',
    'The office upstairs',
    '+43 000 100 003',
    [
      ['Avocado toast', 2, 'No chilli'],
      ['Fresh orange juice', 2],
    ],
    ['accepted'],
    'Please ring twice',
  );
  await order(
    'pickup',
    'Paul D.',
    '+43 000 100 004',
    [
      ['Flat white', 2],
      ['Cheesecake', 1],
    ],
    [],
  );

  // Opening hours (closed Sunday evenings early) and one online booking request waiting for an answer.
  const week = defaultWeek().map((_, day) => ({
    opens: day >= 5 ? '09:00' : '08:00',
    closes: day === 6 ? '18:00' : '22:00',
  }));
  await setWeekHours(db, id, week);
  await createOnlineRequest(
    db,
    id,
    {
      day: addDays(today, 3),
      time: '13:00',
      partySize: 3,
      guestName: 'Ms Winter',
      phone: '+43 000 100 005',
      email: null,
      note: 'By the window if possible',
    },
    codeFromBytes(randomBytes(16)),
    today,
    refs.tables.filter((t) => t.name === 'Table 3'),
    'en',
  );

  // The venue's own page for guests, saying plainly that it is a demo, with a few ratings.
  await saveLanding(db, id, {
    theme: 'light',
    accent: 'amber',
    tagline: 'Breakfast, coffee and cake',
    about: 'A sample café to show what a venue page can look like.',
    showMenu: true,
    showHours: true,
    showRating: true,
    address: '1 Example Street, 1010 Demo Town',
    phone: '+43 000 000 000',
    email: 'hello@example.com',
    links: [],
  });
  await setNotice(db, id, {
    text: 'This is a demo venue: nothing here is real, and no order or booking is served.',
    on: true,
  });
  await setLandingEnabled(db, id, true);
  const ratings: [number, string | null][] = [
    [5, 'The carrot cake is the best in town.'],
    [4, 'Friendly, a little slow at lunch.'],
    [5, null],
    [5, 'Lovely flat white.'],
    [3, 'The terrace was cold.'],
    [4, null],
  ];
  for (const [i, [rating, comment]] of ratings.entries()) {
    const table = refs.tables[i];
    if (!table) continue;
    await addFeedback(db, id, table, rating, comment);
    // Spread over the last days.
    await db.execute(
      `UPDATE venue_feedback SET created_at = UTC_TIMESTAMP() - INTERVAL ? DAY
        WHERE venue_id = ? AND table_id = ?`,
      [i, id, table.id],
    );
  }

  // Happy hour on cakes, weekday afternoons.
  await saveRules(
    db,
    id,
    [
      {
        name: 'Cake o’clock',
        weekdays: 0b0011111,
        start: '14:00',
        end: '16:00',
        percentBp: 2000,
        categoryId: refs.categories.get('Cakes') ?? null,
      },
    ],
    'Europe/Vienna',
  );

  // Gift cards and loyalty cards.
  await sellCard(db, id, 5000, 'card', 'Lena', addDays(today, -6));
  await sellCard(db, id, 2000, 'cash', 'Anna', today);
  const loyalty = {
    on: true,
    stamps: 8,
    minMinor: 400,
    reward: 'A free coffee',
    rewardBp: 0,
  };
  await setLoyalty(db, id, loyalty);
  for (const stamps of [8, 5, 2]) {
    const card = await createCard(db, id, 'Anna', addDays(today, -7));
    if (!card) continue;
    for (let n = 0; n < stamps; n++) await stampCard(db, id, card.code, loyalty, 1000, today);
  }

  // Suppliers with an order on its way and one still being written.
  const ingredient = (name: string) => refs.ingredients.get(name)!;
  const dairy = await createSupplier(
    db,
    id,
    {
      name: 'Fresh Dairy Ltd',
      phone: '+43 000 200 001',
      email: 'orders@example.com',
      note: 'Delivers Monday and Thursday',
    },
    [ingredient('Whole milk'), ingredient('Oat drink'), ingredient('Eggs')],
  );
  const beans = await createSupplier(
    db,
    id,
    { name: 'Café Beans Co', phone: null, email: 'beans@example.com', note: null },
    [ingredient('Coffee beans')],
  );
  const sent = await createOrder(db, id, dairy, me, {
    level: 'weekly',
    note: null,
    lines: [
      { ingredientId: ingredient('Whole milk'), qty: 50 },
      { ingredientId: ingredient('Oat drink'), qty: 18 },
    ],
  });
  await sendOrder(db, id, sent);
  await createOrder(db, id, beans, me, {
    level: 'weekly',
    note: 'The usual roast',
    lines: [{ ingredientId: ingredient('Coffee beans'), qty: 9 }],
  });

  // A week of worked hours, one person on shift now, and the plan for the coming days.
  const people = [
    ['Anna', '07:00', '15:00'],
    ['Marco', '14:00', '22:00'],
    ['Tomás', '07:30', '14:30'],
    ['Sofia', '12:00', '20:00'],
  ] as const;
  for (const [name, start, end] of people) {
    const staffId = refs.staff.get(name)!;
    for (let back = 6; back >= 1; back--) {
      const day = addDays(today, -back);
      await addEntry(
        db,
        id,
        staffId,
        new Date(`${day}T${start}:00Z`),
        new Date(`${day}T${end}:00Z`),
        day,
        null,
        'Lena',
      );
    }
    for (let ahead = 0; ahead <= 5; ahead++)
      await addShift(db, id, staffId, addDays(today, ahead), start, end, null);
  }
  await clockIn(db, id, { id: refs.staff.get('Anna')!, name: 'Anna' }, today, new Date());
}
