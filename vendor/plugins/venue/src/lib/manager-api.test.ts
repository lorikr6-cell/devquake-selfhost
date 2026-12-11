import { describe, expect, it, vi } from 'vitest';

// The floor's own checks (cookie, Origin) are tested with the floor; here only the role gate.
vi.mock('./floor-api', () => ({ floorApi: (fn: unknown) => fn }));
import { managerApi } from './manager-api';

const run = (role: string) =>
  (managerApi(async ({ user }) => user.displayName) as unknown as (s: unknown) => Promise<unknown>)(
    {
      actor: { name: 'Ana', role },
    },
  );

describe('managerApi', () => {
  it('lets the owner and managers in, with their name', async () => {
    expect(await run('owner')).toBe('Ana');
    expect(await run('manager')).toBe('Ana');
  });
  it('refuses waiters, kitchen and bar', async () => {
    for (const role of ['waiter', 'kitchen', 'bar'])
      await expect(run(role)).rejects.toMatchObject({ status: 403, key: 'notManager' });
  });
});
