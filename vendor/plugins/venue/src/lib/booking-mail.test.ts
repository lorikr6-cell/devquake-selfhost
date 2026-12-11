import { describe, expect, it } from 'vitest';
import { answerEmail, fill, mailTextInput, safeVar, type MailVars } from './booking-mail';

const vars: MailVars = {
  name: 'Ana',
  day: 'Friday, 5 January 2027',
  time: '19:00',
  party: '4 guests',
  venue: 'Café Lumen',
};
const t = (key: string, p: Record<string, string | number> = {}) =>
  `${key}:${Object.values(p).join('|')}`;

describe('mailTextInput', () => {
  it('empty means the default', () => {
    expect(mailTextInput('')).toBeNull();
    expect(mailTextInput('  \n ')).toBeNull();
    expect(mailTextInput(undefined)).toBeNull();
  });
  it('keeps a good text, trimmed', () => {
    expect(mailTextInput('  Hello {name}!  ')).toBe('Hello {name}!');
  });
  it('refuses web addresses, too many paragraphs and long texts', () => {
    expect(mailTextInput('see https://example.com')).toBeUndefined();
    expect(mailTextInput('see www.example.com')).toBeUndefined();
    expect(mailTextInput('a\nb\nc\nd\ne')).toBeUndefined();
    expect(mailTextInput('x'.repeat(601))).toBeUndefined();
    expect(mailTextInput(5)).toBeUndefined();
  });
});

describe('safeVar and fill', () => {
  it('strips web addresses from a guest’s name', () => {
    expect(safeVar('Ana www.evil.example')).toBe('Ana');
    expect(safeVar('http://x.example Bob')).toBe('Bob');
  });
  it('fills the placeholders and leaves unknown ones', () => {
    expect(fill('Hi {name}, {time} {other}', vars)).toBe('Hi Ana, 19:00 {other}');
  });
});

describe('answerEmail', () => {
  it('uses the default texts when the owner wrote none', () => {
    const e = answerEmail('declined', t, vars, null);
    expect(e.subject).toContain('mailDeclinedSubject');
    expect(e.paragraphs).toHaveLength(1);
    expect(e.paragraphs[0]).toContain('mailDeclinedBody');
  });
  it('uses the owner’s text, one paragraph per line', () => {
    const e = answerEmail('accepted', t, vars, 'Hello {name}!\nSee you at {time}.');
    expect(e.paragraphs).toEqual(['Hello Ana!', 'See you at 19:00.']);
  });
  it('never lets a web address into the texts', () => {
    const e = answerEmail('accepted', t, { ...vars, name: 'www.evil.example' }, 'Hi {name}');
    expect(e.paragraphs.join(' ')).not.toMatch(/www\./);
  });
});
