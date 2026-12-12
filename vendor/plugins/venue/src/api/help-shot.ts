import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { HELP_SHOT_LOADERS } from '../lib/help-shots.generated';

// GET /api/help-shot/:name (an open route): one picture of the user manual (a WebP made from the
// app with sample data, no personal data). The address never changes for a picture, so it is cached.
export const GET: PluginApiHandler = async (_request, { params }) => {
  const name = params.name ?? '';
  const load = Object.prototype.hasOwnProperty.call(HELP_SHOT_LOADERS, name)
    ? HELP_SHOT_LOADERS[name]
    : null;
  if (!load) return new Response(null, { status: 404 });
  const blob = (await load()).default;
  return new Response(new Uint8Array(Buffer.from(blob, 'base64')), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
};
