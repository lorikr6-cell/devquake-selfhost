import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { venueBySlug } from '../lib/data';
import { landingOf } from '../lib/landing-data';
import { coverOf } from '../lib/landing-cover';

// GET /api/landing-cover/:slug?v=…: the banner picture of a venue's page (an open route), only while the page is
// online. The address changes with the picture (?v), so browsers keep it for a year.
export const GET: PluginApiHandler = async (_request, { params, ctx }) => {
  const gone = () => new Response(null, { status: 404 });
  if (!ctx.db) return gone();
  const venue = await venueBySlug(ctx.db, params.slug ?? '').catch(() => null);
  if (!venue || !(await landingOf(ctx.db, venue.id)).enabled) return gone();
  const cover = await coverOf(ctx.db, venue.id);
  const m = cover ? /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(cover) : null;
  if (!m) return gone();
  return new Response(new Uint8Array(Buffer.from(m[2]!, 'base64')), {
    headers: {
      'Content-Type': m[1]!,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
};
