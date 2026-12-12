'use client';

import { useState } from 'react';
import { AutoCheckbox, useT } from '@devquake/ui';
import {
  ACCENTS,
  ICONS,
  ICON_KEYS,
  LABEL_MAX,
  LINKS_MAX,
  THEMES,
  paletteOf,
  type Accent,
  type Icon,
  type Landing,
  type Notice,
  type LandingLink,
  type Theme,
} from '../lib/landing';
import { call, errorText, fieldClass, primaryButton } from './client';
import { Status } from './status';

const ICON_TEXT: Record<Icon, string> = {
  website: 'iconWebsite',
  instagram: 'iconInstagram',
  facebook: 'iconFacebook',
  tiktok: 'iconTiktok',
  x: 'iconX',
  youtube: 'iconYoutube',
  whatsapp: 'iconWhatsapp',
  maps: 'iconMaps',
  tripadvisor: 'iconTripadvisor',
  menu: 'iconMenu',
  delivery: 'iconDelivery',
};
const ACCENT_TEXT: Record<Accent, string> = {
  amber: 'accentAmber',
  rose: 'accentRose',
  emerald: 'accentEmerald',
  sky: 'accentSky',
  violet: 'accentViolet',
  slate: 'accentSlate',
};

/**
 * The owner's venue page: the on/off switch saves itself (rule 13); the look, the sections, the footer's
 * contact details and links are one form with its own Save.
 */
export function LandingForm({
  initial,
  url,
  notice: initialNotice,
}: {
  initial: Landing;
  url: string;
  notice: Notice;
}) {
  const t = useT('landing');
  const [on, setOn] = useState(initial.enabled);
  const [theme, setTheme] = useState<Theme>(initial.theme);
  const [accent, setAccent] = useState<Accent>(initial.accent);
  const [tagline, setTagline] = useState(initial.tagline);
  const [notice, setNotice] = useState(initialNotice.text);
  const [noticeOn, setNoticeOn] = useState(initialNotice.on);
  const [about, setAbout] = useState(initial.about);
  const [showMenu, setShowMenu] = useState(initial.showMenu);
  const [showHours, setShowHours] = useState(initial.showHours);
  const [showRating, setShowRating] = useState(initial.showRating);
  const [address, setAddress] = useState(initial.address);
  const [phone, setPhone] = useState(initial.phone);
  const [email, setEmail] = useState(initial.email);
  const [links, setLinks] = useState<LandingLink[]>(initial.links);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  const setLink = (i: number, patch: Partial<LandingLink>) =>
    setLinks((all) => all.map((l, k) => (k === i ? { ...l, ...patch } : l)));

  return (
    <div className="space-y-4">
      <AutoCheckbox
        checked={on}
        label={t('onLabel')}
        hint={t('onHint')}
        messages={{ on: t('onSaved'), off: t('offSaved'), failed: t('failed') }}
        onSave={async (next) => {
          try {
            await call('/api/venue/landing-on', 'PUT', { on: next }, t('failed'));
            setOn(next);
            return null;
          } catch (err) {
            return errorText(err, t('failed'));
          }
        }}
      />
      <p className="text-sm">
        {t('addressLabel')}:{' '}
        <a href={url} className="font-medium text-quake underline">
          {url}
        </a>
        {on ? (
          <>
            {' '}
            <a href={url} target="_blank" rel="noreferrer" className="underline">
              {t('open')}
            </a>
          </>
        ) : null}
      </p>
      <form
        className="space-y-5 rounded-lg border border-ink/10 p-4 dark:border-paper/10"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage(null);
          try {
            await call(
              '/api/venue/landing',
              'PUT',
              {
                theme,
                accent,
                tagline,
                notice,
                noticeOn,
                about,
                showMenu,
                showHours,
                showRating,
                address,
                phone,
                email,
                links,
              },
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
        <fieldset className="space-y-2">
          <legend className="font-semibold">{t('themeTitle')}</legend>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((th) => {
              const p = paletteOf(th, accent);
              return (
                <label
                  key={th}
                  className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${theme === th ? 'border-quake ring-2 ring-quake' : 'border-ink/20 dark:border-paper/20'}`}
                  style={{ background: p.bg, color: p.fg }}
                >
                  <input
                    type="radio"
                    name="theme"
                    checked={theme === th}
                    onChange={() => setTheme(th)}
                  />
                  <span>{th === 'light' ? t('themeLight') : t('themeDark')}</span>
                  <span
                    aria-hidden
                    className="h-3 w-3 rounded-full"
                    style={{ background: p.accent }}
                  />
                </label>
              );
            })}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-semibold">{t('accentTitle')}</legend>
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((a) => (
              <label
                key={a}
                className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm ${accent === a ? 'border-quake ring-2 ring-quake' : 'border-ink/20 dark:border-paper/20'}`}
              >
                <input
                  type="radio"
                  name="accent"
                  checked={accent === a}
                  onChange={() => setAccent(a)}
                />
                <span
                  aria-hidden
                  className="h-3 w-3 rounded-full"
                  style={{ background: paletteOf(theme, a).accent }}
                />
                {t(ACCENT_TEXT[a])}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-semibold">{t('noticeTitle')}</legend>
          <p className="text-sm text-ink/70 dark:text-paper/70">{t('noticeHint')}</p>
          <input
            className={fieldClass}
            value={notice}
            maxLength={300}
            aria-label={t('noticeTitle')}
            onChange={(e) => setNotice(e.target.value)}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={noticeOn}
              onChange={(e) => setNoticeOn(e.target.checked)}
            />
            {t('noticeOn')}
          </label>
        </fieldset>
        <label className="block text-sm">
          {t('taglineLabel')}
          <input
            className={fieldClass}
            value={tagline}
            maxLength={160}
            onChange={(e) => setTagline(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          {t('aboutLabel')}
          <textarea
            className={fieldClass}
            rows={4}
            value={about}
            maxLength={1200}
            onChange={(e) => setAbout(e.target.value)}
          />
        </label>
        <fieldset className="space-y-1 text-sm">
          <legend className="font-semibold">{t('sectionsTitle')}</legend>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showMenu}
              onChange={(e) => setShowMenu(e.target.checked)}
            />
            {t('showMenu')}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showHours}
              onChange={(e) => setShowHours(e.target.checked)}
            />
            {t('showHours')}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showRating}
              onChange={(e) => setShowRating(e.target.checked)}
            />
            {t('showRating')}
          </label>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-semibold">{t('contactTitle')}</legend>
          <p className="text-sm text-ink/70 dark:text-paper/70">{t('contactHint')}</p>
          <p className="text-sm text-ink/70 dark:text-paper/70">{t('logoHint')}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm">
              {t('address')}
              <input
                className={fieldClass}
                value={address}
                maxLength={200}
                onChange={(e) => setAddress(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              {t('phone')}
              <input
                className={fieldClass}
                type="tel"
                value={phone}
                maxLength={40}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              {t('email')}
              <input
                className={fieldClass}
                type="email"
                value={email}
                maxLength={120}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-semibold">{t('linksTitle')}</legend>
          <p className="text-sm text-ink/70 dark:text-paper/70">{t('linksHint')}</p>
          {links.map((l, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[9rem_1fr_1.5fr_auto] sm:items-end">
              <label className="block text-sm">
                {t('linkIcon')}
                <select
                  className={fieldClass}
                  value={l.icon}
                  onChange={(e) => setLink(i, { icon: e.target.value as Icon })}
                >
                  {ICON_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {ICONS[k]} {t(ICON_TEXT[k])}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                {t('linkLabel')}
                <input
                  className={fieldClass}
                  value={l.label}
                  maxLength={LABEL_MAX}
                  onChange={(e) => setLink(i, { label: e.target.value })}
                />
              </label>
              <label className="block text-sm">
                {t('linkUrl')}
                <input
                  className={fieldClass}
                  type="url"
                  value={l.url}
                  maxLength={300}
                  onChange={(e) => setLink(i, { url: e.target.value })}
                />
              </label>
              <button
                type="button"
                className="text-sm text-red-700 underline dark:text-red-400"
                onClick={() => setLinks((all) => all.filter((_, k) => k !== i))}
              >
                {t('removeLink')}
              </button>
            </div>
          ))}
          {links.length < LINKS_MAX ? (
            <button
              type="button"
              className="rounded-md border border-ink/20 px-3 py-1.5 text-sm dark:border-paper/20"
              onClick={() =>
                setLinks((all) => [...all, { label: '', url: 'https://', icon: 'website' }])
              }
            >
              + {t('addLink')}
            </button>
          ) : null}
        </fieldset>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={busy} className={primaryButton}>
            {t('save')}
          </button>
          <Status message={message} />
        </div>
      </form>
    </div>
  );
}
