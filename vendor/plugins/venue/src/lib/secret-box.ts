import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

// Encrypts a venue's payment keys at rest (ADR 0119): AES-256-GCM under VENUE_SECRET_KEY (32 random bytes,
// base64), stored as `v1.<iv>.<tag>.<ciphertext>` (base64url). Pure and tested; without the variable the card
// payments are off. Changing the variable makes saved keys unreadable (`openSecret` returns null).

const b64u = (b: Buffer) => b.toString('base64url');

/** The key from the environment: 32 bytes of base64, else null (the feature is off). */
export function secretKeyFrom(
  env: Record<string, string | undefined> = process.env,
): Buffer | null {
  const raw = env.VENUE_SECRET_KEY?.trim();
  if (!raw) return null;
  const key = Buffer.from(raw, 'base64');
  return key.length === 32 ? key : null;
}

export function sealSecret(plain: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return `v1.${b64u(iv)}.${b64u(cipher.getAuthTag())}.${b64u(data)}`;
}

/** The secret, or null when it was sealed under another key or is damaged. */
export function openSecret(sealed: string, key: Buffer): string | null {
  const [v, iv, tag, data] = sealed.split('.');
  if (v !== 'v1' || !iv || !tag || !data) return null;
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([
      decipher.update(Buffer.from(data, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    return null;
  }
}

/** What the page may show of a saved secret: its kind and the last four characters. */
export function hintOf(secret: string): string {
  const prefix = /^(?:rk|sk|whsec)_(?:(?:test|live)_)?/.exec(secret)?.[0] ?? '';
  return `${prefix}…${secret.slice(-4)}`;
}
