import type { PluginDatabase } from '@devquake/plugin-sdk';
import { mayEnable, modeOf, type CardInput, type StripeMode } from './card-payments';
import { hintOf, openSecret, sealSecret } from './secret-box';

type Db = Omit<PluginDatabase, 'transaction'>;

// The venue's Stripe keys in the venue's database (migration 0035, ADR 0119). Both are stored encrypted;
// pages only ever get the hints.

export interface CardAccount {
  hasApiKey: boolean;
  apiKeyHint: string | null;
  hasWebhookSecret: boolean;
  webhookHint: string | null;
  mode: StripeMode;
  enabled: boolean;
}

export const NO_ACCOUNT: CardAccount = {
  hasApiKey: false,
  apiKeyHint: null,
  hasWebhookSecret: false,
  webhookHint: null,
  mode: 'test',
  enabled: false,
};

interface Row {
  api_key_enc: string | null;
  api_key_hint: string | null;
  webhook_enc: string | null;
  webhook_hint: string | null;
  mode: string;
  enabled: number;
}

/** What the owner may see; the empty account while migration 0035 is not applied. */
export async function accountOf(db: Db, venueId: number): Promise<CardAccount> {
  try {
    const [r] = await db.query<Row>(
      `SELECT api_key_enc, api_key_hint, webhook_enc, webhook_hint, mode, enabled
         FROM venue_payment_accounts WHERE venue_id = ?`,
      [venueId],
    );
    if (!r) return NO_ACCOUNT;
    return {
      hasApiKey: !!r.api_key_enc,
      apiKeyHint: r.api_key_hint,
      hasWebhookSecret: !!r.webhook_enc,
      webhookHint: r.webhook_hint,
      mode: r.mode === 'live' ? 'live' : 'test',
      enabled: Number(r.enabled) === 1,
    };
  } catch {
    return NO_ACCOUNT;
  }
}

/** The saved keys in the clear, for the server's own calls to Stripe only; null when missing or unreadable. */
export async function keysOf(
  db: Db,
  venueId: number,
  key: Buffer,
): Promise<{ apiKey: string; webhookSecret: string; mode: StripeMode } | null> {
  const [r] = await db.query<Row>(
    `SELECT api_key_enc, api_key_hint, webhook_enc, webhook_hint, mode, enabled
       FROM venue_payment_accounts WHERE venue_id = ?`,
    [venueId],
  );
  if (!r?.api_key_enc || !r.webhook_enc) return null;
  const apiKey = openSecret(r.api_key_enc, key);
  const webhookSecret = openSecret(r.webhook_enc, key);
  return apiKey && webhookSecret
    ? { apiKey, webhookSecret, mode: r.mode === 'live' ? 'live' : 'test' }
    : null;
}

/**
 * Saves the form: a new key replaces the saved one, an empty one keeps it, `remove` deletes both. The switch
 * only stays on while both keys are saved. Returns false when the form cannot be applied (switching on
 * without both keys).
 */
export async function saveAccount(
  db: Db,
  venueId: number,
  input: CardInput,
  key: Buffer,
): Promise<boolean> {
  if (input.remove) {
    await db.execute('DELETE FROM venue_payment_accounts WHERE venue_id = ?', [venueId]);
    return true;
  }
  const now = await accountOf(db, venueId);
  const has = {
    apiKey: now.hasApiKey || !!input.apiKey,
    webhookSecret: now.hasWebhookSecret || !!input.webhookSecret,
  };
  if (input.enabled && !mayEnable(has)) return false;
  await db.execute('INSERT IGNORE INTO venue_payment_accounts (venue_id) VALUES (?)', [venueId]);
  if (input.apiKey) {
    await db.execute(
      'UPDATE venue_payment_accounts SET api_key_enc = ?, api_key_hint = ?, mode = ? WHERE venue_id = ?',
      [
        sealSecret(input.apiKey, key),
        hintOf(input.apiKey),
        modeOf(input.apiKey) ?? 'test',
        venueId,
      ],
    );
  }
  if (input.webhookSecret) {
    await db.execute(
      'UPDATE venue_payment_accounts SET webhook_enc = ?, webhook_hint = ? WHERE venue_id = ?',
      [sealSecret(input.webhookSecret, key), hintOf(input.webhookSecret), venueId],
    );
  }
  await db.execute('UPDATE venue_payment_accounts SET enabled = ? WHERE venue_id = ?', [
    input.enabled && mayEnable(has) ? 1 : 0,
    venueId,
  ]);
  return true;
}
