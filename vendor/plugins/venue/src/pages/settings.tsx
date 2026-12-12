import type { PluginPageProps } from '@devquake/plugin-sdk';
import { BookingSettingsForm } from '../components/booking-settings';
import { BookingMailForm } from '../components/booking-mail-form';
import { OpeningHoursForm } from '../components/opening-hours-form';
import { CoursesSwitch } from '../components/courses-switch';
import { HappyHoursForm } from '../components/happy-hours-form';
import { LegalForm } from '../components/legal-form';
import { LogoForm } from '../components/logo-form';
import { LoyaltyForm } from '../components/loyalty-form';
import { CardPaymentsForm } from '../components/card-payments-form';
import { accountOf } from '../lib/card-payments-data';
import { secretKeyFrom } from '../lib/secret-box';
import { flaggedBills } from '../lib/stripe-data';
import { SupportForm } from '../components/support-form';
import { payLink } from '../lib/support';
import { supportAmounts, supportOf } from '../lib/support-data';
import { todayIn } from '../lib/dates';
import { NO_LOYALTY } from '../lib/loyalty';
import { loyaltyOf } from '../lib/loyalty-data';
import { logoOf } from '../lib/logo-data';
import { formatMinor } from '../lib/model';
import { Connections } from '../components/connections';
import { GuestOrdersSwitch } from '../components/guest-orders-switch';
import { TipSettingsForm } from '../components/tip-settings';
import { VenueForm } from '../components/venue-form';
import { localeOf, translator } from '../i18n';
import { syncDarts, venueLink } from '../lib/links';
import { mailTextsOf } from '../lib/booking-mail-data';
import { weekHoursOf } from '../lib/hours-data';
import { menuOf } from '../lib/data';
import { rulesOf, zoneOf } from '../lib/happy-data';
import { SettingsNav } from '../components/settings-nav';
import { ownVenue } from '../lib/page';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('nav.settings') };
}

/** The venue's name, country, currency, VAT rates, whether its menu is public, and tips. */
export default async function Settings({ ctx }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  const own = await ownVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const { venue } = own;
  // The darts copy for the public menu, refreshed while the owner uses Venue (ADR 0035).
  await syncDarts(own.db, venue.id, ctx.links).catch(() => undefined);
  const week = await weekHoursOf(own.db, venue.id);
  const mailTexts = await mailTextsOf(own.db, venue.id);
  const [happyRules, happyZone, menu] = await Promise.all([
    rulesOf(own.db, venue.id).catch(() => []),
    zoneOf(own.db, venue.id).catch(() => null),
    menuOf(own.db, venue.id),
  ]);
  // Card payments (ADR 0119): the form only exists once the server has VENUE_SECRET_KEY, so keys are never taken unencrypted.
  const cardAccount = secretKeyFrom() ? await accountOf(own.db, venue.id) : null;
  const cardFlagged = cardAccount ? await flaggedBills(own.db, venue.id) : [];
  // The voluntary support share (ADR 0119): the choice, what it comes to and the PayPal link.
  const support = await supportOf(own.db, venue.id);
  const amounts = await supportAmounts(
    own.db,
    venue.id,
    support,
    todayIn(ctx.timeZone || 'UTC'),
  ).catch(() => null);
  const supportUrl = (await ctx.settings?.value('supportUrl').catch(() => null)) ?? null;
  const supportLine = (a: { amountMinor: number } | undefined) => ({
    amount: `${formatMinor(a?.amountMinor ?? 0, venue.decimals)} ${venue.currency}`,
    payUrl:
      a && a.amountMinor > 0
        ? payLink(supportUrl, a.amountMinor, venue.decimals, venue.currency)
        : null,
  });
  // The default texts, with the placeholders left in, shown as the hint of an empty field.
  const tb = translator(localeOf(ctx), 'booking');
  const keep = { name: '{name}', day: '{day}', time: '{time}', party: '{party}', venue: '{venue}' };
  return (
    <div className="space-y-6">
      <SettingsNav t={t} current="/settings" />
      <h1 className="font-display text-3xl font-bold">{t('nav.settings')}</h1>
      <VenueForm
        venue={{
          name: venue.name,
          country: venue.country,
          currency: venue.currency,
          vatRates: venue.vatRates,
          decimals: venue.decimals,
          menuPublic: venue.menuPublic,
        }}
      />
      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <LegalForm initial={venue.legal} country={venue.country} />
        <LogoForm initial={await logoOf(own.db, venue.id)} />
      </section>
      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <LoyaltyForm
          initial={await loyaltyOf(own.db, venue.id).catch(() => NO_LOYALTY)}
          currency={venue.currency}
          decimals={venue.decimals}
        />
      </section>
      {cardAccount ? (
        <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
          <CardPaymentsForm
            initial={cardAccount}
            webhookUrl={`${ctx.baseUrl}/api/stripe-webhook/${venue.slug}`}
            flagged={cardFlagged.map((b) => ({ ...b, at: b.at.toISOString() }))}
            timeZone={ctx.timeZone || 'UTC'}
            currency={venue.currency}
            decimals={venue.decimals}
          />
        </section>
      ) : null}
      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <SupportForm
          initial={support}
          current={supportLine(amounts?.current)}
          last={supportLine(amounts?.last)}
        />
      </section>
      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <h2 className="font-semibold">{t('order.settingTitle')}</h2>
        <GuestOrdersSwitch on={venue.guestOrders} />
        <CoursesSwitch on={venue.coursesOn} />
        <BookingSettingsForm initial={venue.booking} url={`${ctx.baseUrl}/book/${venue.slug}`} />
        <OpeningHoursForm initial={week} />
        {ctx.guestMail ? (
          <BookingMailForm
            initial={mailTexts}
            defaults={{
              accept: tb('mailAcceptedBody', keep),
              decline: tb('mailDeclinedBody', keep),
            }}
          />
        ) : null}
      </section>
      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <HappyHoursForm initial={happyRules} timeZone={happyZone} categories={menu.categories} />
      </section>
      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <h2 className="font-semibold">{t('tipsForm.title')}</h2>
        <TipSettingsForm tips={venue.tips} currency={venue.currency} decimals={venue.decimals} />
      </section>
      <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <h2 className="font-semibold">{t('links.title')}</h2>
        <Connections
          apps={ctx.links ? await ctx.links.list().catch(() => []) : []}
          dartsOn={!!(await venueLink(own.db, venue.id, 'darts'))}
        />
      </section>
    </div>
  );
}
