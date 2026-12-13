import type { PluginContext } from '@devquake/plugin-sdk';
import { formatDateTime } from '@devquake/ui';
import { localeOf, translator } from '../i18n';

/** On the venue's pages while new takeaway orders are paused: where the order bar would be. */
export function TakeawayPaused({ ctx, until }: { ctx: PluginContext; until: string }) {
  const locale = localeOf(ctx);
  const zone = ctx.timeZone || 'UTC';
  // The date is only needed when it ends on another day.
  const today = formatDateTime(new Date(), zone, 'date', locale);
  const sameDay = formatDateTime(until, zone, 'date', locale) === today;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 print:hidden">
      <p
        role="status"
        className="mx-auto max-w-xl rounded-t-2xl border bg-white p-4 text-center text-sm font-medium text-black shadow-2xl"
      >
        {translator(locale, 'takeaway')('pausedGuest', {
          time: formatDateTime(until, zone, sameDay ? 'time' : 'datetime', locale),
        })}
      </p>
    </div>
  );
}
