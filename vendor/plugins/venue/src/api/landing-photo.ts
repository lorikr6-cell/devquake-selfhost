import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { venueBySlug } from '../lib/data';
import { landingOf } from '../lib/landing-data';
import { photoData } from '../lib/landing-photos';

// GET /api/landing-photo/:slug/:id: one gallery photo of an online venue page (an open route). A photo never changes
// (only its caption does), so browsers keep it for a year.
export const GET: PluginApiHandler = async (_request, { params, ctx }) => {
  const gone = () => new Response(null, { status: 404 });
  if (!ctx.db) return gone();
  const venue = await venueBySlug(ctx.db, params.slug ?? '').catch(() => null);
  if (!venue) return gone();
  // While the page is offline only its owner sees the photos (the editor's previews).
  const online = (await landingOf(ctx.db, venue.id)).enabled;
  if (!online && ctx.user?.id !== venue.ownerUserId) return gone();
  const photo = await photoData(ctx.db, venue.id, Number(params.id));
  const m = photo ? /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(photo) : null;
  if (!m) return gone();
  return new Response(new Uint8Array(Buffer.from(m[2]!, 'base64')), {
    headers: {
      'Content-Type': m[1]!,
      'Cache-Control': online ? 'public, max-age=31536000, immutable' : 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
};
