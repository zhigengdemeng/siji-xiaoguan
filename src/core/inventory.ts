import ingredients from '../data/ingredients.json';
import { getState, persist } from './state';

export interface Ingredient {
  id: string;
  name: string;
  price: number;
  season: string;
  source: string;
  shelfDays: number;
}

export const INGREDIENTS = ingredients as Ingredient[];

export function findIngredient(id: string): Ingredient | undefined {
  return INGREDIENTS.find((item) => item.id === id);
}

export function ingredientName(id: string): string {
  return findIngredient(id)?.name ?? id;
}

/** 春 → 春季；四季 → 四季（不再加「季」） */
export function seasonLabel(season: string): string {
  return season === '四季' ? '四季' : `${season}季`;
}

export function countOf(id: string): number {
  const state = getState();
  return state.inventory.find((item) => item.id === id)?.qty ?? 0;
}

export function addItem(id: string, qty = 1): void {
  const state = getState();
  const row = state.inventory.find((item) => item.id === id);
  if (row) {
    row.qty += qty;
  } else {
    state.inventory.push({ id, qty, fresh: 100 });
  }
  persist();
}

export function removeItem(id: string, qty = 1): boolean {
  const state = getState();
  const row = state.inventory.find((item) => item.id === id);
  if (!row || row.qty < qty) return false;
  row.qty -= qty;
  if (row.qty <= 0) {
    state.inventory = state.inventory.filter((item) => item.id !== id);
  }
  persist();
  return true;
}

/** 背包里有几「种」东西，HUD 用 */
export function kindsOf(): number {
  return getState().inventory.length;
}

/** 按 ID 排序的背包快照，UI 用 */
export function inventoryList(): Array<{
  id: string;
  name: string;
  count: number;
  season: string;
  shelfDays: number;
}> {
  return getState()
    .inventory.filter((item) => item.qty > 0)
    .map((item) => {
      const meta = findIngredient(item.id);
      return {
        id: item.id,
        name: meta?.name ?? item.id,
        count: item.qty,
        season: meta?.season ?? '—',
        shelfDays: meta?.shelfDays ?? 0,
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}
