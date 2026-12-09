import { on } from '../bridge';
import { getState } from '../core/state';
import { clockText, dayLabel } from '../core/time';
import { findSkill, skillLine } from '../core/skills';
import { inventoryList } from '../core/inventory';
import gameConfig from '../config/game.json';

export interface HudApi {
  dispose: () => void;
}

export function mountHud(root: HTMLElement, onResidents: () => void): HudApi {
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div class="hud">
      <span class="chip" id="hud-day">第 1 天</span>
      <span class="chip" id="hud-clock">08:00</span>
      <span class="chip target" id="hud-target">面前：—</span>
      <span class="grow"></span>
      <span class="chip" id="hud-menu">今日菜单：番茄炒蛋 ¥18</span>
      <span class="grow"></span>
      <span class="chip gold" id="hud-gold">金币 120</span>
      <span class="chip" id="hud-bag">材料 0 种</span>
      <span class="chip" id="hud-skill">烹饪·刀工</span>
    </div>
    <div class="hintbar">
      <span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span> 移动 ·
      <span class="kbd">E</span> 交互 · <span class="kbd">I</span> 材料 · <span class="kbd">Esc</span> 回标题
    </div>
    <button type="button" class="resident-entry resident-entry-game" data-act="residents">居民手册</button>
  `;
  root.appendChild(wrap);
  wrap.querySelector<HTMLButtonElement>('[data-act="residents"]')?.addEventListener('click', onResidents);

  const dayEl = wrap.querySelector<HTMLElement>('#hud-day');
  const clockEl = wrap.querySelector<HTMLElement>('#hud-clock');
  const goldEl = wrap.querySelector<HTMLElement>('#hud-gold');
  const skillEl = wrap.querySelector<HTMLElement>('#hud-skill');
  const menuEl = wrap.querySelector<HTMLElement>('#hud-menu');
  const targetEl = wrap.querySelector<HTMLElement>('#hud-target');
  const bagEl = wrap.querySelector<HTMLElement>('#hud-bag');

  const refresh = (): void => {
    const state = getState();
    if (dayEl) dayEl.textContent = dayLabel(state.day);
    if (clockEl) clockEl.textContent = clockText(state.minutes);
    if (goldEl) goldEl.textContent = `金币 ${state.gold}`;
    if (skillEl) skillEl.textContent = skillLine(findSkill(state.profile.skillId));
    if (bagEl) bagEl.textContent = `材料 ${inventoryList().length} 种`;
    if (menuEl) {
      const open = state.minutes < gameConfig.dayEndMinute;
      menuEl.textContent = `今日菜单：番茄炒蛋 ¥18${open ? '' : '（已打烊）'}`;
      menuEl.classList.toggle('warn', !open);
    }
  };

  refresh();

  const offHud = on('hud', () => refresh());
  const offPrompt = on('prompt', ({ text }) => {
    if (!targetEl) return;
    targetEl.textContent = `面前：${text ?? '—'}`;
    targetEl.classList.toggle('on', Boolean(text));
  });

  return {
    dispose: () => {
      offHud();
      offPrompt();
      wrap.remove();
    },
  };
}
