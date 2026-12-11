import type { PluginApiHandler } from '@devquake/plugin-sdk';
import { floorApi, type FloorScope } from './floor-api';
import { HttpError } from './http';

export interface ManagerScope extends FloorScope {
  /** Who is acting (the owner, or the manager on a tablet): only the name is known on a tablet. */
  user: { displayName: string };
}

/**
 * An API for the owner and the managers on an enabled tablet (stock, suppliers, purchase orders): the floor's
 * checks (the owner's browser or the tablet cookie, the Origin on writes) plus the role: waiters, kitchen and
 * bar are refused (`notManager`). These are key routes, so the checks live here, not in the host.
 */
export function managerApi(fn: (scope: ManagerScope) => Promise<unknown>): PluginApiHandler {
  return floorApi(async (scope) => {
    if (scope.actor.role !== 'owner' && scope.actor.role !== 'manager')
      throw new HttpError(403, 'notManager');
    return fn({ ...scope, user: { displayName: scope.actor.name } });
  });
}
