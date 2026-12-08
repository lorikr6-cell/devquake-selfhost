import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { venueBySlug } from '../lib/data';
import { designOf } from '../lib/design';
import { readOwnFont } from '../lib/menu-fonts-data';

// GET /api/menu-font-own/:slug/:id (an open route): a venue's own menu font, only while its menu
// is public and shows the design there. An id is never reused, so it is cached for a year.
export const GET: PluginApiHandler = async (_request, { params, ctx }) => {
  const gone = () => new Response(null, { status: 404 });
  const id = Number(params.id);
  if (!ctx.db || !Number.isInteger(id) || id < 1) return gone();
  const venue = await venueBySlug(ctx.db, params.slug ?? '');
  if (!venue?.menuPublic) return gone();
  if (!(await designOf(ctx.db, venue.id)).onPublic) return gone();
  const font = await readOwnFont(ctx.db, venue.id, id);
  if (!font) return gone();
  return new Response(new Uint8Array(font.data), {
    headers: {
      'Content-Type': font.mime,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
};
