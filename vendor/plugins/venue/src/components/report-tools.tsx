'use client';

import { useState } from 'react';
import { useT } from '@devquake/ui';
import { csvCell } from '../lib/clock';
import { call, errorText, fieldClass } from './client';
import { PrintButton } from './print-button';

/** A table of a report: a title, the column names and the rows. */
export type ExportTable = { title: string; rows: (string | number)[][] };

/** Export (the tables shown, as one CSV file made in the browser) and print. */
export function ReportTools({ filename, tables }: { filename: string; tables: ExportTable[] }) {
  const t = useT('rep');
  function download() {
    const text = tables
      .map((table) =>
        [[table.title], ...table.rows].map((r) => r.map(csvCell).join(',')).join('\r\n'),
      )
      .join('\r\n\r\n');
    // The leading mark makes spreadsheets read the accents as UTF-8.
    const url = URL.createObjectURL(new Blob([`﻿${text}\r\n`], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="flex items-center gap-2 print:hidden">
      <button
        type="button"
        onClick={download}
        className="h-10 rounded-md border border-ink/20 bg-white px-4 text-sm hover:bg-ink/5 dark:border-paper/20 dark:bg-zinc-900 dark:hover:bg-paper/10"
      >
        {t('export')}
      </button>
      <PrintButton label={t('print')} />
    </div>
  );
}

/** The price of one kilogram, litre or piece of an ingredient, saved with its own button. */
export function PriceForm({ id, initial, label }: { id: number; initial: string; label: string }) {
  const t = useT('rep');
  const [price, setPrice] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex items-center justify-end gap-2 print:hidden"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage(null);
        try {
          await call(`/api/venue/stock-price/${id}`, 'PUT', { price }, t('failed'));
          setSaved(price);
          setMessage(t('saved'));
          window.location.reload();
        } catch (err) {
          setMessage(errorText(err, t('failed')));
          setBusy(false);
        }
      }}
    >
      <input
        inputMode="decimal"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        aria-label={label}
        title={label}
        className={`${fieldClass} mt-0 w-24 text-right`}
      />
      <button
        type="submit"
        disabled={busy || price === saved}
        className="rounded-md bg-quake px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
      >
        {t('save')}
      </button>
      {message ? <span className="text-xs">{message}</span> : null}
    </form>
  );
}
