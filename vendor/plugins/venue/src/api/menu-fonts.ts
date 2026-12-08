import { ownerApi } from '../lib/api';
import { HttpError } from '../lib/http';
import { CUSTOM_FONT_MAX_BYTES, FORMAT_OF_MIME, checkFontName, sniffFont } from '../lib/menu-fonts';
import { addOwnFont, ownFonts } from '../lib/menu-fonts-data';

// The owner's own menu fonts. GET lists them; POST /api/menu/fonts?name=…&licence=1 with the font
// file as the body (woff2, woff, ttf or otf; at most 400 KB; checked by its content) adds one, up
// to three. The owner confirms they may use the font on their menu (licence=1).
export const GET = ownerApi(async ({ db, venue }) => ({ fonts: await ownFonts(db, venue.id) }));

export const POST = ownerApi(async ({ request, db, venue }) => {
  const url = new URL(request.url);
  if (url.searchParams.get('licence') !== '1') throw new HttpError(400, 'fontLicence');
  const name = checkFontName(url.searchParams.get('name'));
  if (!name) throw new HttpError(400, 'fontName');
  if (Number(request.headers.get('content-length') ?? 0) > CUSTOM_FONT_MAX_BYTES)
    throw new HttpError(413, 'fontTooLarge');
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > CUSTOM_FONT_MAX_BYTES) throw new HttpError(413, 'fontTooLarge');
  const mime = sniffFont(bytes);
  if (!mime || !FORMAT_OF_MIME[mime]) throw new HttpError(415, 'fontType');
  const id = await addOwnFont(db, venue.id, name, mime, bytes);
  if (id === null) throw new HttpError(409, 'fontLimit');
  return { fonts: await ownFonts(db, venue.id), id };
});
