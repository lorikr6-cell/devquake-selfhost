import type { PluginDatabase } from '@devquake/plugin-sdk';
import { DEFAULT_LANDING, THEMES, ACCENTS, linksFromJson, type Landing } from './landing';

type Db = Omit<PluginDatabase, 'transaction'>;

interface Row {
  enabled: number;
  theme: string;
  accent: string;
  tagline: string;
  about: string;
  show_menu: number;
  show_hours: number;
  show_rating: number;
  address: string;
  phone: string;
  email: string;
  links: string | null;
}

/** The venue's landing page choices; the defaults (off) before migration 0043 or while nothing is saved. */
export async function landingOf(db: Db, venueId: number): Promise<Landing> {
  try {
    const [r] = await db.query<Row>(
      `SELECT enabled, theme, accent, tagline, about, show_menu, show_hours, show_rating, address, phone, email, links
         FROM venue_landing WHERE venue_id = ?`,
      [venueId],
    );
    if (!r) return DEFAULT_LANDING;
    return {
      enabled: Number(r.enabled) === 1,
      theme: THEMES.find((t) => t === r.theme) ?? 'light',
      accent: ACCENTS.find((a) => a === r.accent) ?? 'amber',
      tagline: r.tagline ?? '',
      about: r.about ?? '',
      showMenu: Number(r.show_menu) === 1,
      showHours: Number(r.show_hours) === 1,
      showRating: Number(r.show_rating) === 1,
      address: r.address ?? '',
      phone: r.phone ?? '',
      email: r.email ?? '',
      links: linksFromJson(r.links),
    };
  } catch {
    return DEFAULT_LANDING;
  }
}

/** Saves the owner's choices (not the on/off switch, which saves itself). */
export async function saveLanding(db: Db, venueId: number, v: Omit<Landing, 'enabled'>) {
  await db.execute(
    `INSERT INTO venue_landing (venue_id, theme, accent, tagline, about, show_menu, show_hours, show_rating,
                                address, phone, email, links, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())
     ON DUPLICATE KEY UPDATE theme = VALUES(theme), accent = VALUES(accent), tagline = VALUES(tagline),
       about = VALUES(about), show_menu = VALUES(show_menu), show_hours = VALUES(show_hours),
       show_rating = VALUES(show_rating), address = VALUES(address), phone = VALUES(phone),
       email = VALUES(email), links = VALUES(links), updated_at = UTC_TIMESTAMP()`,
    [
      venueId,
      v.theme,
      v.accent,
      v.tagline,
      v.about,
      v.showMenu ? 1 : 0,
      v.showHours ? 1 : 0,
      v.showRating ? 1 : 0,
      v.address,
      v.phone,
      v.email,
      JSON.stringify(v.links),
    ],
  );
}

/** Puts the page online or takes it down. */
export async function setLandingEnabled(db: Db, venueId: number, on: boolean) {
  await db.execute(
    `INSERT INTO venue_landing (venue_id, enabled, updated_at) VALUES (?, ?, UTC_TIMESTAMP())
     ON DUPLICATE KEY UPDATE enabled = VALUES(enabled), updated_at = UTC_TIMESTAMP()`,
    [venueId, on ? 1 : 0],
  );
}
