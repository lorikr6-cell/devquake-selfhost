'use client';

import { useRef, useState, type ReactNode } from 'react';
import { CloseIcon, useT } from '@devquake/ui';

const iconButton =
  'grid size-9 shrink-0 place-items-center rounded-full hover:bg-ink/10 dark:hover:bg-paper/15';

/**
 * The "?" in the corner of the card payments settings: the steps to set up a Stripe test account, in a dialog
 * with its close button top right (Escape and a tap outside close it too). Nothing is sent or stored.
 */
export function StripeHelp({ webhookUrl }: { webhookUrl: string }) {
  const t = useT('cardpay');
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);

  function link(href: string, text: string) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className="underline">
        {text} ↗
      </a>
    );
  }

  const sections: { title: string; steps: ReactNode[] }[] = [
    {
      title: t('helpAccountTitle'),
      steps: [
        <>
          {t('helpAccount1')} {link('https://dashboard.stripe.com/register', t('helpLinkAccount'))}
        </>,
        t('helpAccount2'),
        t('helpAccount3'),
      ],
    },
    {
      title: t('helpKeyTitle'),
      steps: [
        <>
          {t('helpKey1')} {link('https://dashboard.stripe.com/test/apikeys', t('helpLinkKeys'))}
        </>,
        t('helpKey2'),
        t('helpKey3'),
      ],
    },
    {
      title: t('helpHookTitle'),
      steps: [
        <>
          {t('helpHook1')} {link('https://dashboard.stripe.com/test/webhooks', t('helpLinkHooks'))}
        </>,
        t('helpHook2'),
        <>
          {t('helpHook3')}
          <code className="mt-1 block break-all select-all rounded-md bg-ink/5 p-2 dark:bg-paper/10">
            {webhookUrl}
          </code>
          <button
            type="button"
            className="mt-1 underline"
            onClick={() => {
              void navigator.clipboard?.writeText(webhookUrl).then(() => setCopied(true));
            }}
          >
            {copied ? t('copied') : t('helpCopyAddress')}
          </button>
        </>,
        t('helpHook4'),
      ],
    },
    { title: t('helpPasteTitle'), steps: [t('helpPaste1'), t('helpPaste2')] },
    {
      title: t('helpTryTitle'),
      steps: [t('helpTry1'), t('helpTry2'), t('helpTry3'), t('helpWallets')],
    },
    { title: t('helpFailTitle'), steps: [t('helpFail1'), t('helpFail2')] },
    { title: t('helpLiveTitle'), steps: [t('helpLive1'), t('helpLive2')] },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setCopied(false);
          dialog.current?.showModal();
        }}
        aria-label={t('helpOpen')}
        title={t('helpOpen')}
        className="grid size-8 shrink-0 place-items-center rounded-full border border-ink/20 font-bold hover:border-quake hover:text-quake dark:border-paper/25"
      >
        ?
      </button>
      <dialog
        ref={dialog}
        aria-label={t('helpTitle')}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        className="m-auto max-h-[85vh] w-[36rem] max-w-[92vw] rounded-xl bg-paper p-0 text-ink shadow-2xl backdrop:bg-ink/60 dark:bg-ink dark:text-paper"
      >
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-3 dark:border-paper/10">
          <h2 className="font-display text-lg font-bold">{t('helpTitle')}</h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label={t('helpClose')}
            title={t('helpClose')}
            className={iconButton}
          >
            <CloseIcon size={20} />
          </button>
        </div>
        <div className="max-h-[70vh] space-y-4 overflow-y-auto px-5 py-4 text-sm">
          <p>{t('helpIntro')}</p>
          {sections.map((section, i) => (
            <section key={section.title}>
              <h3 className="font-semibold">
                {i + 1}. {section.title}
              </h3>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {section.steps.map((step, n) => (
                  <li key={n}>{step}</li>
                ))}
              </ul>
            </section>
          ))}
          <p className="rounded-md bg-amber-50 p-2 dark:bg-amber-950/30">{t('helpSecret')}</p>
        </div>
      </dialog>
    </>
  );
}
