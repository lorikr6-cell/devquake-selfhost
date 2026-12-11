import type { PluginPageProps } from '@devquake/plugin-sdk';
import { PagedMenu } from '../components/paged-menu';
import { PrintButton } from '../components/print-button';
import { localeOf, translator } from '../i18n';
import { designOf, formatMm, formatPage } from '../lib/design';
import { fontFaceCss } from '../lib/menu-fonts';
import { ownFonts } from '../lib/menu-fonts-data';
import { PAGE_W } from '../lib/paginate';
import { ownVenue } from '../lib/page';
import { publicMenu } from './public-menu';

export async function generateMetadata({ ctx }: PluginPageProps) {
  return { title: translator(localeOf(ctx))('design.printTitle') };
}

/**
 * The menu to print, in the owner's design and format: one sheet per page, with the background on
 * every page, and the items that do not fit moved to an additional page. The page is drawn at a
 * fixed width and scaled to the paper's width (millimetres) when printing.
 */
export default async function MenuPrint({ ctx }: PluginPageProps) {
  const t = translator(localeOf(ctx));
  const own = await ownVenue(ctx);
  if ('blocked' in own) return own.blocked;
  const [design, menu, fonts] = await Promise.all([
    designOf(own.db, own.venue.id),
    publicMenu(own.db, own.venue),
    ownFonts(own.db, own.venue.id),
  ]);
  const bg =
    design.background !== null ? `/api/menu/design/background?v=${design.background}` : null;
  const mm = formatMm(design.format);
  const printScale = ((mm.w / 25.4) * 96) / PAGE_W;
  const fontCss = fontFaceCss(
    [design.font],
    { bundled: (f) => `/api/menu-font/${f}`, custom: (id) => `/api/menu/fonts/${id}` },
    fonts,
  );
  return (
    <div>
      <style>{`@page { size: ${formatPage(design.format)}; margin: 0; }
@media print {
  header, footer, nav, .dq-tips, .no-print { display: none !important; }
  main { max-width: none !important; padding: 0 !important; }
  .paged-root { --s: ${printScale} !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .paged-frame * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}`}</style>
      <p className="no-print mb-4 flex flex-wrap gap-3 text-sm">
        <PrintButton primary label={t('design.printNow')} />
        <a href="/menu/design" className="underline">
          {t('design.edit')}
        </a>
      </p>
      <PagedMenu
        menu={menu}
        design={design}
        backgroundUrl={bg}
        allergenName={(a) => t(`menu.allergens.${a}`)}
        soldOut={t('menu.soldOut')}
        fontCss={fontCss}
      />
    </div>
  );
}
