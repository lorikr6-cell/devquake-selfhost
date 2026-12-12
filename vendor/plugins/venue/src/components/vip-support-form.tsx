'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import { vipSubject } from '../lib/vip';
import { fieldClass, primaryButton } from './client';
import { Status } from './status';

const CATEGORIES = ['bug', 'feature', 'other'] as const;

/**
 * A VIP venue's issue or feature request. It goes to the platform's feedback system (ADR 0107: POST the app's
 * `/api/_feedback`, same origin): the report lands in DevQuake's feedback list, the owner is emailed for each new
 * one and the sender is told when it is resolved. The subject carries "[VIP] <venue>".
 */
export function VipSupportForm({ venueName }: { venueName: string }) {
  const t = useT('vip');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('bug');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const errorOf = (code: string | undefined) =>
    code === 'tooManyHour' || code === 'tooManyDay'
      ? t('tooMany')
      : code === 'duplicate'
        ? t('duplicate')
        : code === 'subjectShort' || code === 'subjectLong'
          ? t('subjectBad')
          : code === 'descriptionShort' || code === 'descriptionLong'
            ? t('descriptionBad')
            : code === 'signedOut'
              ? t('signedOut')
              : t('failed');

  async function send() {
    setBusy(true);
    setMessage(null);
    try {
      const form = new FormData();
      form.set('category', category);
      form.set('subject', vipSubject(venueName, subject));
      form.set('description', description);
      form.set('view', '/support');
      const res = await fetch('/api/_feedback', { method: 'POST', body: form });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (res.ok && data?.ok) {
        setSubject('');
        setDescription('');
        setMessage({ text: t('sent'), ok: true });
      } else setMessage({ text: errorOf(data?.error), ok: false });
    } catch {
      setMessage({ text: t('failed'), ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <label className="block text-sm">
        {t('kind')}
        <select
          className={fieldClass}
          value={category}
          onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(c)}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        {t('subject')}
        <input
          className={fieldClass}
          value={subject}
          maxLength={70}
          onChange={(e) => setSubject(e.target.value)}
          required
        />
      </label>
      <label className="block text-sm">
        {t('description')}
        <textarea
          className={`${fieldClass} min-h-32`}
          value={description}
          maxLength={4000}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={primaryButton} disabled={busy}>
          {busy ? t('sending') : t('send')}
        </button>
        <Status message={message} />
      </div>
    </form>
  );
}
