import { describe, expect, it } from 'vitest';
import { appRecipe, APP_FORMAT } from './app-view';
import type { RecipeView } from './data';

const view = {
  ref: '12',
  library: false,
  icon: '🍲',
  ownerId: 3,
  ownerName: 'Ana',
  title: 'Soup',
  intro: null,
  tips: 'Salt late',
  cuisine: 'Romanian',
  servings: 4,
  prepMin: 10,
  cookMin: 30,
  difficulty: 'easy',
  declaredTags: ['vegan'],
  declaredAllergens: ['celery'],
  ingredients: [
    { name: 'carrot', qty: 2, unit: 'pcs', foodId: 'carrot', scaling: 'whole', note: 'diced' },
  ],
  steps: [{ text: 'Boil', timerSec: 600, stage: 'cook', uses: [0] }],
  photo: 2,
  shareCode: 'ABC123',
  publicCode: null,
  isPublic: false,
  equipment: null,
  recommendations: 0,
} as unknown as RecipeView;

describe('the native apps’ view of a recipe', () => {
  it('keeps what the editor writes and leaves internals out', () => {
    expect(APP_FORMAT).toBe(1);
    const r = appRecipe(view);
    expect(r).toMatchObject({
      id: '12',
      title: 'Soup',
      servings: 4,
      shareCode: 'ABC123',
      publicCode: null,
      photo: 2,
    });
    expect(r.ingredients[0]).toEqual({
      name: 'carrot',
      qty: 2,
      unit: 'pcs',
      scaling: 'whole',
      note: 'diced',
      foodId: 'carrot',
    });
    expect(r.steps[0]).toEqual({ text: 'Boil', timerSec: 600, stage: 'cook' });
    // No step usage or owner id leave the server; the photo is only a version to fetch it by.
    expect(JSON.stringify(r)).not.toMatch(/uses|ownerId/);
  });
});
