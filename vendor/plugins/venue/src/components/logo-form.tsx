'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import { LOGO_MAX_CHARS } from '../lib/receipt';
import { call, errorText, primaryButton } from './client';
import { Status } from './status';

/** The picture shrunk in the browser (no heavy work on the server): white background, at most `max` px wide. */
async function shrink(file: File): Promise<string | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  for (const max of [320, 240, 160]) {
    const scale = Math.min(1, max / bitmap.width, max / 2 / bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const c = canvas.getContext('2d');
    if (!c) return null;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const type of ['image/png', 'image/jpeg']) {
      const url = canvas.toDataURL(type, 0.85);
      if (url.startsWith(`data:${type}`) && url.length <= LOGO_MAX_CHARS) return url;
    }
  }
  return null;
}

/** The venue's logo for the top of the printed payment note: choose a picture, it is shrunk here and saved; or remove it. */
export function LogoForm({ initial }: { initial: string | null }) {
  const t = useT('receipt');
  const [logo, setLogo] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  async function save(next: string | null) {
    setBusy(true);
    setMessage(null);
    try {
      await call('/api/venue/logo', 'PUT', { logo: next }, t('failed'));
      setLogo(next);
      setMessage({ text: next ? t('logoSaved') : t('logoRemoved'), ok: true });
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <h3 className="font-semibold">{t('logoTitle')}</h3>
      <p className="text-sm opacity-70">{t('logoHint')}</p>
      {logo ? (
        // The owner's own picture, already a small data address: nothing to download.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className="max-h-24 rounded border border-ink/10 bg-white p-1" />
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <label className={`${primaryButton} cursor-pointer`}>
          {t('logoChoose')}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              const url = await shrink(file);
              if (!url) setMessage({ text: t('logoBad'), ok: false });
              else await save(url);
            }}
          />
        </label>
        {logo ? (
          <button
            type="button"
            className="text-sm underline"
            disabled={busy}
            onClick={() => void save(null)}
          >
            {t('logoRemove')}
          </button>
        ) : null}
        <Status message={message} />
      </div>
    </div>
  );
}
