import { api } from '../lib/api';
import { APP_FORMAT, appRecipe } from '../lib/app-view';
import { favouriteRefs, ownRecipes } from '../lib/data';

// GET /api/app/state: for the native apps (signed in with the app's device session): the member's
// own recipes, the shared ones they opened and their favourites. Writes use the website's own
// API: POST/PUT/DELETE /api/recipes, POST /api/copy, /api/recipes/:id/share, /public-link and
// POST /api/favourites.
export const GET = api(async ({ db, user }) => {
  const [mine, shared, favourites] = await Promise.all([
    ownRecipes(db, user.id, 'mine'),
    ownRecipes(db, user.id, 'shared'),
    favouriteRefs(db, user.id),
  ]);
  return {
    format: APP_FORMAT,
    recipes: mine.map(appRecipe),
    shared: shared.map(appRecipe),
    favourites,
  };
});
