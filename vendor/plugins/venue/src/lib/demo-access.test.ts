import { describe, expect, it, vi } from 'vitest';
import { closedDemo } from './demo-access';

const CODE = 'abcdefghjk';

vi.mock('./data', () => ({
  venuesOfOwner: async (_db: unknown, userId: number) => ({
    own: null,
    demo: userId === 1 ? { id: 7 } : { id: 8 },
  }),
}));
vi.mock('./floor', () => ({
  tableByCode: async (_db: unknown, code: string) => (code === CODE ? { venueId: 7 } : null),
}));

const db = {} as never;
const demo = { id: 7, isDemo: true };
const nobody = { user: null };
const user = (id: number) => ({ user: { id } as never });

describe('a demo venue reached by its name', () => {
  it('leaves a real venue open to everyone', async () => {
    expect(await closedDemo(db, nobody, { id: 7, isDemo: false })).toBe(false);
  });

  it('is closed to strangers and to other members', async () => {
    expect(await closedDemo(db, nobody, demo)).toBe(true);
    expect(await closedDemo(db, user(2), demo)).toBe(true);
    expect(await closedDemo(db, nobody, demo, 'ZZZZZZZZZZ')).toBe(true);
    expect(await closedDemo(db, nobody, demo, "' OR 1=1")).toBe(true);
  });

  it('is open to its owner and to someone with the code of one of its tables', async () => {
    expect(await closedDemo(db, user(1), demo)).toBe(false);
    expect(await closedDemo(db, nobody, demo, CODE)).toBe(false);
    expect(await closedDemo(db, nobody, { id: 9, isDemo: true }, CODE)).toBe(true);
  });
});
