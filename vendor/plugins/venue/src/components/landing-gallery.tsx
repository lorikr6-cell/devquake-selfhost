'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import { CAPTION_MAX, PHOTOS_MAX, PHOTO_MAX_CHARS, type Photo } from '../lib/landing-photos';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

/** The picture shrunk in the browser (no heavy work on the server): at most 1000 px wide, under PHOTO_MAX_CHARS. */
async function shrink(file: File): Promise<string | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;
  for (const width of [1000, 800, 600, 400]) {
    const scale = Math.min(1, width / Math.max(bitmap.width, 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const c = canvas.getContext('2d');
    if (!c) return null;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.8, 0.65, 0.5]) {
      for (const type of ['image/webp', 'image/jpeg']) {
        const url = canvas.toDataURL(type, quality);
        if (url.startsWith(`data:${type}`) && url.length <= PHOTO_MAX_CHARS) return url;
      }
    }
  }
  return null;
}

/** The venue page's gallery in the editor: add photos (shrunk here, saved at once), name them, remove them. */
export function LandingGallery({ slug, initial }: { slug: string; initial: Photo[] }) {
  const t = useT('landing');
  const [photos, setPhotos] = useState(initial);
  const [captions, setCaptions] = useState<Record<number, string>>(
    Object.fromEntries(initial.map((p) => [p.id, p.caption])),
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  async function run(fn: () => Promise<{ photos: Photo[] }>, ok: string) {
    setBusy(true);
    setMessage(null);
    try {
      const data = await fn();
      setPhotos(data.photos);
      setCaptions((c) => ({
        ...Object.fromEntries(data.photos.map((p) => [p.id, p.caption])),
        ...c,
      }));
      setMessage({ text: ok, ok: true });
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
    } finally {
      setBusy(false);
    }
  }

  const move = (id: number, dir: 'earlier' | 'later') =>
    run(
      () =>
        call<{ photos: Photo[] }>(
          `/api/venue/landing-photos/${id}`,
          'PUT',
          { move: dir },
          t('failed'),
        ),
      t('galleryMoved'),
    );

  return (
    <div className="space-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
      <h2 className="font-semibold">{t('galleryTitle')}</h2>
      <p className="text-sm text-ink/70 dark:text-paper/70">
        {t('galleryHint', { max: PHOTOS_MAX })}
      </p>
      {photos.length > 0 ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {photos.map((p, i) => (
            <li
              key={p.id}
              className="space-y-1 rounded-lg border border-ink/10 p-2 dark:border-paper/10"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/landing-photo/${slug}/${p.id}`}
                alt={captions[p.id] ?? ''}
                className="h-32 w-full rounded-md object-cover"
              />
              <input
                value={captions[p.id] ?? ''}
                maxLength={CAPTION_MAX}
                disabled={busy}
                aria-label={t('galleryCaption')}
                placeholder={t('galleryCaption')}
                onChange={(e) => setCaptions({ ...captions, [p.id]: e.target.value })}
                onBlur={() => {
                  if ((captions[p.id] ?? '') !== p.caption)
                    void run(
                      () =>
                        call<{ photos: Photo[] }>(
                          `/api/venue/landing-photos/${p.id}`,
                          'PUT',
                          { caption: captions[p.id] ?? '' },
                          t('failed'),
                        ),
                      t('galleryCaptionSaved'),
                    );
                }}
                className={fieldClass}
              />
              <div className="flex flex-wrap gap-3 text-sm">
                <button
                  type="button"
                  className="underline disabled:opacity-40 disabled:no-underline"
                  disabled={busy || i === 0}
                  onClick={() => void move(p.id, 'earlier')}
                >
                  ← {t('galleryEarlier')}
                </button>
                <button
                  type="button"
                  className="underline disabled:opacity-40 disabled:no-underline"
                  disabled={busy || i === photos.length - 1}
                  onClick={() => void move(p.id, 'later')}
                >
                  {t('galleryLater')} →
                </button>
                <button
                  type="button"
                  className="text-sm underline"
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () =>
                        call<{ photos: Photo[] }>(
                          `/api/venue/landing-photos/${p.id}`,
                          'DELETE',
                          undefined,
                          t('failed'),
                        ),
                      t('galleryRemoved'),
                    )
                  }
                >
                  {t('galleryRemove')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {photos.length < PHOTOS_MAX ? (
          <label className={`${primaryButton} cursor-pointer`}>
            {t('galleryAdd')}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                const photo = await shrink(file);
                if (!photo) {
                  setMessage({ text: t('galleryBad'), ok: false });
                  return;
                }
                await run(
                  () =>
                    call<{ photos: Photo[] }>(
                      '/api/venue/landing-photos',
                      'POST',
                      { photo, caption: '' },
                      t('failed'),
                    ),
                  t('galleryAdded'),
                );
              }}
            />
          </label>
        ) : (
          <span className="text-sm">{t('galleryFull', { max: PHOTOS_MAX })}</span>
        )}
        <Status message={message} />
      </div>
    </div>
  );
}
