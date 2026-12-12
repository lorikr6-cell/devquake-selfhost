'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import type { LoyaltySettings } from '../lib/loyalty';
import { formatMinor, parsePrice } from '../lib/model';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

/** The owner's loyalty stamp card programme: on/off, stamps per reward, the smallest bill that earns one, the reward. */
export function LoyaltyForm({
  initial,
  currency,
  decimals,
}: {
  initial: LoyaltySettings;
  currency: string;
  decimals: number;
}) {
  const t = useT('loyalty');
  const [on, setOn] = useState(initial.on);
  const [stamps, setStamps] = useState(String(initial.stamps));
  const [min, setMin] = useState(initial.minMinor ? formatMinor(initial.minMinor, decimals) : '');
  const [reward, setReward] = useState(initial.reward);
  const [percent, setPercent] = useState(initial.rewardBp ? String(initial.rewardBp / 100) : '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const minMinor = min.trim() ? parsePrice(min, decimals) : 0;
        if (minMinor === null) {
          setMessage({ text: t('failed'), ok: false });
          return;
        }
        const pct = percent.trim() ? Number(percent.replace(',', '.')) : 0;
        const rewardBp = Math.round(pct * 100);
        if (
          !Number.isFinite(pct) ||
          pct < 0 ||
          pct > 100 ||
          Math.abs(pct * 100 - rewardBp) > 1e-6
        ) {
          setMessage({ text: t('failed'), ok: false });
          return;
        }
        setBusy(true);
        setMessage(null);
        try {
          await call(
            '/api/venue/loyalty',
            'PUT',
            { on, stamps: Number(stamps), minMinor, reward, rewardBp },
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
      <h2 className="font-semibold">{t('settingsTitle')}</h2>
      <p className="text-sm opacity-70">{t('settingsHint')}</p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
        {t('on')}
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          {t('stampsNeeded')}
          <input
            className={fieldClass}
            inputMode="numeric"
            value={stamps}
            onChange={(e) => setStamps(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          {t('minBill')} ({currency})
          <input
            className={fieldClass}
            inputMode="decimal"
            value={min}
            onChange={(e) => setMin(e.target.value)}
          />
        </label>
        <label className="block text-sm sm:col-span-2">
          {t('reward')}
          <input
            className={fieldClass}
            maxLength={80}
            placeholder={t('rewardHint')}
            value={reward}
            onChange={(e) => setReward(e.target.value)}
          />
        </label>
        <label className="block text-sm sm:col-span-2">
          {t('rewardPercent')}
          <input
            className={`${fieldClass} sm:w-32`}
            inputMode="decimal"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
          />
          <span className="mt-1 block text-xs opacity-70">{t('rewardPercentHint')}</span>
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className={primaryButton} disabled={busy}>
          {t('save')}
        </button>
        <Status message={message} />
      </div>
    </form>
  );
}
