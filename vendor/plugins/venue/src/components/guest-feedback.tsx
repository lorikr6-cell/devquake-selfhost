'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';

/**
 * "How was your visit?" for a guest at a table (the menu page its QR code opens): a rating from 1 to 5 stars and an
 * optional comment for the owner. Nothing about the guest is kept. A hidden `website` field catches simple bots.
 */
export function GuestFeedback({ code }: { code: string }) {
  const t = useT('feedback');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [trap, setTrap] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    if (rating < 1) {
      setError(t('pick'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/guest-feedback/${code}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment, website: trap }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || t('failed'));
      setDone(true);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t('failed'));
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <section className="mx-auto mb-6 max-w-md rounded-2xl border border-ink/10 p-4 text-center dark:border-paper/10">
        <p role="status" className="font-medium">
          {t('thanks')}
        </p>
      </section>
    );
  return (
    <section className="mx-auto mb-6 max-w-md space-y-3 rounded-2xl border border-ink/10 p-4 dark:border-paper/10">
      <h2 className="font-display text-xl font-bold">{t('title')}</h2>
      <div role="radiogroup" aria-label={t('rate')} className="flex justify-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={t('star', { n })}
            title={t('star', { n })}
            onClick={() => setRating(n)}
            className={`min-h-11 min-w-11 text-3xl ${n <= rating ? '' : 'opacity-30 grayscale'}`}
          >
            ⭐
          </button>
        ))}
      </div>
      <label className="block space-y-1 text-sm">
        <span>{t('comment')}</span>
        <textarea
          value={comment}
          maxLength={1000}
          rows={3}
          placeholder={t('placeholder')}
          onChange={(e) => setComment(e.target.value)}
          className="w-full rounded-md border border-ink/20 bg-white px-3 py-2 dark:border-paper/20 dark:bg-zinc-900"
        />
      </label>
      <input
        type="text"
        name="website"
        value={trap}
        onChange={(e) => setTrap(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />
      {error ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        disabled={busy}
        onClick={() => void send()}
        className="min-h-11 w-full rounded-md bg-quake px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {busy ? t('sending') : t('send')}
      </button>
      <p className="text-xs text-ink/60 dark:text-paper/60">{t('privacy')}</p>
    </section>
  );
}
