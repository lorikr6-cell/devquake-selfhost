import { FloorNav } from '../components/floor-nav';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { Link } from '@devquake/ui';
import { SuppliersManager } from '../components/suppliers-manager';
import { localeOf, translator } from '../i18n';
import { SettingsNav } from '../components/settings-nav';
import { managerVenue } from '../lib/page';
import { ordersOf, suppliersOf } from '../lib/purchasing-data';
import { ingredientsOf } from '../lib/stock';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('suppliers.nav') };
}

/** Suppliers and purchase orders: who the venue buys from, what to order, and the delivery onto the stock (owner and managers). */
export default async function Suppliers({ ctx }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  const own = await managerVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const { db, venue } = own;
  const [suppliers, orders, ingredients] = await Promise.all([
    suppliersOf(db, venue.id),
    ordersOf(db, venue.id),
    ingredientsOf(db, venue.id),
  ]);
  return (
    <div className="space-y-6">
      {own.owner ? (
        <SettingsNav t={t} current="/suppliers" />
      ) : (
        <FloorNav
          db={db}
          venueId={venue.id}
          timeZone={ctx.timeZone}
          t={t}
          role={own.actor.role}
          current="/suppliers"
        />
      )}
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold">{t('suppliers.title')}</h1>
        <p className="text-ink/70 dark:text-paper/70">{t('suppliers.intro')}</p>
        <Link href="/stock" className="text-sm text-quake underline">
          {t('suppliers.openStock')}
        </Link>
      </header>
      <SuppliersManager
        initial={{ suppliers, orders }}
        ingredients={ingredients.map((i) => ({ id: i.id, name: i.name, unit: i.unit }))}
        venueName={venue.name}
        timeZone={ctx.timeZone || 'UTC'}
      />
    </div>
  );
}
