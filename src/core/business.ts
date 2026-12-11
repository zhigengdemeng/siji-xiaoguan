import { emit } from '../bridge';
import { TABLES, tableName } from '../config/restaurantLayout';
import recipes from '../data/recipes.json';
import staff from '../data/staff.json';
import { countOf, removeItem } from './inventory';
import { getState, persist, type GameState } from './state';
import { nextDay } from './time';

export const MENU = recipes.filter((recipe) => !recipe.locked);
export const STAFF = staff;
export type Recipe = (typeof MENU)[number];
export type Staffer = (typeof STAFF)[number];

type StaffRole = {
  id: string;
  label: string;
  area: string;
  hint: string;
  unlocked: (state: GameState) => boolean;
};

export const STAFF_ROLES: StaffRole[] = [
  {
    id: 'server', label: '服务员', area: '前厅', hint: '为第一桌客人结账后开放。',
    unlocked: ({ flags, business }) => !!(flags.first_service_paid || flags.old_menu_seen || business.served > 0),
  },
  {
    id: 'cook', label: '厨师', area: '后厨', hint: '打烊时听到旧菜单的线索，次日开放。',
    unlocked: ({ flags }) => !!flags.old_menu_seen,
  },
  {
    id: 'helper', label: '杂工', area: '后院', hint: '后院开放并完成第一次收获后开放。',
    unlocked: ({ flags }) => !!flags.first_harvest,
  },
];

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

export function kitchenProgress(): string {
  const { phase, order } = getState().business;
  if (phase === 'ready') return '开门营业后开始接单';
  if (phase === 'closed') return '今天已打烊';
  const recipe = dish();
  if (!order || !recipe) return '暂无订单';
  if (order.step === 'cooked') return `已出锅 · 去${tableName(order.table)}上菜`;
  if (order.step === 'served') return '已上菜 · 去柜台收款';
  return requirements(recipe).some(({ id, qty }) => countOf(id) < qty)
    ? `缺食材 · ${recipe.name}` : `备料齐全 · ${recipe.name}`;
}

export function seatGuest(): boolean {
  const { business, day } = getState();
  if (business.phase !== 'open' || business.order) return false;
  const recipe = MENU.find((item) => requirements(item).every(({ id, qty }) => countOf(id) >= qty));
  if (!recipe) {
    emit('business-reminder', { kind: 'lowIngredients', text: '食材不足，暂时无法接新订单。', tone: 'warn' });
    return false;
  }
  const table = TABLES[(day - 1 + business.served) % TABLES.length];
  business.order = { recipeId: recipe.id, table: table.id, step: 'ordered' };
  changes();
  emit('business-reminder', { kind: 'newOrder', text: `${table.label}点了${recipe.name}。` });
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
  emit('business-reminder', { kind: 'cookingDone', text: `做好了，去${tableName(business.order.table)}上菜。`, tone: 'good' });
  return true;
}

export function serve(table: string): boolean {
  const { business } = getState();
  if (business.phase !== 'open' || business.order?.table !== table || business.order.step !== 'cooked') return false;
  business.order.step = 'served';
  changes();
  emit('business-reminder', { kind: 'served', text: '上菜了，去柜台收款。', tone: 'good' });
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
  state.flags.first_service_paid = true;
  state.business.order = null;
  if (!seatNext || !seatGuest()) changes();
  return true;
}

export function hire(id: string): boolean {
  const candidate = STAFF.find((person) => person.id === id);
  const state = getState();
  if (!candidate || state.business.phase === 'closed' || state.business.staff.includes(id) || state.gold < candidate.fee) return false;
  if (!STAFF_ROLES.find((role) => role.id === candidate.roleId)?.unlocked(state)) return false;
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
