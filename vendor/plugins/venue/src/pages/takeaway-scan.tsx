import { redirect } from 'next/navigation';
import type { PluginPageProps } from '@devquake/plugin-sdk';
import { localizePath } from '@devquake/ui';
import { localeOf } from '../i18n';

/**
 * Where a guest's QR code leads (0.124.0). On a phone with the waiters' app, Android opens the app instead of this
 * page; everywhere else it goes on to the Takeaway screen with the order.
 */
export default async function TakeawayScan({ ctx, params }: PluginPageProps) {
  const code = params.code ?? '';
  const scan = /^[a-zA-Z2-9]{12}$/.test(code) ? `?scan=${code}` : '';
  return redirect(localizePath(`/takeaway${scan}`, localeOf(ctx)));
}
