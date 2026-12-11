'use client';

import { useEffect, useRef, useState } from 'react';
import { formatDateTime, useLocale, useT } from '@devquake/ui';
import { orderLinesText } from '../lib/purchasing';
import type { Order, Supplier } from '../lib/purchasing-data';
import { call, dangerLink, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

type Message = { text: string; ok: boolean } | null;
type State = { suppliers: Supplier[]; orders: Order[] };
type Option = { id: number; name: string; unit: string };

const fmt = (n: number) => String(Math.round(n * 1000) / 1000);
const secondary = 'rounded-md border border-ink/20 px-3 py-1.5 text-sm dark:border-paper/20';

/**
 * Suppliers and purchase orders (the owner's): who the venue buys from and what each delivers, a
 * draft order made from what is below the stock level, the message to send (copied or mailed), and
 * the delivery that, once it arrives, goes onto the stock. A search bar finds a supplier.
 */
export function SuppliersManager({
  initial,
  ingredients,
  venueName,
  timeZone,
}: {
  initial: State;
  ingredients: Option[];
  venueName: string;
  timeZone: string;
}) {
  const t = useT('suppliers');
  const [state, setState] = useState(initial);
  const [q, setQ] = useState('');
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);
  // The orders shown open: a new draft opens, and closes again when it is saved.
  const [openIds, setOpenIds] = useState<number[]>([]);

  // The page can come back from the browser's history with the list it had when it was first
  // shown: read the current one when it opens.
  useEffect(() => {
    let live = true;
    fetch('/api/suppliers', { cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<State>) : null))
      .then((data) => {
        if (live && data) setState(data);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  async function run(
    url: string,
    method: 'POST' | 'PUT' | 'DELETE',
    body: unknown,
    ok: string,
    after?: (next: State) => void,
  ): Promise<boolean> {
    setBusy(true);
    setMessage(null);
    try {
      const next = await call<State>(url, method, body, t('failed'));
      setState(next);
      setMessage({ text: ok, ok: true });
      after?.(next);
      return true;
    } catch (err) {
      setMessage({ text: errorText(err, t('failed')), ok: false });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const query = q.trim().toLowerCase();
  const suppliers = state.suppliers.filter(
    (s) => !query || `${s.name} ${s.phone ?? ''} ${s.email ?? ''}`.toLowerCase().includes(query),
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('search')}
          aria-label={t('search')}
          className={`${fieldClass} mt-0 max-w-xs`}
        />
        <Status message={message} />
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">{t('suppliersTitle')}</h2>
        <SupplierForm
          key={`new-${state.suppliers.length}`}
          ingredients={ingredients}
          busy={busy}
          submitLabel={t('add')}
          onSubmit={(body) => run('/api/suppliers', 'POST', body, t('added'))}
        />
        {suppliers.length === 0 ? (
          <p className="text-sm opacity-70">{t('none')}</p>
        ) : (
          <ul className="space-y-3">
            {suppliers.map((s) => (
              <SupplierCard
                key={s.id}
                supplier={s}
                ingredients={ingredients}
                busy={busy}
                run={run}
                onOrderMade={(next) => {
                  const newest = next.orders[0];
                  if (!newest) return;
                  setOpenIds((ids) => [...ids, newest.id]);
                  requestAnimationFrame(() =>
                    document
                      .getElementById(`order-${newest.id}`)
                      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
                  );
                }}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">{t('ordersTitle')}</h2>
        {state.orders.length === 0 ? (
          <p className="text-sm opacity-70">{t('ordersNone')}</p>
        ) : (
          <ul className="space-y-3">
            {state.orders
              .filter(
                (o) =>
                  !query ||
                  `${o.supplierName} ${o.lines.map((l) => l.name).join(' ')}`
                    .toLowerCase()
                    .includes(query),
              )
              .map((o) => (
                <OrderCard
                  key={`${o.id}-${o.status}-${o.lines.length}`}
                  order={o}
                  expanded={openIds.includes(o.id)}
                  onExpand={(open) =>
                    setOpenIds((ids) =>
                      open
                        ? [...ids.filter((x) => x !== o.id), o.id]
                        : ids.filter((x) => x !== o.id),
                    )
                  }
                  supplier={state.suppliers.find((s) => s.id === o.supplierId) ?? null}
                  ingredients={ingredients}
                  venueName={venueName}
                  timeZone={timeZone}
                  busy={busy}
                  run={run}
                />
              ))}
          </ul>
        )}
      </section>
    </div>
  );
}

type Run = (
  url: string,
  method: 'POST' | 'PUT' | 'DELETE',
  body: unknown,
  ok: string,
  after?: (next: State) => void,
) => Promise<boolean>;

function SupplierForm({
  supplier,
  ingredients,
  busy,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  supplier?: Supplier;
  ingredients: Option[];
  busy: boolean;
  submitLabel: string;
  onSubmit: (body: unknown) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const t = useT('suppliers');
  const [form, setForm] = useState({
    name: supplier?.name ?? '',
    phone: supplier?.phone ?? '',
    email: supplier?.email ?? '',
    note: supplier?.note ?? '',
  });
  const [picked, setPicked] = useState<number[]>(supplier?.ingredientIds ?? []);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });
  return (
    <form
      className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await onSubmit({ ...form, ingredientIds: picked });
        if (ok && !supplier) {
          setForm({ name: '', phone: '', email: '', note: '' });
          setPicked([]);
        }
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          {t('name')}
          <input
            className={fieldClass}
            value={form.name}
            onChange={set('name')}
            maxLength={80}
            required
          />
        </label>
        <label className="text-sm">
          {t('phone')}
          <input
            className={fieldClass}
            value={form.phone}
            onChange={set('phone')}
            maxLength={40}
            inputMode="tel"
          />
        </label>
        <label className="text-sm">
          {t('email')}
          <input
            className={fieldClass}
            type="email"
            value={form.email}
            onChange={set('email')}
            maxLength={120}
          />
        </label>
        <label className="text-sm">
          {t('note')}
          <input className={fieldClass} value={form.note} onChange={set('note')} maxLength={300} />
        </label>
      </div>
      <fieldset>
        <legend className="text-sm font-medium">{t('delivers')}</legend>
        {ingredients.length === 0 ? (
          <p className="text-sm opacity-70">{t('noIngredients')}</p>
        ) : (
          <div className="mt-1 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {ingredients.map((i) => (
              <label key={i.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={picked.includes(i.id)}
                  onChange={(e) =>
                    setPicked(
                      e.target.checked ? [...picked, i.id] : picked.filter((x) => x !== i.id),
                    )
                  }
                />
                {i.name}
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className={primaryButton} disabled={busy || !form.name.trim()}>
          {submitLabel}
        </button>
        {onCancel ? (
          <button type="button" className={secondary} onClick={onCancel}>
            {t('cancelEdit')}
          </button>
        ) : null}
      </div>
    </form>
  );
}

function SupplierCard({
  supplier,
  ingredients,
  busy,
  run,
  onOrderMade,
}: {
  supplier: Supplier;
  ingredients: Option[];
  busy: boolean;
  run: Run;
  onOrderMade: (next: State) => void;
}) {
  const t = useT('suppliers');
  const [editing, setEditing] = useState(false);
  const [level, setLevel] = useState<'daily' | 'weekly'>('daily');
  if (editing)
    return (
      <li>
        <SupplierForm
          supplier={supplier}
          ingredients={ingredients}
          busy={busy}
          submitLabel={t('save')}
          onCancel={() => setEditing(false)}
          onSubmit={async (body) => {
            const ok = await run(`/api/suppliers/${supplier.id}`, 'PUT', body, t('saved'));
            if (ok) setEditing(false);
            return ok;
          }}
        />
      </li>
    );
  const names = ingredients.filter((i) => supplier.ingredientIds.includes(i.id)).map((i) => i.name);
  return (
    <li className="space-y-2 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">{supplier.name}</h3>
        <span className="text-sm opacity-70">
          {[supplier.phone, supplier.email].filter(Boolean).join(' · ')}
        </span>
      </div>
      {supplier.note ? <p className="text-sm opacity-80">{supplier.note}</p> : null}
      <p className="text-sm">
        {names.length ? `${t('delivers')}: ${names.join(', ')}` : t('deliversNothing')}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <select
          className={`${fieldClass} mt-0 w-auto`}
          value={level}
          aria-label={t('level')}
          onChange={(e) => setLevel(e.target.value === 'weekly' ? 'weekly' : 'daily')}
        >
          <option value="daily">{t('levelDaily')}</option>
          <option value="weekly">{t('levelWeekly')}</option>
        </select>
        <button
          type="button"
          className={primaryButton}
          disabled={busy || names.length === 0}
          onClick={() =>
            run(
              '/api/orders',
              'POST',
              { supplierId: supplier.id, level },
              t('orderMade'),
              onOrderMade,
            )
          }
        >
          {t('newOrder')}
        </button>
        <button
          type="button"
          className={secondary}
          disabled={busy}
          onClick={() =>
            run(
              '/api/orders',
              'POST',
              { supplierId: supplier.id, empty: true },
              t('orderMade'),
              onOrderMade,
            )
          }
        >
          {t('emptyOrder')}
        </button>
        <button type="button" className={secondary} onClick={() => setEditing(true)}>
          {t('edit')}
        </button>
        <button
          type="button"
          className={dangerLink}
          disabled={busy}
          onClick={() => {
            if (window.confirm(t('confirmRemove', { name: supplier.name })))
              void run(`/api/suppliers/${supplier.id}`, 'DELETE', undefined, t('removed'));
          }}
        >
          {t('remove')}
        </button>
      </div>
    </li>
  );
}

function OrderCard({
  order,
  expanded,
  onExpand,
  supplier,
  ingredients,
  venueName,
  timeZone,
  busy,
  run,
}: {
  order: Order;
  /** Open (all its lines and buttons) or one line in the list. */
  expanded: boolean;
  onExpand: (open: boolean) => void;
  supplier: Supplier | null;
  ingredients: Option[];
  venueName: string;
  timeZone: string;
  busy: boolean;
  run: Run;
}) {
  const t = useT('suppliers');
  const locale = useLocale();
  const [qtys, setQtys] = useState<Record<number, string>>(
    Object.fromEntries(order.lines.map((l) => [l.id, fmt(l.qty)])),
  );
  const [gone, setGone] = useState<number[]>([]);
  // Lines added by hand and not saved yet.
  const [added, setAdded] = useState<{ ingredientId: number; qty: string }[]>([]);
  const [pick, setPick] = useState('');
  const [pickQty, setPickQty] = useState('');
  const [note, setNote] = useState(order.note ?? '');
  const [receiving, setReceiving] = useState(false);
  const [got, setGot] = useState<Record<number, string>>(
    Object.fromEntries(order.lines.map((l) => [l.id, fmt(l.qty)])),
  );
  const [copied, setCopied] = useState(false);
  // The webmail tab opened for this order, so it can be closed again once the order is marked as sent.
  const composeTab = useRef<Window | null>(null);
  const [webmailLink, setWebmailLink] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const [askSent, setAskSent] = useState(false);

  // While the email window is open, watch for it being closed (Gmail closes it after sending; a person may also
  // close it without sending): then ask whether the email was sent, since this page cannot see that.
  useEffect(() => {
    if (!composing) return;
    const id = window.setInterval(() => {
      const win = composeTab.current;
      if (win && !win.closed) return;
      composeTab.current = null;
      setComposing(false);
      setAskSent(true);
    }, 700);
    return () => window.clearInterval(id);
  }, [composing]);

  function markSent() {
    composeTab.current?.close();
    composeTab.current = null;
    setComposing(false);
    setAskSent(false);
    void run(`/api/orders/${order.id}`, 'PUT', { action: 'send' }, t('orderSent'));
  }
  const draft = order.status === 'draft';
  const keptLines = order.lines.filter((l) => !gone.includes(l.id));
  const lineCount = keptLines.length + added.length;
  const usedIds = new Set([
    ...keptLines.map((l) => l.ingredientId),
    ...added.map((a) => a.ingredientId),
  ]);
  const free = ingredients.filter((i) => !usedIds.has(i.id));
  const pickedIngredient = free.find((i) => String(i.id) === pick);
  const qtyOk = Number(pickQty.replace(',', '.')) > 0;
  const open = order.status === 'draft' || order.status === 'sent';
  const when = (v: string) => formatDateTime(v, timeZone, 'datetime', locale);

  const text = [
    t('messageHead', { supplier: order.supplierName }),
    '',
    orderLinesText(order.lines.map((l) => ({ name: l.name, qty: l.qty, unit: l.unit as never }))),
    ...(order.note ? ['', order.note] : []),
    '',
    t('messageThanks', { venue: venueName }),
  ].join('\n');

  /**
   * Writes the email in a small window (a pop-up), so this page stays where it is: the mailto: address opens in the mail
   * program of this computer or phone (the browser then closes the empty tab), or in the webmail the browser
   * is set to use for email links. When after a moment the new tab is still empty, nothing answered and the
   * message opens in Gmail's compose window in that tab. The tab belongs to another site and cannot tell us
   * when the mail was sent, so coming back to this page asks, and "yes" closes the tab.
   */
  function writeEmail() {
    if (!supplier?.email) return;
    const subject = t('messageHead', { supplier: venueName });
    const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(supplier.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    // A small window beside the page (a pop-up), centred on it.
    const width = 780;
    const height = 760;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
    const tab = window.open(
      `mailto:${supplier.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`,
      '_blank',
      `popup=yes,width=${width},height=${height},left=${left},top=${top}`,
    );
    if (!tab) {
      // The browser blocked the new tab: a link to click instead.
      setWebmailLink(gmail);
      return;
    }
    composeTab.current = tab;
    window.setTimeout(() => {
      // The mail program took it and the browser closed the tab.
      if (tab.closed) {
        composeTab.current = null;
        return;
      }
      let blank = false;
      try {
        // Readable only while the tab is still ours (empty); a webmail address is another site.
        blank = tab.location.href === 'about:blank';
      } catch {
        blank = false;
      }
      if (blank) tab.location.href = gmail;
      setComposing(true);
    }, 1200);
  }

  if (!expanded)
    return (
      <li
        id={`order-${order.id}`}
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink/10 p-3 dark:border-paper/10"
      >
        <div className="min-w-0">
          <p className="font-semibold">
            #{order.id} · {order.supplierName}{' '}
            <span className="rounded-full bg-ink/5 px-2 py-0.5 text-xs font-normal dark:bg-paper/10">
              {t(`status.${order.status}`)}
            </span>
          </p>
          <p className="text-xs opacity-70">
            {when(order.createdAt)} ·{' '}
            {order.lines.map((l) => `${l.name} ${fmt(l.qty)} ${l.unit}`).join(', ')}
          </p>
        </div>
        <button type="button" className={secondary} onClick={() => onExpand(true)}>
          {t('openOrder')}
        </button>
      </li>
    );

  return (
    <li
      id={`order-${order.id}`}
      className="space-y-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          #{order.id} · {order.supplierName}
        </h3>
        <span className="rounded-full bg-ink/5 px-2 py-0.5 text-xs dark:bg-paper/10">
          {t(`status.${order.status}`)}
        </span>
      </div>
      <p className="text-xs opacity-70">
        {t('madeBy', { date: when(order.createdAt), name: order.byName })}
        {order.sentAt ? ` · ${t('sentOn', { date: when(order.sentAt) })}` : ''}
        {order.receivedAt ? ` · ${t('receivedOn', { date: when(order.receivedAt) })}` : ''}
      </p>

      <table className="w-full text-sm">
        <tbody>
          {order.lines
            .filter((l) => !gone.includes(l.id))
            .map((l) => (
              <tr key={l.id} className="border-t border-ink/10 dark:border-paper/10">
                <td className="py-1.5">{l.name}</td>
                <td className="py-1.5 text-right">
                  {draft ? (
                    <input
                      className={`${fieldClass} mt-0 inline-block w-24 text-right`}
                      inputMode="decimal"
                      aria-label={`${t('qty')}: ${l.name}`}
                      value={qtys[l.id] ?? ''}
                      onChange={(e) => setQtys({ ...qtys, [l.id]: e.target.value })}
                    />
                  ) : receiving ? (
                    <input
                      className={`${fieldClass} mt-0 inline-block w-24 text-right`}
                      inputMode="decimal"
                      aria-label={`${t('receivedQty')}: ${l.name}`}
                      value={got[l.id] ?? ''}
                      onChange={(e) => setGot({ ...got, [l.id]: e.target.value })}
                    />
                  ) : (
                    <span className="tabular-nums">
                      {order.status === 'received' && l.receivedQty !== null
                        ? `${fmt(l.receivedQty)} / ${fmt(l.qty)}`
                        : fmt(l.qty)}
                    </span>
                  )}{' '}
                  {l.unit}
                </td>
                {draft ? (
                  <td className="py-1.5 pl-2 text-right">
                    <button
                      type="button"
                      className={dangerLink}
                      onClick={() => setGone([...gone, l.id])}
                    >
                      {t('removeLine')}
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          {added.map((a) => {
            const ing = ingredients.find((i) => i.id === a.ingredientId);
            return (
              <tr
                key={`new-${a.ingredientId}`}
                className="border-t border-ink/10 dark:border-paper/10"
              >
                <td className="py-1.5">{ing?.name}</td>
                <td className="py-1.5 text-right">
                  <input
                    className={`${fieldClass} mt-0 inline-block w-24 text-right`}
                    inputMode="decimal"
                    aria-label={`${t('qty')}: ${ing?.name ?? ''}`}
                    value={a.qty}
                    onChange={(e) =>
                      setAdded(
                        added.map((x) =>
                          x.ingredientId === a.ingredientId ? { ...x, qty: e.target.value } : x,
                        ),
                      )
                    }
                  />{' '}
                  {ing?.unit}
                </td>
                <td className="py-1.5 pl-2 text-right">
                  <button
                    type="button"
                    className={dangerLink}
                    onClick={() => setAdded(added.filter((x) => x.ingredientId !== a.ingredientId))}
                  >
                    {t('removeLine')}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {draft ? (
        <div className="flex flex-wrap items-end gap-2 text-sm">
          <label>
            {t('addIngredient')}
            <select
              className={`${fieldClass} mt-1`}
              value={pick}
              onChange={(e) => setPick(e.target.value)}
            >
              <option value="">{t('chooseIngredient')}</option>
              {free.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.unit})
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('qty')}
            <input
              className={`${fieldClass} mt-1 w-24 text-right`}
              inputMode="decimal"
              value={pickQty}
              onChange={(e) => setPickQty(e.target.value)}
            />
          </label>
          <button
            type="button"
            className={secondary}
            disabled={!pickedIngredient || !qtyOk}
            onClick={() => {
              if (!pickedIngredient) return;
              setAdded([...added, { ingredientId: pickedIngredient.id, qty: pickQty }]);
              setPick('');
              setPickQty('');
            }}
          >
            {t('addLine')}
          </button>
        </div>
      ) : null}

      {draft ? (
        <label className="block text-sm">
          {t('note')}
          <input
            className={fieldClass}
            value={note}
            maxLength={300}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
      ) : order.note ? (
        <p className="text-sm opacity-80">{order.note}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {draft ? (
          <button
            type="button"
            className={primaryButton}
            disabled={busy || lineCount === 0}
            onClick={() =>
              run(
                `/api/orders/${order.id}`,
                'PUT',
                {
                  action: 'save',
                  note,
                  lines: [
                    ...keptLines.map((l) => ({ ingredientId: l.ingredientId, qty: qtys[l.id] })),
                    ...added,
                  ],
                },
                t('orderSaved'),
                () => onExpand(false),
              )
            }
          >
            {t('save')}
          </button>
        ) : null}
        {open && order.lines.length > 0 ? (
          <>
            <button
              type="button"
              className={secondary}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? t('copied') : t('copyMessage')}
            </button>
            {supplier?.email ? (
              <button type="button" className={secondary} onClick={writeEmail}>
                {t('writeEmail')}
              </button>
            ) : null}
            {askSent && draft ? (
              <div
                role="status"
                className="flex basis-full flex-wrap items-center gap-3 rounded-md bg-quake/10 p-3 text-sm"
              >
                <span>{t('sentQuestion')}</span>
                <button type="button" className={primaryButton} disabled={busy} onClick={markSent}>
                  {t('yesSent')}
                </button>
                <button type="button" className={secondary} onClick={() => setAskSent(false)}>
                  {t('notYet')}
                </button>
              </div>
            ) : null}
            {webmailLink ? (
              <p className="basis-full text-xs">
                {t('webmailBlocked')}{' '}
                <a
                  className="text-quake underline"
                  href={webmailLink}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t('openWebmail')}
                </a>
              </p>
            ) : null}
          </>
        ) : null}
        {draft && order.lines.length > 0 ? (
          <button type="button" className={secondary} disabled={busy} onClick={markSent}>
            {t('markSent')}
          </button>
        ) : null}
        {open && order.lines.length > 0 && !receiving ? (
          <button type="button" className={secondary} onClick={() => setReceiving(true)}>
            {t('receive')}
          </button>
        ) : null}
        {open && receiving ? (
          <button
            type="button"
            className={primaryButton}
            disabled={busy}
            onClick={() =>
              run(
                `/api/orders/${order.id}`,
                'PUT',
                {
                  action: 'receive',
                  received: order.lines.map((l) => ({ id: l.id, qty: got[l.id] })),
                },
                t('orderReceived'),
                () => onExpand(false),
              )
            }
          >
            {t('putOnStock')}
          </button>
        ) : null}
        {open ? (
          <button
            type="button"
            className={dangerLink}
            disabled={busy}
            onClick={() =>
              run(`/api/orders/${order.id}`, 'PUT', { action: 'cancel' }, t('orderCancelled'), () =>
                onExpand(false),
              )
            }
          >
            {t('cancelOrder')}
          </button>
        ) : null}
        <button type="button" className={secondary} onClick={() => onExpand(false)}>
          {t('closeOrder')}
        </button>
        {draft || order.status === 'cancelled' ? (
          <button
            type="button"
            className={dangerLink}
            disabled={busy}
            onClick={() => {
              if (window.confirm(t('confirmDelete')))
                void run(`/api/orders/${order.id}`, 'DELETE', undefined, t('orderDeleted'));
            }}
          >
            {t('deleteOrder')}
          </button>
        ) : null}
      </div>
      {receiving ? <p className="text-xs opacity-70">{t('receiveHelp')}</p> : null}
    </li>
  );
}
