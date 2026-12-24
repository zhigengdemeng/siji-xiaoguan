import { gain, rank } from '../core/mastery';
import { guest, guestCount } from './guestTaste';
import { emit } from '../bridge';
import { TABLES, tableName, type PassId } from '../config/restaurantLayout';
import recipes from '../data/recipes.json';
import staff from '../data/staff.json';
import { countOf, removeItem } from './inventory';
import { getState, persist, type GameState, type ServiceOrder } from './state';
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
    id: 'helper', label: '采买', area: '后院', hint: '第二天开放，聘用后从次日清晨开始补货。',
    unlocked: ({ flags, day }) => day > 1 || !!flags.first_harvest,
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

export function orders(): ServiceOrder[] {
  const { order, waiting, third } = getState().business;
  return [order, waiting, third].filter((ticket): ticket is ServiceOrder => !!ticket)
    .sort((a, b) => (a.guestIndex ?? 0) - (b.guestIndex ?? 0));
}

// Keep the selected order in the original save slot without changing arrival order.
function assignTickets(tickets: ServiceOrder[], selected = tickets[0]) {
  const { business } = getState();
  business.order = selected ?? null;
  [business.waiting, business.third] = tickets.filter(ticket => ticket !== selected);
}

export function selectOrder(table: string): boolean {
  const tickets = orders();
  const target = tickets.find(ticket => ticket.table === table);
  if (!target) return false;
  if (getState().business.order !== target) {
    assignTickets(tickets, target);
    changes();
  }
  return true;
}

export function dish(order = getState().business.order): Recipe | undefined {
  return MENU.find(recipe => recipe.id === order?.recipeId);
}

// The restaurant clock pauses with menus. Older saves without a timestamp can settle immediately.
export function mealProgress(order: ServiceOrder): number {
  if (order.servedAt === undefined) return 1;
  return Math.min(1, Math.max(0, (getState().minutes - order.servedAt) / 30));
}

export function isDining(order = getState().business.order): boolean {
  return order?.step === 'served' && mealProgress(order) < 1;
}

export function readyToPay(order: ServiceOrder): boolean {
  return order.step === 'served' && !isDining(order);
}

export function kitchenProgress(order = getState().business.order): string {
  const { phase } = getState().business;
  if (phase === 'ready') return '开门营业后开始接单';
  if (phase === 'closed') return '今天已打烊';
  const recipe = dish(order);
  if (!order || !recipe) return '暂无订单';
  if (order.pass && getState().business.staff.includes('aman')) return '阿满正在送餐';
  if (order.pass) return order.pass === 'pass_left' ? '去左出餐台取菜' : '去右出餐台取菜';
  if (order.step === 'cooked') return `已出锅 · 去${tableName(order.table)}上菜`;
  if (order.step === 'served') return isDining(order) ? '客人用餐中' : '已上菜 · 去柜台收款';
  return requirements(recipe).some(({ id, qty }) => countOf(id) < qty)
    ? `缺食材 · ${recipe.name}` : `备料齐全 · ${recipe.name}`;
}

export function seatGuest(): boolean {
  const { business, day } = getState();
  if (business.phase !== 'open') return false;
  const tickets = orders();
  const before = tickets.length;
  const reserved = new Map<string, number>();
  function reserve(recipe?: Recipe) {
    if (!recipe) return;
    for (const {id, qty} of requirements(recipe)) reserved.set(id, (reserved.get(id) ?? 0) + qty);
  }
  for (const ticket of tickets) if (ticket.step === 'ordered') reserve(dish(ticket));
  let index = Math.max(day - 1 + business.served + before, ...tickets.map(t => (t.guestIndex ?? 0) + 1));
  while (tickets.length < 3) {
    const available = MENU.filter(item => requirements(item).every(({id, qty}) =>
      countOf(id) >= qty + (reserved.get(id) ?? 0)));
    const recipe = available.find(item => !tickets.some(t => t.recipeId === item.id)) ?? available[0];
    if (!recipe) break;
    while (tickets.some(t => (t.guestIndex ?? 0) % guestCount === index % guestCount)) index++;
    let seat = index % TABLES.length;
    while (tickets.some(t => t.table === TABLES[seat].id)) seat = (seat + 1) % TABLES.length;
    tickets.push({ recipeId: recipe.id, table: TABLES[seat].id, step: 'ordered', guestIndex: index++ });
    reserve(recipe);
  }
  if (!tickets.length) emit('business-reminder', { kind: 'lowIngredients', text: '食材不足，暂时无法接新订单。', tone: 'warn' });
  if (before === tickets.length) return false;
  assignTickets(tickets, business.order ?? tickets[0]);
  changes();
  const text = tickets.slice(before).map(ticket => tableName(ticket.table) + ' · ' + dish(ticket)!.name).join('　');
  emit('business-reminder', { kind: 'newOrder', text });
  return true;
}

export function canPlace(pass?: PassId): boolean {
  return !orders().some(ticket => ticket.step === 'cooked' && ticket.pass === pass);
}

export function openShift(): void {
  const { business } = getState();
  if (business.phase !== 'ready') return;
  business.phase = 'open';
  if (!seatGuest()) changes();
}

export function cook(result?: ServiceOrder['result'], pass?: PassId): boolean {
  const { business } = getState();
  const recipe = dish();
  if (business.phase !== 'open' || business.order?.step !== 'ordered' || !recipe || !canPlace(pass)) return false;
  const inputs = requirements(recipe);
  if (inputs.some(({ id, qty }) => countOf(id) < qty)) return false;
  inputs.forEach(({ id, qty }) => removeItem(id, qty));
  if(result){
    result={...result,tip:result.tip+rank(getState(),'cooking')};
    gain(getState(),'cooking');
  }
  business.order.result = result;
  business.order.step = 'cooked';
  if (pass) business.order.pass = pass;
  changes();
  emit('business-reminder', { kind: 'cookingDone', text: `${result ? (result.perfect ? "招牌手艺！" : "手作完成") + " · 小费 +" + result.tip + "，" : "做好了，"}${pass ? kitchenProgress() : `去${tableName(business.order.table)}上菜`}。`, tone: 'good' });
  return true;
}

export function usePass(id: PassId): boolean {
  const { business } = getState();
  if (business.phase !== 'open') return false;
  const tickets = orders();
  const carried = tickets.find(t => t.step === 'cooked' && !t.pass);
  const placed = tickets.find(t => t.step === 'cooked' && t.pass === id);
  if (placed && !carried && !business.staff.includes('aman')) {
    delete placed.pass;
    assignTickets(tickets, placed);
  } else if (carried && !placed) {
    carried.pass = id;
    assignTickets(tickets, carried);
  } else return false;
  changes();
  return true;
}

export function serve(table: string, byStaff = false): boolean {
  const { business } = getState();
  const order = orders().find(t => t.table === table);
  if (business.phase !== 'open' || order?.step !== 'cooked' || !!order.pass !== byStaff) return false;
  if (byStaff && !business.staff.includes('aman')) return false;
  delete order.pass;
  order.step = 'served';
  order.servedAt = getState().minutes;
  changes();
  if (order.result) emit('toast', { text: guest(order).name + '：' + guest(order).reply, tone: 'good' });
  else if (!byStaff) emit('business-reminder', { kind: 'served', text: '菜已上桌，客人正在用餐。', tone: 'good' });
  return true;
}

function settle(order: ServiceOrder) {
  const state = getState();
  const recipe = dish(order);
  if (!recipe) return false;
  const { staff } = state.business;
  const payment = recipe.price + (order.result?.tip ?? 0)
    + (staff.includes('aman') ? 3 : 0)
    + (staff.includes('tang') && order.result?.matched ? 5 : 0)
    + (staff.includes('he') && order.result?.perfect ? 8 : 0);
  state.gold += payment;
  state.business.sales += payment;
  if (order.result?.matched) state.flags['favorite_' + guest(order).id] = true;
  state.business.served += 1;
  gain(state,'trade');
  state.flags.first_service_paid = true;
  return true;
}

export function collectPayment(seatNext = true): boolean {
  const { phase, order } = getState().business;
  if (phase !== 'open' || order?.step !== 'served' || (seatNext && isDining(order))) return false;
  if (!settle(order)) return false;
  assignTickets(orders().filter(ticket => ticket !== order));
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
  for (const ticket of orders()) if (ticket.step === 'served') settle(ticket);
  business.phase = 'closed';
  assignTickets([]);
  changes();
}

export function beginNextDay(): void {
  const state = getState();
  if (state.business.phase !== 'closed') return;
  if (state.business.served > 0) state.flags.old_menu_seen = true;
  nextDay(state);
  for (const id of state.business.staff) {
    const item = dailySupply(id, state.season);
    if (!item) continue;
    const held = state.inventory.find(row => row.id === item);
    if (held) held.qty++;
    else state.inventory.push({ id: item, qty: 1, fresh: 100 });
  }
  Object.assign(state.business, { phase: 'ready', order: null, served: 0, sales: 0, hireCosts: 0 });
  changes();
}

export function dailySupply(id: string, season: GameState['season']) {
  if (id === 'mai') return 'flour';
  if (id === 'lin') return { spring: 'mushroom', summer: 'berry', autumn: 'apple', winter: 'potato' }[season];
}
