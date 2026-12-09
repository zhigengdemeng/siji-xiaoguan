import { on } from '../bridge';
import { getState } from '../core/state';
import { clockText, dayLabel } from '../core/time';
import { findSkill, skillLine } from '../core/skills';
import { kindsOf } from '../core/inventory';
import { openGamePanel } from './gamePanel';
import { AREA_LABELS, createHudMap } from './hudMap';
import './gameHud.css';

export interface HudApi {
  dispose: () => void;
}

export function mountHud(root: HTMLElement, actions: { residents: () => void; inventory: () => void; business: () => void; settings: () => void }): HudApi {
  const wrap = document.createElement('div');
  wrap.className = 'game-hud';
  wrap.innerHTML = `
    <section class="keeper-card" aria-label="店主状态">
      <button type="button" class="keeper-head hud-paper hud-trigger" data-act="keeper" aria-haspopup="dialog">
        <span class="keeper-emblem" aria-hidden="true">♨</span><span class="keeper-identity"><strong id="hud-name"></strong><small>店主档案 ↗</small></span>
      </button>
      <div class="keeper-readout hud-paper">
        <div class="keeper-clock"><span id="hud-day"></span><strong id="hud-clock"></strong></div>
        <div class="keeper-money"><span>金币</span><strong id="hud-gold"></strong></div>
      </div>
    </section>
    <button type="button" class="map-card hud-paper hud-trigger" data-act="map" aria-haspopup="dialog">
      <span class="map-head"><strong id="map-area">四季小馆</strong><small>地图 ↗</small></span>
      <svg class="mini-map" viewBox="0 0 160 90" aria-hidden="true"></svg>
    </button>
    <div class="hud-prompt" id="hud-target" hidden></div>
    <div class="game-shortcuts">
      <button type="button" class="game-button" data-act="business"><span class="shortcut-key">B</span> 营业手册</button>
      <button type="button" class="game-button" data-act="inventory"><span class="shortcut-key">I</span> 材料袋</button>
      <button type="button" class="game-button" data-act="residents">居民手册</button>
      <button type="button" class="game-button" data-act="settings">设置</button>
    </div>
  `;
  root.appendChild(wrap);
  const pick = (selector: string) => wrap.querySelector<HTMLElement>(selector)!;
  for (const [action, handler] of Object.entries(actions)) pick(`[data-act="${action}"]`).addEventListener('click', handler);

  const name = pick('#hud-name');
  const day = pick('#hud-day');
  const clock = pick('#hud-clock');
  const gold = pick('#hud-gold');
  const target = pick('#hud-target');
  const mapArea = pick('#map-area');
  const map = createHudMap(wrap.querySelector<SVGSVGElement>('.mini-map')!);
  pick('[data-act="map"]').addEventListener('click', () => map.show(root));
  pick('[data-act="keeper"]').addEventListener('click', () => {
    const panel = openGamePanel(root, '店主档案');
    if (!panel) return;
    const state = getState();
    const headline = document.createElement('p');
    const player = document.createElement('strong');
    player.textContent = state.profile.name || '小馆店主';
    headline.append(player, ` · 春 · ${dayLabel(state.day)}`);
    panel.body.append(headline);
    const info = [
      ['初始技能', `${skillLine(findSkill(state.profile.skillId))}（效果待接入）`],
      ['手头金币', `${state.gold} 枚`],
      ['材料种类', `${kindsOf()} 种`],
      ['今日营业', `已招待 ${state.business.served} 桌 · 收入 ${state.business.sales} 金币`],
    ];
    for (const [label, value] of info) {
      const row = document.createElement('div');
      row.className = 'work-row';
      const title = document.createElement('span');
      const detail = document.createElement('strong');
      title.textContent = label;
      detail.textContent = value;
      row.append(title, detail);
      panel.body.append(row);
    }
  });

  const refresh = (): void => {
    const state = getState();
    day.textContent = `春 · ${dayLabel(state.day)}`;
    clock.textContent = clockText(state.minutes);
    gold.textContent = String(state.gold);
  };
  const { profile } = getState();
  name.textContent = profile.name || '小馆店主';
  refresh();

  const offHud = on('hud', ({ reason }) => {
    refresh();
    if (reason === 'business') map.highlight();
  });
  const offPrompt = on('prompt', ({ text }) => {
    target.textContent = text ? `附近 · ${text}` : '';
    target.hidden = !text;
  });
  const offMap = on('scene-map', ({ area, landmarks, bounds, obstacles }) => {
    mapArea.textContent = AREA_LABELS[area];
    map.setLayout(area, landmarks, bounds, obstacles);
  });
  const offPosition = on('position', ({ x, y }) => map.setPosition(x, y));

  return { dispose: () => { offHud(); offPrompt(); offMap(); offPosition(); wrap.remove(); } };
}
