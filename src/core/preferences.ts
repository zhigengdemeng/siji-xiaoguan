import { emit } from '../bridge';

const KEY = 'restaurant-rpg:preferences:v1';

export const defaultPreferences = {
  newOrder: true,
  lowIngredients: true,
  cookingDone: true,
  served: false,
  reminderSound: false,
  music: true,
  dialoguePortrait: true,
  dialoguePage: true,
  sprint: true,
  miniMap: true,
};

export type Preferences = typeof defaultPreferences;
export type BusinessReminder = 'newOrder' | 'lowIngredients' | 'cookingDone' | 'served';

function loadPreferences(): Preferences {
  const result = { ...defaultPreferences };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    for (const key of Object.keys(result) as (keyof Preferences)[]) {
      if (typeof saved?.[key] === 'boolean') result[key] = saved[key];
    }
  } catch { /* Use defaults if storage is unavailable. */ }
  return result;
}

let preferences = loadPreferences();
export const getPreferences = (): Readonly<Preferences> => preferences;

export function savePreferences(next: Preferences): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  preferences = { ...next };
  emit('hud', { reason: 'preferences' });
  return true;
}
