'use client';

import { useEffect, useState } from 'react';
import { useT } from '@devquake/ui';
import type { BillView } from '../lib/bill-view';
import { billTotals } from '../lib/bill';
import { formatMinor, parsePrice, type TipSettings } from '../lib/model';
import { call, errorText, fieldClass, primaryButton } from './client';
import { MixedPay } from './mixed-pay';

/**
 * Some guests pay their part: pick how many of each line, then how they pay. The rest of the
 * order stays open on the table.
 */
export function SplitPanel({
  bill,
  tips,
  currency,
  decimals,
  loyaltyOn = false,
  rewardBp = 0,
  onDone,
  onClose,
}: {
  bill: BillView;
  /** Loyalty cards are on: the panel has a card field for the paid part's stamp. */
  loyaltyOn?: boolean;
  /** The loyalty reward as a discount (basis points), 0 when the reward is handed over. */
  rewardBp?: number;
  tips: TipSettings;
  currency: string;
  decimals: number;
  /** `paid` is what these guests paid; `rest` the bill that stays open (null when all was paid). */
  onDone: (rest: BillView | null, paid: BillView) => void;
  onClose: () => void;
}) {
  const t = useT('split');
  const tt = useT('table');
  const tl = useT('loyalty');
  const [card, setCard] = useState('');
  const [wantReward, setWantReward] = useState(false);
  const tr = useT('receipt');
  const tg = useT('gift');
  const [giftCode, setGiftCode] = useState('');
  const [giftBalance, setGiftBalance] = useState<number | null>(null);
  const [giftMessage, setGiftMessage] = useState<string | null>(null);
  const [mixed, setMixed] = useState<Record<'cash' | 'card' | 'other', string> | null>(null);
  const [qty, setQty] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const money = (m: number) => `${formatMinor(m, decimals)} ${currency}`;
  const reward =
    wantReward &&
    loyaltyOn &&
    rewardBp > 0 &&
    card.trim() !== '' &&
    bill.discount.percent === null &&
    !bill.discount.fixedMinor;
  const chosen = bill.lines
    .filter((l) => (qty[l.id] ?? 0) > 0)
    .map((l) => ({ ...l, qty: qty[l.id]! }));
  const amount = chosen.length
    ? billTotals(
        chosen.map((l) => ({ ...l, delivered: 0 })),
        tips,
        bill.tip,
        // A percentage goes with the paid part; a fixed discount stays with the rest.
        { percent: reward ? rewardBp : bill.discount.percent, fixedMinor: 0 },
      ).total
    : 0;

  async function pay(
    payment: 'cash' | 'card' | 'other',
    parts?: Record<'cash' | 'card' | 'other', number>,
  ) {
    if (!chosen.length) {
      setError(t('nothing'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await call<{ paid: BillView; bill: BillView | null }>(
        `/api/floor/bills/${bill.id}/split`,
        'POST',
        {
          ...(parts ? { parts } : { payment }),
          lines: chosen.map((l) => ({ id: l.id, qty: l.qty })),
          tipPercent: bill.tip.percent,
          loyaltyCode: loyaltyOn && card.trim() ? card : undefined,
          giftCode: giftBalance !== null ? giftCode : undefined,
          reward: reward || undefined,
        },
        tt('failed'),
      );
      onDone(r.bill, r.paid);
    } catch (err) {
      setError(errorText(err, tt('failed')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
      <h2 className="font-semibold">{t('open')}</h2>
      <p className="text-sm text-ink/70 dark:text-paper/70">{t('intro')}</p>
      <ul className="divide-y divide-ink/10 dark:divide-paper/10">
        {bill.lines.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center gap-3 py-2">
            <span className="font-medium">
              {l.qty}× {l.name}
            </span>
            <span className="text-sm tabular-nums">{money(l.priceMinor * l.qty)}</span>
            <label className="ml-auto flex items-center gap-2 text-sm">
              <span className="sr-only">{l.name}</span>
              <select
                value={qty[l.id] ?? 0}
                onChange={(e) => setQty({ ...qty, [l.id]: Number(e.target.value) })}
                className="rounded-md border border-ink/20 bg-white px-2 py-1 dark:border-paper/20 dark:bg-zinc-900"
              >
                {Array.from({ length: l.qty + 1 }, (_, n) => (
                  <option key={n} value={n}>
                    {t('of', { n, qty: l.qty })}
                  </option>
                ))}
              </select>
            </label>
          </li>
        ))}
      </ul>
      <p className="text-lg font-semibold tabular-nums">{t('amount', { amount: money(amount) })}</p>
      {loyaltyOn ? (
        <div className="space-y-1">
          <label className="flex items-center gap-2 text-sm">
            {tl('payCode')}
            <input
              className={`${fieldClass} !mt-0 !w-44 uppercase`}
              value={card}
              maxLength={12}
              autoComplete="off"
              onChange={(e) => setCard(e.target.value)}
            />
          </label>
          {rewardBp > 0 &&
          card.trim() &&
          bill.discount.percent === null &&
          !bill.discount.fixedMinor ? (
            <label className="flex items-center gap-2 text-sm">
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
      <div className="space-y-1 text-sm">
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
            onClick={async () => {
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
            }}
          >
            {tg('check')}
          </button>
        </div>
        {giftBalance !== null ? (
          <p>
            {tg('balance', { amount: money(giftBalance) })}{' '}
            {giftBalance >= amount
              ? tg('covers')
              : tg('rest', { amount: money(amount - giftBalance) })}
          </p>
        ) : null}
        {giftMessage ? <p className="text-red-700 dark:text-red-400">{giftMessage}</p> : null}
      </div>
      {mixed ? (
        <MixedPay
          due={amount - (giftBalance !== null ? Math.min(giftBalance, amount) : 0)}
          values={mixed}
          onChange={setMixed}
          busy={busy}
          decimals={decimals}
          money={money}
          onPay={(parts) => void pay('cash', parts)}
          onClose={() => setMixed(null)}
        />
      ) : (
        <button
          type="button"
          className="text-sm underline"
          onClick={() => setMixed({ cash: '', card: '', other: '' })}
        >
          {tr('mixedOpen')}
        </button>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {(['cash', 'card', 'other'] as const).map((p) => (
          <button
            key={p}
            type="button"
            disabled={busy}
            className={primaryButton}
            onClick={() => void pay(p)}
          >
            {tt(`pay.${p}`)}
          </button>
        ))}
        <button type="button" className="text-sm underline" onClick={onClose}>
          {t('cancel')}
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </section>
  );
}

interface FloorTable {
  id: number;
  name: string;
  code: string;
  bill: unknown | null;
}

/** The guests moved: pick a table with no open bill. */
export function MovePanel({
  billId,
  tableId,
  onMoved,
  onClose,
}: {
  billId: number;
  tableId: number;
  onMoved: (table: { name: string; code: string }) => void;
  onClose: () => void;
}) {
  const t = useT('move');
  const tt = useT('table');
  const [free, setFree] = useState<FloorTable[] | null>(null);
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void fetch('/api/floor/tables', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { tables: FloorTable[] } | null) => {
        if (live) setFree((d?.tables ?? []).filter((x) => !x.bill && x.id !== tableId));
      })
      .catch(() => live && setFree([]));
    return () => {
      live = false;
    };
  }, [tableId]);

  async function move() {
    const table = free?.find((x) => String(x.id) === target);
    if (!table) return;
    setBusy(true);
    setError(null);
    try {
      await call(`/api/floor/bills/${billId}/move`, 'POST', { tableId: table.id }, tt('failed'));
      onMoved({ name: table.name, code: table.code });
    } catch (err) {
      setError(errorText(err, tt('failed')));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
      <h2 className="font-semibold">{t('open')}</h2>
      {free === null ? null : free.length ? (
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-medium">
            {t('choose')}
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className={fieldClass}
            >
              <option value="" />
              {free.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={busy || !target}
            className={primaryButton}
            onClick={() => void move()}
          >
            {t('open')}
          </button>
        </div>
      ) : (
        <p className="text-sm">{t('none')}</p>
      )}
      <button type="button" className="text-sm underline" onClick={onClose}>
        {tt('cancel')}
      </button>
      {error ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </section>
  );
}

/** The owner's or a manager's discount on the open bill: a percentage or an amount, or none. */
export function DiscountPanel({
  bill,
  currency,
  decimals,
  onBill,
  onClose,
}: {
  bill: BillView;
  currency: string;
  decimals: number;
  onBill: (bill: BillView) => void;
  onClose: () => void;
}) {
  const t = useT('discount');
  const tt = useT('table');
  const [kind, setKind] = useState<'percent' | 'amount'>(
    bill.discount.fixedMinor > 0 ? 'amount' : 'percent',
  );
  const [value, setValue] = useState(
    bill.discount.percent !== null
      ? String(bill.discount.percent / 100)
      : bill.discount.fixedMinor > 0
        ? formatMinor(bill.discount.fixedMinor, decimals)
        : '',
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(body: { percent?: number; fixedMinor?: number }) {
    setBusy(true);
    setError(null);
    try {
      const r = await call<{ bill: BillView }>(
        `/api/floor/bills/${bill.id}/discount`,
        'PUT',
        body,
        tt('failed'),
      );
      onBill(r.bill);
      onClose();
    } catch (err) {
      setError(errorText(err, tt('failed')));
    } finally {
      setBusy(false);
    }
  }

  function apply() {
    const n = Number(value.trim().replace(',', '.'));
    if (kind === 'percent') {
      const bp = Math.round(n * 100);
      if (!(n > 0) || bp > 10000) return setError(t('bad'));
      return void send({ percent: bp });
    }
    const minor = parsePrice(value, decimals);
    if (minor === null || minor < 1) return setError(t('bad'));
    return void send({ fixedMinor: minor });
  }

  return (
    <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
      <h2 className="font-semibold">{t('title')}</h2>
      <p className="text-sm text-ink/70 dark:text-paper/70">{t('intro')}</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">
          {t('kind')}
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as 'percent' | 'amount')}
            className={fieldClass}
          >
            <option value="percent">{t('percent')}</option>
            <option value="amount">{t('amount', { currency })}</option>
          </select>
        </label>
        <label className="text-sm font-medium">
          {t('value')}
          <input
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={fieldClass}
          />
        </label>
        <button type="button" disabled={busy} className={primaryButton} onClick={apply}>
          {t('apply')}
        </button>
        {bill.discount.percent !== null || bill.discount.fixedMinor > 0 ? (
          <button
            type="button"
            disabled={busy}
            className="text-sm underline"
            onClick={() => void send({})}
          >
            {t('remove')}
          </button>
        ) : null}
        <button type="button" className="text-sm underline" onClick={onClose}>
          {tt('cancel')}
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </section>
  );
}

/** A brought line taken off with a reason (owner or manager); it shows in the day's closing. */
export function VoidButton({
  lineId,
  billId,
  onBill,
}: {
  lineId: number;
  billId: number;
  onBill: (bill: BillView | null) => void;
}) {
  const t = useT('discount');
  const tt = useT('table');
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const r = await call<{ bill: BillView | null }>(
        `/api/floor/lines/${lineId}/void`,
        'POST',
        { billId, reason },
        tt('failed'),
      );
      onBill(r.bill);
    } catch (err) {
      setError(errorText(err, tt('failed')));
    } finally {
      setBusy(false);
    }
  }

  if (!open)
    return (
      <button
        type="button"
        className="text-red-700 underline dark:text-red-400"
        onClick={() => setOpen(true)}
      >
        {t('void')}
      </button>
    );
  return (
    <span className="flex w-full flex-wrap items-center gap-2">
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={80}
        placeholder={t('reason')}
        aria-label={t('reason')}
        className="min-w-0 flex-1 rounded-md border border-ink/20 bg-white px-2 py-1 dark:border-paper/20 dark:bg-zinc-900"
      />
      <button
        type="button"
        disabled={busy || !reason.trim()}
        className="rounded-md bg-red-700 px-2 py-0.5 text-white disabled:opacity-50"
        onClick={() => void send()}
      >
        {t('voidConfirm')}
      </button>
      <button type="button" className="underline" onClick={() => setOpen(false)}>
        {tt('cancel')}
      </button>
      {error ? (
        <span role="alert" className="text-red-700 dark:text-red-400">
          {error}
        </span>
      ) : null}
    </span>
  );
}
