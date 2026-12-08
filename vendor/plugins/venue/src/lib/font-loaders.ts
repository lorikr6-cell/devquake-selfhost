// One loader per bundled font: a font's files are loaded only when someone asks for them (the
// route /api/menu-font/:file). A test checks the list against menu-fonts.generated.ts.
export const FONT_LOADERS: Record<string, () => Promise<{ default: Record<string, string> }>> = {
  lora: () => import('../fonts/lora'),
  inter: () => import('../fonts/inter'),
  caveat: () => import('../fonts/caveat'),
  'playfair-display': () => import('../fonts/playfair-display'),
  montserrat: () => import('../fonts/montserrat'),
  'dancing-script': () => import('../fonts/dancing-script'),
  'cormorant-garamond': () => import('../fonts/cormorant-garamond'),
  'roboto-slab': () => import('../fonts/roboto-slab'),
  nunito: () => import('../fonts/nunito'),
  oswald: () => import('../fonts/oswald'),
  'abril-fatface': () => import('../fonts/abril-fatface'),
  'courier-prime': () => import('../fonts/courier-prime'),
};
