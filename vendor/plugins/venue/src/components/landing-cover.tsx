'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import { COVER_MAX_CHARS } from '../lib/landing';
import { call, errorText, primaryButton } from './client';
import { Status } from './status';

/** The picture shrunk in the browser (no heavy work on the server): a wide banner, at most 1200 px wide. */
async function shrink(file: File): Promise<string | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  for (const width of [1200, 960, 720, 480]) {
    const scale = Math.min(1, width / bitmap.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const c = canvas.getContext('2d');
    if (!c) return null;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.65, 0.5]) {
      for (const type of ['image/webp', 'image/jpeg']) {
        const url = canvas.toDataURL(type, quality);
        if (url.startsWith(`data:${type}`) && url.length <= COVER_MAX_CHARS) return url;
      }
    }
  }
  return null;
}

/** The cover picture of the venue page: choose a picture (shrunk here and saved at once) or remove it. */
export function LandingCover({ initial }: { initial: string | null }) {
  const t = useT('landing');
  const [cover, setCover] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  async function save(next: string | null) {
    setBusy(true);
    setMessage(null);
    try {
      await call('/api/venue/landing-cover', 'PUT', { cover: next }, t('failed'));
      setCover(next);
      setMessage({ text: next ? t('coverSaved') : t('coverRemoved'), ok: true });
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
      <h2 className="font-semibold">{t('coverTitle')}</h2>
      <p className="text-sm text-ink/70 dark:text-paper/70">{t('coverHint')}</p>
      {cover ? (
        // The owner's own picture, already a data address: nothing to download.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover} alt="" className="h-32 w-full max-w-xl rounded-lg object-cover" />
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <label className={`${primaryButton} cursor-pointer`}>
          {t('coverChoose')}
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
              if (!url) setMessage({ text: t('coverBad'), ok: false });
              else await save(url);
            }}
          />
        </label>
        {cover ? (
          <button
            type="button"
            className="text-sm underline"
            disabled={busy}
            onClick={() => void save(null)}
          >
            {t('coverRemove')}
          </button>
        ) : null}
        <Status message={message} />
      </div>
    </div>
  );
}
