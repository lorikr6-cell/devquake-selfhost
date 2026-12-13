import type { Metadata } from 'next';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { LandingItems } from '../components/landing-items';
import { listItems } from '../components/landing-menu-view';
import { LandingOrder } from '../components/landing-order';
import { LandingShell } from '../components/landing-shell';
import { LandingTakeaway } from '../components/landing-takeaway';
import { takeawayCartKey } from '../lib/landing-cart';
import { loadSkin } from '../components/landing-skin';
import { localeOf, translator } from '../i18n';
import { ingredientNamesOf } from '../lib/ingredient-names';
import { paletteOf } from '../lib/landing';
import { guestTable, loadLanding, orderView } from '../lib/landing-load';
import { withTable } from '../lib/landing-menu';
import { minimumOrder, offersAny } from '../lib/takeaway';
import { cardMinimum } from '../lib/stripe';
import { takeawayOf } from '../lib/takeaway-data';
import { secretKeyFrom } from '../lib/secret-box';
import { takeawayPayOffer } from '../lib/takeaway-pay-data';
import { publicMenu } from './public-menu';
import { TakeawayPaused } from '../components/takeaway-paused';
import { pausedUntil } from '../lib/takeaway-pause';
import { laterTimes } from '../lib/takeaway-later';

async function find(props: PluginPageProps) {
  const found = await loadLanding(props.ctx, props.params.slug, props.searchParams.t);
  if (!found || !found.venue.menuPublic || !found.landing.showMenu) return null;
  const menu = await publicMenu(props.ctx.db!, found.venue).catch(() => null);
  return menu ? { ...found, menu } : null;
}

export async function generateMetadata(props: PluginPageProps): Promise<Metadata> {
  const t = translator(localeOf(props.ctx), 'landing');
  const found = await find(props);
  if (!found) return { title: t('goneTitle'), robots: { index: false, follow: false } };
  return { title: `${t('menuTitle')} · ${found.venue.name}` };
}

/**
 * The full menu behind the venue page's "Full menu with allergens" link: every category in a container of its own with
 * all its items (description, what it is made of, allergens), and a search field that stays at the top of the screen.
 * Guests who came from a table, or who may order for pickup or delivery, order from here too.
 */
export default async function LandingFull(props: PluginPageProps) {
  const { ctx } = props;
  const locale = localeOf(ctx);
  const t = translator(locale, 'landing');
  const found = await find(props);
  if (!found)
    return (
      <section className="space-y-3">
        <h1 className="font-display text-3xl font-bold">{t('goneTitle')}</h1>
        <p>{t('goneBody')}</p>
      </section>
    );
  const { venue, landing, menu } = found;
  const db = ctx.db!;
  const p = paletteOf(landing.theme, landing.accent);
  const [skin, names, table, takeaway] = await Promise.all([
    loadSkin(db, venue, p),
    ingredientNamesOf(db, venue.id),
    guestTable(db, venue, props.searchParams),
    takeawayOf(db, venue.id),
  ]);
  const tableCode = table?.code ?? null;
  const tableOrderCode = venue.guestOrders ? tableCode : null;
  // A running pause takes the order bar away and says until when.
  const offered = !table && offersAny(takeaway);
  const paused = offered ? await pausedUntil(db, venue.id) : null;
  const takeawayKey = offered && !paused ? takeawayCartKey(venue.slug) : null;
  const laterChoices = takeawayKey
    ? (await laterTimes(db, venue.id, ctx.timeZone, takeaway.prepMinutes)).times
    : [];
  const orderCode = tableOrderCode ?? takeawayKey;
  const initialOrder = tableOrderCode && table ? await orderView(db, venue.id, table.id) : null;
  const items = listItems(menu, names);
  const byId = new Map(items.map((i) => [i.id, i]));
  const groups = menu.categories
    .map((c) => ({
      title: c.name,
      items: menu.items
        .filter((m) => m.categoryId === c.id)
        .map((m) => byId.get(m.id))
        .filter((x): x is (typeof items)[number] => !!x),
    }))
    .filter((g) => g.items.length > 0);
  const catalog = menu.items
    .filter((i) => i.available)
    .map((i) => ({ id: i.id, name: i.name, priceMinor: i.priceMinor }));
  return (
    <LandingShell
      ctx={ctx}
      locale={locale}
      p={p}
      isOwner={ctx.user?.id === venue.ownerUserId}
      editLabel={t('homeEdit')}
    >
      <nav className="mx-auto max-w-2xl text-sm">
        <a
          href={withTable(`/v/${venue.slug}`, tableCode)}
          className="font-medium underline"
          style={{ color: p.accent }}
        >
          ← {venue.name}
        </a>
      </nav>
      <section className="mx-auto max-w-2xl space-y-4">
        <h1 className="font-display text-3xl font-bold">{t('menuTitle')}</h1>
        <LandingItems
          groups={groups}
          currency={menu.currency}
          decimals={menu.decimals}
          styles={skin.styles}
          code={orderCode}
          search
          sticky={p.bg}
        />
      </section>
      {paused ? <TakeawayPaused ctx={ctx} until={paused} /> : null}

      {takeawayKey ? (
        <LandingTakeaway
          askEmail={Boolean(ctx.guestMail)}
          times={laterChoices}
          slug={venue.slug}
          catalog={catalog}
          currency={menu.currency}
          decimals={menu.decimals}
          pickup={takeaway.pickupOn}
          delivery={takeaway.deliveryOn}
          minMinor={minimumOrder(
            takeaway.minMinor,
            await takeawayPayOffer(db, venue, secretKeyFrom() !== null),
            cardMinimum(venue.currency, venue.decimals),
          )}
          prepMinutes={takeaway.prepMinutes}
          deliveryNote={takeaway.deliveryNote}
          accent={skin.bar}
          pay={await takeawayPayOffer(db, venue, secretKeyFrom() !== null)}
        />
      ) : null}
      {tableOrderCode ? (
        <LandingOrder
          code={tableOrderCode}
          catalog={catalog}
          currency={menu.currency}
          decimals={menu.decimals}
          initial={initialOrder}
          accent={skin.bar}
        />
      ) : null}
    </LandingShell>
  );
}
