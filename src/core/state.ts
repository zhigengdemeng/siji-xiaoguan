import { restoreAngling } from './fishing';
import gameConfig from '../config/game.json';
import type { TableId } from '../config/restaurantLayout';
import { seasonInfo, type Season } from './seasons';

export type Gender = 'female' | 'male' | 'none';

export interface Profile {
  name: string;
  gender: Gender;
  skillId: string;
  starterRod?: number;
}

export interface InventoryItem {
  id: string;
  qty: number;
  fresh: number;
}

export interface ServiceOrder {
  guestIndex?: number;
  recipeId: string;
  table: TableId;
  pass?: import('../config/restaurantLayout').PassId;
  step: 'ordered' | 'cooked' | 'served';
  servedAt?: number;
  result?: { cuts: number; heat: number; matched: boolean; perfect: boolean; tip: number };
}

export interface BusinessState {
  phase: 'ready' | 'open' | 'closed';
  order: ServiceOrder | null;
  waiting?: ServiceOrder;
  third?: ServiceOrder;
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
  dinerSeed: number;
  day: number;
  minutes: number;
  gold: number;
  inventory: InventoryItem[];
  shoppingRecipe?: string;
  shortcuts?: string[];
  heldTool?:string;
  mastery?:Partial<Record<import("./mastery").Track,number>>;
  angling?: import('./fishing').Angling;
  farm?: import('./farm').Farm;
  fishSales?: {day:number; season:Season; sold:string[]};
  interactions: number;
  flags: Record<string, boolean>;
  business: BusinessState;
  decor?: import('../config/restaurantLayout').Decor;
}

const SAVE_KEY = 'restaurant-rpg:save:v1';

let current: GameState | null = null;

export function createState(profile: Profile, season: Season = 'spring'): GameState {
  return {
    version: 1,
    profile,
    ...(profile.starterRod===1?{angling:{rod:1,records:{}}}:{}),
    season,
    dinerSeed: Math.floor(Math.random() * 1_000_000),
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

export function persist(): boolean {
  if (!current) return false;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(current));
    return true;
  } catch {
    return false;
  }
}

export function loadSave(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (parsed?.version !== 1) return null;
    parsed.business ??= newBusiness();
    const { order, waiting, third, served } = parsed.business;
    [order, waiting, third].forEach((ticket, i) => {
      if (ticket) ticket.guestIndex ??= parsed.day - 1 + served + i;
    });
    parsed.dinerSeed ??= 0;
    if(parsed.angling)parsed.angling=restoreAngling(parsed.angling);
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
