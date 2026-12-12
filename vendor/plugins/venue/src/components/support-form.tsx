'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import { SUPPORT_MAX_BP, type SupportSettings } from '../lib/support';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

export interface SupportLine {
  /** The amount already formatted in the venue's currency. */
  amount: string;
  /** The link to pay it on PayPal, or null (no link set, or nothing to pay). */
  payUrl: string | null;
}

/** The owner's voluntary support share for DevQuake (ADR 0119): off by default, nothing is taken automatically. */
export function SupportForm({
  initial,
  current,
  last,
}: {
  initial: SupportSettings;
  current: SupportLine;
  last: SupportLine;
}) {
  const t = useT('support');
  const [on, setOn] = useState(initial.bp > 0);
  const [percent, setPercent] = useState(initial.bp ? String(initial.bp / 100) : '1');
  const [period, setPeriod] = useState(initial.period);
  const [agree, setAgree] = useState(initial.bp > 0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const day = initial.period === 'day';
  const lines = [
    { key: day ? 'currentDay' : 'currentMonth', line: current },
    { key: day ? 'lastDay' : 'lastMonth', line: last },
  ] as const;
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const pct = on ? Number(percent.replace(',', '.')) : 0;
        const bp = Math.round(pct * 100);
        if (
          !Number.isFinite(pct) ||
          pct < 0 ||
          bp > SUPPORT_MAX_BP ||
          Math.abs(pct * 100 - bp) > 1e-6 ||
          (bp > 0 && !agree)
        ) {
          setMessage({ text: t('failed'), ok: false });
          return;
        }
        setBusy(true);
        setMessage(null);
        try {
          await call(
            '/api/venue/support',
            'PUT',
            { bp, period, agree: bp > 0 && agree },
            t('failed'),
          );
          setMessage({ text: t('saved'), ok: true });
        } catch (err) {
          setMessage({ text: errorText(err, t('failed')), ok: false });
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="font-semibold">{t('title')}</h2>
      <p className="text-sm opacity-70">{t('hint')}</p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
        {t('on')}
      </label>
      {on ? (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              {t('percent')}
              <input
                className={`${fieldClass} sm:w-32`}
                inputMode="decimal"
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
              />
              <span className="mt-1 block text-xs opacity-70">{t('percentHint')}</span>
            </label>
            <label className="block text-sm">
              {t('period')}
              <select
                className={fieldClass}
                value={period}
                onChange={(e) => setPeriod(e.target.value === 'day' ? 'day' : 'month')}
              >
                <option value="day">{t('day')}</option>
                <option value="month">{t('month')}</option>
              </select>
            </label>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
            />
            {t('agree')}
          </label>
        </div>
      ) : null}
      <div className="flex items-center gap-3">
        <button type="submit" className={primaryButton} disabled={busy}>
          {t('save')}
        </button>
        <Status message={message} />
      </div>
      {initial.bp > 0 ? (
        <div className="space-y-2 text-sm">
          <p className="text-xs opacity-70">{t('basis')}</p>
          {lines.map(({ key, line }) => (
            <p key={key} className="flex flex-wrap items-center gap-3">
              <span>{t(key, { amount: line.amount })}</span>
              {line.payUrl ? (
                <a
                  className="underline"
                  href={line.payUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('pay')}
                </a>
              ) : null}
            </p>
          ))}
          <p className="text-xs opacity-70">{t('payNote')}</p>
        </div>
      ) : null}
    </form>
  );
}
