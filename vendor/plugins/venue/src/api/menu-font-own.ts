import { ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { readOwnFont, removeOwnFont } from '../lib/menu-fonts-data';

// GET /api/menu/fonts/:id: the owner's font file (for the designer and the print view);
// DELETE removes it (a design that used it goes back to the default font).
export const GET = ownerApi(async ({ params, db, venue }) => {
  const font = await readOwnFont(db, venue.id, Number(params.id));
  if (!font) throw new HttpError(404, 'notFound');
  return new Response(new Uint8Array(font.data), {
    headers: {
      'Content-Type': font.mime,
      'Cache-Control': 'private, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
});

export const DELETE = ownerApi(async ({ params, db, venue }) => {
  if (!(await removeOwnFont(db, venue.id, Number(params.id)))) throw new HttpError(404, 'notFound');
});
