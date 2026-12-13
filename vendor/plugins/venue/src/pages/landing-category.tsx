import type { Metadata } from 'next';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { LandingItems } from '../components/landing-items';
import { listItems } from '../components/landing-menu-view';
import { LandingOrder } from '../components/landing-order';
import { LandingTakeaway } from '../components/landing-takeaway';
import { takeawayCartKey } from '../lib/landing-cart';
import { LandingShell } from '../components/landing-shell';
import { loadSkin } from '../components/landing-skin';
import { localeOf, translator } from '../i18n';
import { ingredientNamesOf } from '../lib/ingredient-names';
import { paletteOf } from '../lib/landing';
import { minimumOrder, offersAny } from '../lib/takeaway';
import { cardMinimum } from '../lib/stripe';
import { takeawayOf } from '../lib/takeaway-data';
import { secretKeyFrom } from '../lib/secret-box';
import { takeawayPayOffer } from '../lib/takeaway-pay-data';
import { guestTable, loadLanding, orderView } from '../lib/landing-load';
import { categoryCounts, needsSearch, neighbours, withTable } from '../lib/landing-menu';
import { publicMenu } from './public-menu';
import { TakeawayPaused } from '../components/takeaway-paused';
import { pausedUntil } from '../lib/takeaway-pause';
import { laterTimes } from '../lib/takeaway-later';

async function find(props: PluginPageProps) {
  const found = await loadLanding(props.ctx, props.params.slug, props.searchParams.t);
  if (!found || !found.venue.menuPublic || !found.landing.showMenu) return null;
  const menu = await publicMenu(props.ctx.db!, found.venue).catch(() => null);
  const id = Number(props.params.id);
  const category = menu?.categories.find((c) => c.id === id);
  return menu && category ? { ...found, menu, category } : null;
}

export async function generateMetadata(props: PluginPageProps): Promise<Metadata> {
  const t = translator(localeOf(props.ctx), 'landing');
  const found = await find(props);
  if (!found) return { title: t('goneTitle'), robots: { index: false, follow: false } };
  return { title: `${found.category.name} · ${found.venue.name}` };
}

/**
 * One category of the venue page's menu: its items (a search field only when there are more than a few), a way back to
 * the page and to the neighbouring categories, and the guest's order bar when they came from a table that may order.
 */
export default async function LandingCategory(props: PluginPageProps) {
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
  const { venue, landing, menu, category } = found;
  const db = ctx.db!;
  const p = paletteOf(landing.theme, landing.accent);
  const [skin, names, table] = await Promise.all([
    loadSkin(db, venue, p),
    ingredientNamesOf(db, venue.id),
    guestTable(db, venue, props.searchParams),
  ]);
  const counts = categoryCounts(menu.categories, menu.items);
  const here = counts.find((c) => c.id === category.id);
  const { prev, next } = neighbours(counts, category.id);
  const nameOf = (id: number | null) => counts.find((c) => c.id === id)?.name ?? '';
  const tableCode = table?.code ?? null;
  const tableOrderCode = venue.guestOrders ? tableCode : null;
  const takeaway = await takeawayOf(db, venue.id);
  // A running pause takes the order bar away and says until when.
  const offered = !table && offersAny(takeaway);
  const paused = offered ? await pausedUntil(db, venue.id) : null;
  const takeawayKey = offered && !paused ? takeawayCartKey(venue.slug) : null;
  const laterChoices = takeawayKey
    ? (await laterTimes(db, venue.id, ctx.timeZone, takeaway.prepMinutes)).times
    : [];
  const orderCode = tableOrderCode ?? takeawayKey;
  const initialOrder = tableOrderCode && table ? await orderView(db, venue.id, table.id) : null;
  const link = (id: number) => withTable(`/v/${venue.slug}/c/${id}`, tableCode);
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
        {skin.wrap(
          <div className="space-y-4">
            <h1 className="font-display text-3xl font-bold">
              {category.name} <span className="text-xl opacity-70">({here?.count ?? 0})</span>
            </h1>
            <LandingItems
              groups={[{ title: null, items: listItems(menu, names, category.id) }]}
              currency={menu.currency}
              decimals={menu.decimals}
              styles={skin.styles}
              code={orderCode}
              search={needsSearch(here?.count ?? 0)}
            />
          </div>,
        )}
        <div className="flex items-center justify-between gap-3 text-sm font-medium">
          {prev !== null ? (
            <a href={link(prev)} className="underline" style={{ color: p.accent }}>
              ← {nameOf(prev)}
            </a>
          ) : (
            <span />
          )}
          {next !== null ? (
            <a href={link(next)} className="underline" style={{ color: p.accent }}>
              {nameOf(next)} →
            </a>
          ) : null}
        </div>
      </section>
      {paused ? <TakeawayPaused ctx={ctx} until={paused} /> : null}

      {takeawayKey ? (
        <LandingTakeaway
          askEmail={Boolean(ctx.guestMail)}
          times={laterChoices}
          slug={venue.slug}
          catalog={menu.items
            .filter((i) => i.available)
            .map((i) => ({ id: i.id, name: i.name, priceMinor: i.priceMinor }))}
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
          catalog={menu.items
            .filter((i) => i.available)
            .map((i) => ({ id: i.id, name: i.name, priceMinor: i.priceMinor }))}
          currency={menu.currency}
          decimals={menu.decimals}
          initial={initialOrder}
          accent={skin.bar}
        />
      ) : null}
    </LandingShell>
  );
}
