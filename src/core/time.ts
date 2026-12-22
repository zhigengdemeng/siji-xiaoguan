import gameConfig from '../config/game.json';
import type { GameState } from './state';
import { growFarm } from './farm';

export function clockText(minutes: number): string {
  const clamped = Math.max(0, Math.min(24 * 60, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function dayLabel(day: number): string {
  return `第 ${day} 天`;
}

/** 推进游戏内时间；跨过 22:00 时返回 true，表示该收工了 */
export function advance(state: GameState, realDeltaMs: number): boolean {
  const gained = (realDeltaMs / 1000) * gameConfig.minutesPerRealSecond;
  state.minutes += gained;
  if (state.minutes >= gameConfig.dayEndMinute) {
    state.minutes = gameConfig.dayEndMinute;
    return true;
  }
  return false;
}

/** 睡觉进入第二天，回到早上 8 点 */
export function nextDay(state: GameState): void {
  if (state.farm) growFarm(state.farm);
  state.day += 1;
  state.minutes = gameConfig.dayStartMinute;
}
