import type { PluginDatabase } from '@devquake/plugin-sdk';
import type { Notice } from './landing';

type Db = Omit<PluginDatabase, 'transaction'>;

const NONE: Notice = { text: '', on: false };

/** The venue page's notice; none before migration 0045 (a missing column never takes the page down). */
export async function noticeOf(db: Db, venueId: number): Promise<Notice> {
  try {
    const [r] = await db.query<{ notice: string; notice_on: number }>(
      'SELECT notice, notice_on FROM venue_landing WHERE venue_id = ?',
      [venueId],
    );
    return r ? { text: r.notice ?? '', on: Number(r.notice_on) === 1 } : NONE;
  } catch {
    return NONE;
  }
}

export async function setNotice(db: Db, venueId: number, n: Notice) {
  await db.execute(
    `INSERT INTO venue_landing (venue_id, notice, notice_on, updated_at) VALUES (?, ?, ?, UTC_TIMESTAMP())
     ON DUPLICATE KEY UPDATE notice = VALUES(notice), notice_on = VALUES(notice_on), updated_at = UTC_TIMESTAMP()`,
    [venueId, n.text, n.on ? 1 : 0],
  );
}
