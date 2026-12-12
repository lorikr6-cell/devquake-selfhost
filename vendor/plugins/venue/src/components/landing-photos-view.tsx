'use client';

import { useEffect, useState } from 'react';
import { useT } from '@devquake/ui';
import type { Photo } from '../lib/landing-photos';

/** The photos on the venue page: a grid; a click opens one large (Escape closes, arrows move on). */
export function LandingPhotosView({
  slug,
  photos,
  muted,
  card,
}: {
  slug: string;
  photos: Photo[];
  muted: { color: string };
  card: { background: string; borderColor: string };
}) {
  const t = useT('landing');
  const [open, setOpen] = useState<number | null>(null);
  const go = (d: number) =>
    setOpen((i) => (i === null ? null : (i + d + photos.length) % photos.length));
  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, photos.length]);
  const src = (p: Photo) => `/api/landing-photo/${slug}/${p.id}`;
  const current = open === null ? null : photos[open];
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="block w-full overflow-hidden rounded-xl border text-left"
              style={card}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src(p)}
                alt={p.caption}
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
              {p.caption ? (
                <span className="block px-2 py-1 text-xs" style={muted}>
                  {p.caption}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
      {current ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.caption || t('galleryTitle')}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/90 p-4 text-white"
          onClick={() => setOpen(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src(current)}
            alt={current.caption}
            className="max-h-[75vh] max-w-full rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          {current.caption ? <p className="text-sm">{current.caption}</p> : null}
          <div className="flex gap-3" onClick={(e) => e.stopPropagation()}>
            {photos.length > 1 ? (
              <button
                type="button"
                aria-label={t('galleryPrev')}
                onClick={() => go(-1)}
                className="rounded-full border border-white/50 px-4 py-2"
              >
                ←
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="rounded-full border border-white/50 px-4 py-2"
            >
              {t('closePanel')}
            </button>
            {photos.length > 1 ? (
              <button
                type="button"
                aria-label={t('galleryNext')}
                onClick={() => go(1)}
                className="rounded-full border border-white/50 px-4 py-2"
              >
                →
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
