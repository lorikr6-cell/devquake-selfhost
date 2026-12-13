'use client';

import { PrintButton } from './print-button';
import { navButton } from '../lib/ui-classes';
import { useCallback, useMemo, useState } from 'react';
import { Link, localizePath, useLocale, useT } from '@devquake/ui';
import { plainQrSvg } from '@devquake/ui/qr';
import type { BillView } from '../lib/bill-view';
import type { DeclineReason } from '../lib/stripe';
import { formatMinor, parsePrice, type TipSettings } from '../lib/model';
import { call, errorText, fieldClass, primaryButton } from './client';
import { useVisibleInterval } from './floor-view';
import { DeclinedDialog } from './declined-dialog';
import { DiscountPanel, MovePanel, SplitPanel, VoidButton } from './bill-actions';
import { MixedPay } from './mixed-pay';
import { RefundHint } from './refund-hint';
import { Status } from './status';
import { WaiterHandover } from './waiter-handover';

interface MenuItem {
  id: number;
  name: string;
  category: string;
  priceMinor: number;
  /** The list price while a happy hour lowers it. */
  wasMinor?: number | null;
  available: boolean;
  /** Ingredients that are short (why it is unavailable). */
  short?: string[];
}

/** What the loyalty card got from the bill just paid (answered by the finalize call). */
interface PaidLoyalty {
  stamps: number;
  needed: number;
  ready: boolean;
  stamped: boolean;
  reward: string;
  code: string;
}

/**
 * A table on the floor: its open bill (what was brought and what is still to bring), adding
 * items from the menu with a search bar, the guests' bill QR to show or print, and finalising.
 */
export function TableView({
  table,
  initial,
  menu,
  currency,
  decimals,
  tips,
  baseUrl,
  loyalty,
  canAdjust,
}: {
  table: { id: number; name: string };
  initial: BillView | null;
  menu: MenuItem[];
  currency: string;
  decimals: number;
  tips: TipSettings;
  baseUrl: string;
  /** Loyalty cards on: the pay panel has a card field (a stamp per bill of at least `minMinor`). */
  loyalty: { on: boolean; minMinor: number; rewardBp: number };
  /** The owner or a manager: may give discounts and void brought lines. */
  canAdjust: boolean;
}) {
  const t = useT('table');
  const tcourse = useT('courses');
  const tm = useT('move');
  const ts = useT('split');
  const tg = useT('gift');
  const tr = useT('receipt');
  const tl = useT('loyalty');
  const tmenu = useT('menu');
  const tcard = useT('cardpay');
  const [cardCode, setCardCode] = useState('');
  const [cardInfo, setCardInfo] = useState<string | null>(null);
  const [cardReady, setCardReady] = useState(false);
  const [cardMessage, setCardMessage] = useState<string | null>(null);
  const [stampInfo, setStampInfo] = useState<PaidLoyalty | null>(null);
  const [giftCode, setGiftCode] = useState('');
  const [mixed, setMixed] = useState<Record<'cash' | 'card' | 'other', string> | null>(null);
  const [giftBalance, setGiftBalance] = useState<number | null>(null);
  const [giftMessage, setGiftMessage] = useState<string | null>(null);
  const td = useT('discount');
  const locale = useLocale();
  const [bill, setBill] = useState<BillView | null>(initial);
  // Card payment made on the guests' phones (the polled bill carries it): paid, or money the bill could not take.
  const [online, setOnline] = useState<{
    paid: boolean;
    flag: string | null;
    prepaid?: number;
    payments?: { sessionId: string; amountMinor: number }[];
    mode?: 'test' | 'live';
    decline?: { reason: DeclineReason; at: number } | null;
  } | null>(null);
  const [q, setQ] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [paying, setPaying] = useState(false);
  const [panel, setPanel] = useState<'split' | 'move' | 'discount' | null>(null);
  const [moved, setMoved] = useState<{ name: string; code: string } | null>(null);
  const money = (m: number) => `${formatMinor(m, decimals)} ${currency}`;

  const reload = useCallback(async () => {
    if (!bill || bill.status !== 'open') return;
    const res = await fetch(`/api/floor/bills/${bill.id}`, { cache: 'no-store' }).catch(() => null);
    if (res?.ok) {
      const data = (await res.json()) as {
        bill: BillView;
        online?: {
          paid: boolean;
          flag: string | null;
          prepaid?: number;
          payments?: { sessionId: string; amountMinor: number }[];
          mode?: 'test' | 'live';
          decline?: { reason: DeclineReason; at: number } | null;
        };
      };
      setBill(data.bill);
      setOnline(data.online ?? null);
      // The guests just paid it on their phones: open the payment note, ready to print.
      if (data.bill.status === 'final' && data.online?.paid)
        window.location.assign(localizePath(`/receipt/${data.bill.id}?print=1`, locale));
    }
  }, [bill, locale]);
  useVisibleInterval(reload, 10_000);

  async function run(
    fn: () => Promise<{ bill?: BillView } | null | undefined | void>,
    ok?: string,
  ) {
    setBusy(true);
    setMessage(null);
    try {
      const data = await fn();
      if (data && 'bill' in data && data.bill) {
        setBill(data.bill);
        setStampInfo((data.bill as { loyalty?: PaidLoyalty | null }).loyalty ?? null);
      } else await reload();
      if (ok) setMessage({ text: ok, ok: true });
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
    } finally {
      setBusy(false);
    }
  }

  const query = q.trim().toLowerCase();
  const found = useMemo(
    () =>
      query
        ? menu
            .filter(
              (m) =>
                m.name.toLowerCase().includes(query) || m.category.toLowerCase().includes(query),
            )
            .slice(0, 12)
        : [],
    [menu, query],
  );
  const billUrl = bill ? `${baseUrl}/b/${bill.code}` : '';
  const qr = useMemo(
    () => (billUrl ? plainQrSvg(billUrl, { title: t('guestQr') }) : ''),
    [billUrl],
  );

  if (moved)
    return (
      <div className="space-y-4">
        <p className="rounded-lg bg-green-50 p-3 dark:bg-green-950/30">
          ✓ {tm('done', { table: moved.name })}
        </p>
        <p className="flex flex-wrap gap-4 text-sm">
          <Link href={`/t/${moved.code}`} className="underline">
            {moved.name} →
          </Link>
          <Link href="/floor" className={navButton}>
            ← {t('backToFloor')}
          </Link>
        </p>
      </div>
    );

  if (!bill || bill.status === 'final')
    return (
      <div className="space-y-4">
        {bill?.status === 'final' ? (
          <p className="rounded-lg bg-green-50 p-3 dark:bg-green-950/30">
            ✓ {t('finalized', { total: money(bill.totals.total) })}
            {online?.paid ? ` · ${tcard('paidOnline')}` : ''}{' '}
            <PrintButton label={tr('printBill')} href={`/receipt/${bill.id}`} />
            {stampInfo ? (
              <span className="mt-1 block text-sm">
                {stampInfo.stamped
                  ? tl('stampAdded', { stamps: stampInfo.stamps, needed: stampInfo.needed })
                  : tl('tooSmall', { amount: money(loyalty.minMinor) })}{' '}
                {stampInfo.ready ? (
                  <Link
                    href={`/loyalty?code=${stampInfo.code}`}
                    className="font-semibold underline"
                  >
                    {tl('rewardReady', { reward: stampInfo.reward })} · {tl('openCard')}
                  </Link>
                ) : null}
              </span>
            ) : null}
          </p>
        ) : null}
        <p>{t('free')}</p>
        <button
          type="button"
          disabled={busy}
          className={primaryButton}
          onClick={() =>
            void run(() =>
              call<{ bill: BillView }>(
                `/api/floor/tables/${table.id}/bill`,
                'POST',
                {},
                t('failed'),
              ),
            )
          }
        >
          {t('open')}
        </button>
        <p className="text-sm">
          <Link href="/floor" className={navButton}>
            ← {t('backToFloor')}
          </Link>
        </p>
        <Status message={message} />
      </div>
    );

  const tot = bill.totals;
  // Guests' shares already paid online: only the rest is paid here (never below 0).
  const prepaid = online?.prepaid ?? 0;
  const due = Math.max(0, tot.total - prepaid);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
      <div className="space-y-5">
        <DeclinedDialog billId={bill.id} decline={online?.decline ?? null} />
        {online?.flag === 'amountDiffers' || online?.flag === 'billClosed' ? (
          <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm dark:bg-amber-950/30">
            {online.flag === 'amountDiffers' ? tcard('flagAmountDiffers') : tcard('flagBillClosed')}
            <RefundHint
              payments={online.payments ?? []}
              currency={currency}
              decimals={decimals}
              mode={online.mode ?? 'test'}
            />
          </p>
        ) : null}
        {prepaid > 0 ? (
          <p role="status" className="rounded-lg bg-green-50 p-3 text-sm dark:bg-green-950/30">
            {tcard('prepaidBanner', { amount: money(prepaid), rest: money(due) })}
          </p>
        ) : null}
        <WaiterHandover key={bill.id} billId={bill.id} initial={bill.waiterName} />
        <section className="space-y-2">
          <label className="block text-sm font-medium">
            {t('add')}
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('searchMenu')}
              className={fieldClass}
              autoFocus
            />
          </label>
          {found.length ? (
            <>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={120}
                placeholder={t('notePlaceholder')}
                aria-label={t('note')}
                className={`${fieldClass} mt-0`}
              />
              <ul className="grid gap-2 sm:grid-cols-2">
                {found.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      disabled={busy || !m.available}
                      onClick={() =>
                        void run(async () => {
                          const r = await call<{ bill: BillView }>(
                            `/api/floor/bills/${bill.id}/lines`,
                            'POST',
                            { itemId: m.id, qty: 1, note },
                            t('failed'),
                          );
                          setNote('');
                          return r;
                        })
                      }
                      className="flex w-full items-baseline justify-between gap-2 rounded-lg border border-ink/15 p-3 text-left hover:border-quake disabled:opacity-60 dark:border-paper/20"
                    >
                      <span className="font-medium">
                        {m.available ? '+ ' : ''}
                        {m.name}
                        {m.available ? null : (
                          <span className="block text-xs font-normal text-red-700 dark:text-red-400">
                            {m.short?.length
                              ? t('outOfStock', { names: m.short.join(', ') })
                              : tmenu('soldOut')}
                          </span>
                        )}
                      </span>
                      <span className="text-sm tabular-nums">
                        {m.wasMinor ? <s className="mr-1 opacity-60">{money(m.wasMinor)}</s> : null}
                        {money(m.priceMinor)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>

        <section>
          <h2 className="mb-2 font-semibold">{t('order')}</h2>
          {bill.courses.on && bill.courses.next !== null ? (
            <button
              type="button"
              disabled={busy}
              className={`${primaryButton} mb-3 w-full`}
              onClick={() =>
                void run(async () => {
                  const r = await call<{ course: number }>(
                    `/api/floor/bills/${bill.id}/course`,
                    'POST',
                    {},
                    t('failed'),
                  );
                  await reload();
                  return void setMessage({
                    text: tcourse('sent', { course: tcourse(`course${r.course}`) }),
                    ok: true,
                  });
                })
              }
            >
              {tcourse('sendNext', { course: tcourse(`course${bill.courses.next}`) })}
            </button>
          ) : null}
          {bill.lines.length ? (
            <ul className="divide-y divide-ink/10 rounded-lg border border-ink/10 dark:divide-paper/10 dark:border-paper/10">
              {bill.lines.map((l) => {
                const done = l.delivered >= l.qty;
                return (
                  <li key={l.id} className="flex flex-wrap items-center gap-3 p-3">
                    <span className={done ? 'opacity-60' : 'font-medium'}>
                      {l.qty}× {l.name}
                    </span>
                    {bill.courses.on && l.course > 0 ? (
                      <span className="rounded-full bg-ink/10 px-2 py-0.5 text-xs dark:bg-paper/15">
                        {tcourse(`course${l.course}`)}
                        {l.course > bill.courses.fired ? ` · ${tcourse('lineHeld')}` : ''}
                      </span>
                    ) : null}
                    {l.note ? <span className="text-sm italic">“{l.note}”</span> : null}
                    <span className="ml-auto text-sm tabular-nums">
                      {money(l.priceMinor * l.qty)}
                    </span>
                    <span className="flex w-full items-center gap-2 text-sm sm:w-auto">
                      <span
                        className={
                          done
                            ? 'text-green-700 dark:text-green-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {done
                          ? `✓ ${t('brought')}`
                          : l.station !== 'none' && l.ready > l.delivered
                            ? `🔔 ${t('readyToBring', { count: Math.min(l.ready, l.qty) - l.delivered })}`
                            : t('broughtOf', { n: l.delivered, qty: l.qty })}
                      </span>
                      {!done ? (
                        <button
                          type="button"
                          disabled={busy}
                          className="rounded-md bg-quake px-2 py-0.5 text-white"
                          onClick={() =>
                            void run(() =>
                              call(
                                `/api/floor/lines/${l.id}`,
                                'PUT',
                                { delivered: l.qty },
                                t('failed'),
                              ),
                            )
                          }
                        >
                          {t('markBrought')}
                        </button>
                      ) : null}
                      {l.delivered > 0 && canAdjust ? (
                        <VoidButton
                          lineId={l.id}
                          billId={bill.id}
                          onBill={(b) => {
                            if (b) setBill(b);
                            else void reload();
                          }}
                        />
                      ) : null}
                      {l.delivered === 0 ? (
                        <button
                          type="button"
                          disabled={busy}
                          className="text-red-700 underline dark:text-red-400"
                          onClick={() =>
                            void run(() =>
                              call(`/api/floor/lines/${l.id}`, 'DELETE', undefined, t('failed')),
                            )
                          }
                        >
                          {t('remove')}
                        </button>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-ink/70 dark:text-paper/70">{t('empty')}</p>
          )}
        </section>

        <section className="space-y-1 text-sm">
          {tot.vat.map((v) => (
            <p key={v.rate} className="flex justify-between">
              <span>{t('vatLine', { rate: v.rate / 100 })}</span>
              <span className="tabular-nums">{money(v.vat)}</span>
            </p>
          ))}
          {tot.discount ? (
            <p className="flex justify-between text-green-700 dark:text-green-400">
              <span>
                {td('line')}
                {bill.discount.percent !== null ? ` (${bill.discount.percent / 100} %)` : ''}
              </span>
              <span className="tabular-nums">−{money(tot.discount)}</span>
            </p>
          ) : null}
          {tot.tip ? (
            <p className="flex justify-between">
              <span>{t('tip')}</span>
              <span className="tabular-nums">{money(tot.tip)}</span>
            </p>
          ) : null}
          <p className="flex justify-between text-lg font-semibold">
            <span>{t('total')}</span>
            <span className="tabular-nums">{money(tot.total)}</span>
          </p>
        </section>

        {paying ? (
          <section className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
            <h2 className="font-semibold">{t('finalize')}</h2>
            {tips.tipMode === 'percent' ? (
              <div className="flex flex-wrap gap-2 text-sm">
                {[null, ...tips.tipPercents].map((p) => (
                  <button
                    key={p ?? 'none'}
                    type="button"
                    aria-pressed={bill.tip.percent === p}
                    className={`rounded-full border px-3 py-1 ${bill.tip.percent === p ? 'border-quake bg-quake/10' : 'border-ink/20'}`}
                    onClick={() => setBill({ ...bill, tip: { percent: p, fixed: false } })}
                  >
                    {p === null ? t('noTip') : `${p / 100} %`}
                  </button>
                ))}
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
                  {giftBalance >= due
                    ? tg('covers')
                    : tg('rest', { amount: money(due - giftBalance) })}
                </p>
              ) : null}
              {giftMessage ? <p className="text-red-700 dark:text-red-400">{giftMessage}</p> : null}
            </div>
            {loyalty.on ? (
              <div className="space-y-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2">
                    {tl('payCode')}
                    <input
                      className={`${fieldClass} !mt-0 !w-44 uppercase`}
                      value={cardCode}
                      maxLength={12}
                      autoComplete="off"
                      onChange={(e) => {
                        setCardCode(e.target.value);
                        setCardInfo(null);
                        setCardReady(false);
                        setCardMessage(null);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    className="underline"
                    disabled={!cardCode.trim()}
                    onClick={async () => {
                      try {
                        const r = await call<{
                          status: { stamps: number; needed: number; ready: boolean };
                        }>(
                          `/api/floor/loyalty/${encodeURIComponent(cardCode.replace(/[\s-]/g, ''))}`,
                          'GET',
                          undefined,
                          tl('failed'),
                        );
                        setCardInfo(
                          tl('payOk', { stamps: r.status.stamps, needed: r.status.needed }),
                        );
                        setCardReady(r.status.ready);
                        setCardMessage(null);
                      } catch (err) {
                        setCardInfo(null);
                        setCardMessage(errorText(err, tl('failed')));
                      }
                    }}
                  >
                    {tl('payCheck')}
                  </button>
                </div>
                {cardInfo ? (
                  <p>
                    {cardInfo} {tl('payStampsAfter')}
                  </p>
                ) : null}
                {cardReady &&
                loyalty.rewardBp > 0 &&
                bill.discount.percent === null &&
                !bill.discount.fixedMinor ? (
                  <button
                    type="button"
                    className="underline"
                    disabled={busy}
                    onClick={async () => {
                      try {
                        const r = await call<{ bill: BillView }>(
                          `/api/floor/bills/${bill.id}/reward`,
                          'POST',
                          { code: cardCode },
                          tl('failed'),
                        );
                        setBill(r.bill);
                        setCardReady(false);
                        setCardInfo(null);
                        setMessage({
                          text: tl('payRewardDone', { percent: loyalty.rewardBp / 100 }),
                          ok: true,
                        });
                      } catch (err) {
                        setCardMessage(errorText(err, tl('failed')));
                      }
                    }}
                  >
                    {tl('payReward', { percent: loyalty.rewardBp / 100 })}
                  </button>
                ) : null}
                {cardMessage ? (
                  <p className="text-red-700 dark:text-red-400">{cardMessage}</p>
                ) : null}
              </div>
            ) : null}
            {mixed ? (
              <MixedPay
                due={due - (giftBalance !== null ? Math.min(giftBalance, due) : 0)}
                values={mixed}
                onChange={setMixed}
                busy={busy}
                decimals={decimals}
                money={money}
                onPay={(parts) =>
                  void run(
                    () =>
                      call<{ bill: BillView }>(
                        `/api/floor/bills/${bill.id}/finalize`,
                        'POST',
                        {
                          parts,
                          tipPercent: bill.tip.percent,
                          tipFixed: bill.tip.fixed,
                          giftCode: giftBalance !== null ? giftCode : undefined,
                          loyaltyCode: loyalty.on && cardCode.trim() ? cardCode : undefined,
                        },
                        t('failed'),
                      ),
                    t('done'),
                  )
                }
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
            <div className="flex flex-wrap gap-2">
              {(['cash', 'card', 'other'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={busy}
                  className={primaryButton}
                  onClick={() =>
                    void run(
                      () =>
                        call<{ bill: BillView }>(
                          `/api/floor/bills/${bill.id}/finalize`,
                          'POST',
                          {
                            payment: p,
                            tipPercent: bill.tip.percent,
                            tipFixed: bill.tip.fixed,
                            giftCode: giftBalance !== null ? giftCode : undefined,
                            loyaltyCode: loyalty.on && cardCode.trim() ? cardCode : undefined,
                          },
                          t('failed'),
                        ),
                      t('done'),
                    )
                  }
                >
                  {t(`pay.${p}`)}
                </button>
              ))}
              <button type="button" className="text-sm underline" onClick={() => setPaying(false)}>
                {t('cancel')}
              </button>
            </div>
            {tot.pending ? (
              <p className="text-sm text-amber-700">{t('stillToBring', { count: tot.pending })}</p>
            ) : null}
          </section>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={primaryButton} onClick={() => setPaying(true)}>
              {t('finalize')}
            </button>
            {bill.lines.length && prepaid === 0 ? (
              <button type="button" className="text-sm underline" onClick={() => setPanel('split')}>
                {ts('open')}
              </button>
            ) : null}
            <button type="button" className="text-sm underline" onClick={() => setPanel('move')}>
              {tm('open')}
            </button>
            {canAdjust && bill.lines.length ? (
              <button
                type="button"
                className="text-sm underline"
                onClick={() => setPanel('discount')}
              >
                {td('title')}
              </button>
            ) : null}
          </div>
        )}
        {panel === 'split' ? (
          <SplitPanel
            bill={bill}
            loyaltyOn={loyalty.on}
            rewardBp={loyalty.rewardBp}
            tips={tips}
            currency={currency}
            decimals={decimals}
            onClose={() => setPanel(null)}
            onDone={(rest, paid) => {
              setPanel(null);
              if (rest) {
                setBill(rest);
                setMessage({
                  text: ts('paid', { amount: money(paid.totals.total) }),
                  ok: true,
                });
              } else setBill(paid);
            }}
          />
        ) : null}
        {panel === 'discount' ? (
          <DiscountPanel
            bill={bill}
            currency={currency}
            decimals={decimals}
            onBill={setBill}
            onClose={() => setPanel(null)}
          />
        ) : null}
        {panel === 'move' ? (
          <MovePanel
            billId={bill.id}
            tableId={table.id}
            onClose={() => setPanel(null)}
            onMoved={(to) => setMoved(to)}
          />
        ) : null}
        <Status message={message} />
        <p className="text-sm">
          <Link href="/floor" className={navButton}>
            ← {t('backToFloor')}
          </Link>
        </p>
      </div>

      <aside className="space-y-2 text-center print:block">
        <p className="font-semibold">{t('guestQr')}</p>
        <div
          className="mx-auto w-56 rounded-lg bg-white p-2"
          // The QR is our own SVG from the bill's address (no user content).
          dangerouslySetInnerHTML={{ __html: qr }}
        />
        <p className="text-xs break-all">{billUrl}</p>
        <p className="text-xs text-ink/60 dark:text-paper/60">{t('guestQrHint')}</p>
        {bill ? <PrintButton label={tr('printBill')} href={`/receipt/${bill.id}`} /> : null}
      </aside>
    </div>
  );
}
