import type { PluginDatabase } from '@devquake/plugin-sdk';

type Db = Omit<PluginDatabase, 'transaction'>;

/** The venue's logo (a small picture's data address), read only where it is shown: not part of the venue row. */
export async function logoOf(db: Db, venueId: number): Promise<string | null> {
  const [r] = await db.query<{ receipt_logo: string | null }>(
    'SELECT receipt_logo FROM venues WHERE id = ?',
    [venueId],
  );
  return r?.receipt_logo ?? null;
}

export async function setLogo(db: Db, venueId: number, logo: string | null) {
  await db.execute('UPDATE venues SET receipt_logo = ? WHERE id = ?', [logo, venueId]);
}
