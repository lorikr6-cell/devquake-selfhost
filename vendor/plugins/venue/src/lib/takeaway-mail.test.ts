import { describe, expect, it } from 'vitest';
import { LOCALES } from '@devquake/ui';
import { translator } from '../i18n';
import { answerEmail, guestEmail, orderEmail } from './takeaway-mail';

describe('guestEmail', () => {
  it('is optional, trimmed and checked', () => {
    expect(guestEmail(undefined)).toBeNull();
    expect(guestEmail('  ')).toBeNull();
    expect(guestEmail(' ann@example.com ')).toBe('ann@example.com');
    for (const bad of ['ann', 'ann@host', 'a b@example.com', 'a@x.com,b@x.com', 7])
      expect(guestEmail(bad)).toBeUndefined();
  });
});

describe('orderEmail', () => {
  it('keeps within the host limits and carries no web address, in every language', () => {
    for (const locale of LOCALES) {
      const t = translator(locale, 'takeaway');
      const mail = orderEmail(t, {
        venue: 'Café http://spam.example '.repeat(10),
        number: '042917',
        lines: Array.from({ length: 30 }, () => ({ qty: 2, name: 'www.spam.example Espresso' })),
        total: '2960 HUF',
        payFirst: false,
        willAnswer: true,
      });
      expect(mail.paragraphs).toHaveLength(4);
      const texts = [mail.subject, mail.heading, ...mail.paragraphs, mail.footer];
      expect(texts.join(' ')).not.toMatch(/https?:\/\/|www\./);
      expect(mail.subject.length).toBeLessThanOrEqual(120);
      expect(mail.paragraphs.every((p) => p.length > 0 && p.length <= 600)).toBe(true);
      expect(mail.footer.length).toBeLessThanOrEqual(300);
      expect(mail.heading).toContain('042917');
      expect(t('mailButton').length).toBeLessThanOrEqual(40);
    }
  });
});

describe('answerEmail', () => {
  it('fits the host limits for every answer and language, without web addresses', () => {
    for (const locale of LOCALES) {
      const t = translator(locale, 'takeaway');
      for (const answer of ['accepted', 'refused', 'cancelled'] as const) {
        const mail = answerEmail(t, {
          venue: 'Café www.spam.example',
          number: '042917',
          answer,
          readyAt: answer === 'accepted' ? '18:40' : null,
          reason: answer === 'cancelled' ? `http://spam.example ${'x'.repeat(900)}` : null,
          moneyBack: answer !== 'accepted',
        });
        const texts = [mail.subject, mail.heading, ...mail.paragraphs, mail.footer];
        expect(texts.join(' ')).not.toMatch(/https?:\/\/|www\./);
        expect(mail.paragraphs.length).toBeGreaterThan(0);
        expect(mail.paragraphs.length).toBeLessThanOrEqual(4);
        expect(mail.paragraphs.every((p) => p.length > 0 && p.length <= 600)).toBe(true);
        expect(mail.subject.length).toBeLessThanOrEqual(120);
        expect(mail.heading.length).toBeLessThanOrEqual(120);
      }
    }
  });
});
