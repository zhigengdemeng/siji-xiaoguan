import gameConfig from '../config/game.json';
import type { TableId } from '../config/restaurantLayout';
import { seasonInfo, type Season } from './seasons';

export type Gender = 'female' | 'male' | 'none';

export interface Profile {
  name: string;
  gender: Gender;
  skillId: string;
}

export interface InventoryItem {
  id: string;
  qty: number;
  fresh: number;
}

export interface ServiceOrder {
  recipeId: string;
  table: TableId;
  step: 'ordered' | 'cooked' | 'served';
}

export interface BusinessState {
  phase: 'ready' | 'open' | 'closed';
  order: ServiceOrder | null;
  served: number;
  sales: number;
  hireCosts: number;
  staff: string[];
}

function newBusiness(): BusinessState {
  return { phase: 'ready', order: null, served: 0, sales: 0, hireCosts: 0, staff: [] };
}

export interface GameState {
  version: 1;
  profile: Profile;
  season: Season;
  day: number;
  minutes: number;
  gold: number;
  inventory: InventoryItem[];
  interactions: number;
  flags: Record<string, boolean>;
  business: BusinessState;
}

const SAVE_KEY = 'restaurant-rpg:save:v1';

let current: GameState | null = null;

export function createState(profile: Profile, season: Season = 'spring'): GameState {
  return {
    version: 1,
    profile,
    season,
    day: gameConfig.startDay,
    minutes: gameConfig.dayStartMinute,
    gold: gameConfig.startGold,
    inventory: gameConfig.startInventory.map((item) => ({ ...item })),
    interactions: 0,
    flags: {},
    business: newBusiness(),
  };
}

export function getState(): GameState {
  if (!current) throw new Error('游戏状态还没初始化：先调用 setState');
  return current;
}

export function hasState(): boolean {
  return current !== null;
}

export function setState(next: GameState): void {
  current = next;
  persist();
}

export function persist(): void {
  if (!current) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(current));
  } catch {
    /* 隐私模式下写不进去，忽略即可 */
  }
}

export function loadSave(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (parsed?.version !== 1) return null;
    parsed.business ??= newBusiness();
    parsed.season = seasonInfo(parsed.season).id;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* 忽略 */
  }
  current = null;
}
