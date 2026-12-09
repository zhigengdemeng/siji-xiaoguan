import { emit } from '../bridge';
import { TABLES } from '../config/restaurantLayout';
import recipes from '../data/recipes.json';
import staff from '../data/staff.json';
import { countOf, removeItem } from './inventory';
import { getState, persist } from './state';
import { nextDay } from './time';

export const MENU = recipes.filter((recipe) => !recipe.locked);
export const STAFF = staff;
export type Recipe = (typeof MENU)[number];

export function changes(): void {
  persist();
  emit('hud', { reason: 'business' });
}

export function requirements(recipe: Recipe): Recipe['inputs'] {
  const reduced = getState().business.staff.includes('azu') ? recipe.inputs.findIndex((item) => item.qty > 1) : -1;
  return recipe.inputs.map((item, index) => ({ ...item, qty: item.qty - Number(index === reduced) }));
}

export function dish(): Recipe | undefined {
  return MENU.find((recipe) => recipe.id === getState().business.order?.recipeId);
}

export function seatGuest(): boolean {
  const { business, day } = getState();
  if (business.phase !== 'open' || business.order) return false;
  const recipe = MENU.find((item) => requirements(item).every(({ id, qty }) => countOf(id) >= qty));
  if (!recipe) return false;
  const table = TABLES[(day - 1 + business.served) % TABLES.length];
  business.order = { recipeId: recipe.id, table: table.id, step: 'ordered' };
  changes();
  return true;
}

export function openShift(): void {
  const { business } = getState();
  if (business.phase !== 'ready') return;
  business.phase = 'open';
  if (!seatGuest()) changes();
}

export function cook(): boolean {
  const { business } = getState();
  const recipe = dish();
  if (business.phase !== 'open' || business.order?.step !== 'ordered' || !recipe) return false;
  const inputs = requirements(recipe);
  if (inputs.some(({ id, qty }) => countOf(id) < qty)) return false;
  inputs.forEach(({ id, qty }) => removeItem(id, qty));
  business.order.step = 'cooked';
  changes();
  return true;
}

export function serve(table: string): boolean {
  const { business } = getState();
  if (business.phase !== 'open' || business.order?.table !== table || business.order.step !== 'cooked') return false;
  business.order.step = 'served';
  changes();
  return true;
}

export function collectPayment(seatNext = true): boolean {
  const state = getState();
  const recipe = dish();
  if (state.business.phase !== 'open' || state.business.order?.step !== 'served' || !recipe) return false;
  const payment = recipe.price + (state.business.staff.includes('aman') ? 3 : 0);
  state.gold += payment;
  state.business.sales += payment;
  state.business.served += 1;
  state.business.order = null;
  if (!seatNext || !seatGuest()) changes();
  return true;
}

export function hire(id: string): boolean {
  const candidate = STAFF.find((person) => person.id === id);
  const state = getState();
  if (!candidate || state.business.phase === 'closed' || state.business.staff.includes(id) || state.gold < candidate.fee) return false;
  state.gold -= candidate.fee;
  state.business.hireCosts += candidate.fee;
  state.business.staff.push(id);
  if (!seatGuest()) changes();
  return true;
}

export function closeShift(): void {
  const { business } = getState();
  if (business.phase === 'closed') return;
  collectPayment(false);
  business.phase = 'closed';
  business.order = null;
  changes();
}

export function beginNextDay(): void {
  const state = getState();
  if (state.business.phase !== 'closed') return;
  if (state.business.served > 0) state.flags.old_menu_seen = true;
  nextDay(state);
  Object.assign(state.business, { phase: 'ready', order: null, served: 0, sales: 0, hireCosts: 0 });
  changes();
}
