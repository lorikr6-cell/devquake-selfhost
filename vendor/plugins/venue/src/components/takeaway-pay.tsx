'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import { discountedTotal } from '../lib/takeaway-money';
import { PAY_NOTE_MAX } from '../lib/takeaway';
import type { TakeawayOrder } from '../lib/takeaway-data';
import { call, errorText, fieldClass, primaryButton } from './client';
import { MixedPay } from './mixed-pay';

const plainButton = 'rounded-md border border-ink/20 px-4 py-2 text-sm dark:border-paper/20';

/** What the handover sends to /api/floor/takeaway/:id/bill. */
export type HandoverPayment = {
  payment?: 'cash' | 'card' | 'other';
  note?: string;
  parts?: Record<'cash' | 'card' | 'other', number>;
  giftCode?: string;
  loyaltyCode?: string;
  reward?: boolean;
};

/**
 * How the guest paid at the handover: cash, card or another way, and (opened on request) a gift card, a stamp card
 * with its reward, or several ways at once, as on a table's bill.
 */
export function TakeawayPay({
  order,
  busy,
  decimals,
  money,
  loyaltyOn,
  rewardBp,
  onPay,
}: {
  order: TakeawayOrder;
  busy: boolean;
  decimals: number;
  money: (m: number) => string;
  loyaltyOn: boolean;
  /** The stamp card reward as a discount in basis points; 0 when the reward is handed over. */
  rewardBp: number;
  onPay: (body: HandoverPayment) => void;
}) {
  const t = useT('takeaway');
  const tg = useT('gift');
  const tl = useT('loyalty');
  const tr = useT('receipt');
  const [more, setMore] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [card, setCard] = useState('');
  const [wantReward, setWantReward] = useState(false);
  const [giftCode, setGiftCode] = useState('');
  const [giftBalance, setGiftBalance] = useState<number | null>(null);
  const [giftMessage, setGiftMessage] = useState<string | null>(null);
  const [mixed, setMixed] = useState<Record<'cash' | 'card' | 'other', string> | null>(null);

  const reward = more && wantReward && loyaltyOn && rewardBp > 0 && card.trim() !== '';
  const total = discountedTotal(order.lines, reward ? rewardBp : 0);
  const gift = more && giftBalance !== null ? Math.min(giftBalance, total) : 0;
  const due = total - gift;
  const extras: HandoverPayment = more
    ? {
        giftCode: giftBalance !== null ? giftCode : undefined,
        loyaltyCode: loyaltyOn && card.trim() ? card : undefined,
        reward: reward || undefined,
      }
    : {};

  async function checkGift() {
    try {
      const r = await call<{ balance: number }>(
        `/api/floor/gift-cards/${encodeURIComponent(giftCode.trim())}`,
        'GET',
        undefined,
        tg('failed'),
      );
      setGiftBalance(r.balance);
      setGiftMessage(null);
    } catch (err) {
      setGiftBalance(null);
      setGiftMessage(errorText(err, tg('failed')));
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{t(order.status === 'ready' ? 'payAsk' : 'notOnBill')}</p>
      {more ? (
        <div className="space-y-2 rounded-md border border-ink/10 p-3 text-sm dark:border-paper/10">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2">
              {tg('code')}
              <input
                className={`${fieldClass} !mt-0 !w-44 uppercase`}
                value={giftCode}
                maxLength={14}
                autoComplete="off"
                onChange={(e) => {
                  setGiftCode(e.target.value);
                  setGiftBalance(null);
                  setGiftMessage(null);
                }}
              />
            </label>
            <button
              type="button"
              className="underline"
              disabled={!giftCode.trim()}
              onClick={() => void checkGift()}
            >
              {tg('check')}
            </button>
          </div>
          {giftBalance !== null ? (
            <p>
              {tg('balance', { amount: money(giftBalance) })}{' '}
              {due === 0 ? tg('covers') : tg('rest', { amount: money(due) })}
            </p>
          ) : null}
          {giftMessage ? <p className="text-red-700 dark:text-red-400">{giftMessage}</p> : null}
          {loyaltyOn ? (
            <div className="space-y-1">
              <label className="flex items-center gap-2">
                {tl('payCode')}
                <input
                  className={`${fieldClass} !mt-0 !w-44 uppercase`}
                  value={card}
                  maxLength={12}
                  autoComplete="off"
                  onChange={(e) => setCard(e.target.value)}
                />
              </label>
              {rewardBp > 0 && card.trim() ? (
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={wantReward}
                    onChange={(e) => setWantReward(e.target.checked)}
                  />
                  {tl('payReward', { percent: rewardBp / 100 })}
                </label>
              ) : null}
            </div>
          ) : null}
          <p className="text-base font-semibold tabular-nums">
            {t('payDue', { amount: money(due) })}
          </p>
          {due > 0 ? (
            mixed ? (
              <MixedPay
                due={due}
                values={mixed}
                onChange={setMixed}
                busy={busy}
                decimals={decimals}
                money={money}
                onPay={(parts) => onPay({ ...extras, parts })}
                onClose={() => setMixed(null)}
              />
            ) : (
              <button
                type="button"
                className="underline"
                onClick={() => setMixed({ cash: '', card: '', other: '' })}
              >
                {tr('mixedOpen')}
              </button>
            )
          ) : null}
        </div>
      ) : null}
      {mixed && more && due > 0 ? null : (
        <div className="flex flex-wrap gap-2">
          {due === 0 && gift > 0 ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onPay({ ...extras, payment: 'cash' })}
              className={primaryButton}
            >
              {t('payGiftAll')}
            </button>
          ) : (
            (['cash', 'card', 'other'] as const).map((m) => (
              <button
                key={m}
                type="button"
                disabled={busy}
                onClick={() => (m === 'other' ? setNote('') : onPay({ ...extras, payment: m }))}
                className={primaryButton}
              >
                {t(m === 'cash' ? 'paidCash' : m === 'card' ? 'paidCard' : 'paidOther')}
              </button>
            ))
          )}
        </div>
      )}
      <button
        type="button"
        className="text-sm underline"
        onClick={() => {
          setMore(!more);
          setMixed(null);
        }}
      >
        {t(more ? 'payLess' : 'payMore')}
      </button>
      {note !== null ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            onPay({ ...extras, payment: 'other', note });
          }}
        >
          <label className="block text-sm">
            {t('payNoteLabel')}
            <input
              autoFocus
              required
              minLength={2}
              maxLength={PAY_NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={`${fieldClass} max-w-sm`}
            />
            <span className="text-xs opacity-70">{t('payNoteHint')}</span>
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={primaryButton}>
              {t('paidOther')}
            </button>
            <button type="button" onClick={() => setNote(null)} className={plainButton}>
              {t('payNoteCancel')}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
