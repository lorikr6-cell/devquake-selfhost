import type { RecipeView } from './data';

/**
 * What the native apps read of a recipe (ADR 0062, signed in with the app's device session):
 * plain JSON, the same fields the website's editor writes (POST/PUT /api/recipes). A breaking
 * change gets a new APP_FORMAT.
 */
export const APP_FORMAT = 1;

export function appRecipe(r: RecipeView) {
  return {
    id: r.ref,
    title: r.title,
    intro: r.intro,
    tips: r.tips,
    cuisine: r.cuisine,
    servings: r.servings,
    prepMin: r.prepMin,
    cookMin: r.cookMin,
    difficulty: r.difficulty,
    tags: r.declaredTags,
    allergens: r.declaredAllergens,
    equipment: r.equipment,
    ownerName: r.ownerName,
    /** The share link's code (/s/CODE), for the owner; null when not shared. */
    shareCode: r.shareCode,
    /** The public link's code (/p/CODE), for the author; null without one. */
    publicCode: r.publicCode,
    isPublic: r.isPublic,
    /** The photo's version (GET /api/recipes/:id/photo?v=, ?size=thumb for lists); null without one. */
    photo: r.photo,
    ingredients: r.ingredients.map((i) => ({
      name: i.name,
      qty: i.qty,
      unit: i.unit,
      scaling: i.scaling,
      note: i.note,
      /** The food it is, for nutrition and allergens on the website: an app sends it back unchanged. */
      foodId: i.foodId,
    })),
    steps: r.steps.map((s) => ({ text: s.text, timerSec: s.timerSec, stage: s.stage })),
  };
}
