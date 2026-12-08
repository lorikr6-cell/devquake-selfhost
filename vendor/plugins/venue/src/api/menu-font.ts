import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { FONT_LOADERS } from '../lib/font-loaders';
import { parseFileName } from '../lib/menu-fonts';

// GET /api/menu-font/:file (an open route): a bundled menu font's file (open licence, served from
// our own origin so no third party sees the menu's visitors), e.g. lora-700-latin.woff2. The
// address never changes for a file, so it is cached for a year.
export const GET: PluginApiHandler = async (_request, { params }) => {
  const f = parseFileName(params.file ?? '');
  const load = f ? FONT_LOADERS[f.slug] : null;
  if (!f || !load) return new Response(null, { status: 404 });
  const blob = (await load()).default[`${f.weight}-${f.subset}`];
  if (!blob) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(blob, 'base64')), {
    headers: {
      'Content-Type': 'font/woff2',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
};
