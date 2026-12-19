import { tickets } from './orderRail';
import { selectOrder } from '../core/business';
import { isLocked } from '../core/runtime';
import { getPreferences } from '../core/preferences';
import { on } from '../bridge';
import { getState } from '../core/state';
import { protagonistArt } from '../config/protagonists';
import { clockText, dayLabel } from '../core/time';
import { seasonInfo } from '../core/seasons';
import { findSkill, skillLine } from '../core/skills';
import { kindsOf } from '../core/inventory';
import { openGamePanel } from './gamePanel';
import { AREA_LABELS, createHudMap } from './townHudMap';
import './gameHud.css';
import './outdoorHud.css';
import { createHudMap as createRepositoryRoomMap } from './hudMap';

export interface HudApi {
  dispose: () => void;
  openMap: () => void;
}

const phaseLabels = { ready: '待开张', open: '营业中', closed: '已打烊' };

export function mountHud(root: HTMLElement, actions: { residents: () => void; inventory: () => void; business: () => void; settings: () => void }): HudApi {
  const wrap = document.createElement('div');
  wrap.className = 'game-hud';
  wrap.dataset.area = 'restaurant';
  wrap.innerHTML = `
    <nav class="ticket-rail" aria-label="点单夹"></nav>
    <section class="keeper-card" aria-label="店主与营业状态">
      <button type="button" class="keeper-head hud-trigger" data-act="keeper" aria-label="店主档案" aria-haspopup="dialog">
        <span class="keeper-avatar" aria-hidden="true"><img src="${protagonistArt(getState().profile.gender).url}" alt="" /></span>
        <span class="keeper-identity"><strong id="hud-name"></strong><small aria-hidden="true">↗</small></span>
      </button>
      <span class="keeper-phase" id="hud-phase"></span>
      <div class="keeper-readout">
        <div class="keeper-clock"><span id="hud-day"></span><strong id="hud-clock"></strong></div>
        <div class="keeper-money"><span class="keeper-coin" aria-hidden="true"></span><span>金币</span><strong id="hud-gold"></strong></div>
      </div>
    </section>
    <button type="button" class="map-card hud-paper hud-trigger" data-act="map" title="点击展开地图 · M 显隐小地图" aria-haspopup="dialog">
      <span class="map-head"><strong id="map-area">四季小馆</strong><small>地图 ↗</small></span>
      <svg class="mini-map room-map" viewBox="0 0 160 90" aria-hidden="true"></svg>
      <svg class="mini-map town-map" viewBox="-64 -64 128 128" aria-hidden="true"></svg>
    </button>
    <div class="hud-prompt" id="hud-target" hidden></div>
    <div class="game-shortcuts">
      <button type="button" class="game-button" data-act="business"><span class="shortcut-key">B</span> 营业手册</button>
      <button type="button" class="game-button" data-act="inventory"><span class="shortcut-key">I</span> 材料袋</button>
      <button type="button" class="game-button" data-act="residents">图鉴手册</button>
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
  const phase = pick('#hud-phase');
  const target = pick('#hud-target');
  const mapArea = pick('#map-area');
  const roomMap = createRepositoryRoomMap(wrap.querySelector<SVGSVGElement>('.room-map')!);
  const townMap = createHudMap(wrap.querySelector<SVGSVGElement>('.town-map')!);
  const openMap = () => wrap.dataset.area==='plaza'?townMap.show(root):roomMap.show(root);
  const mapCard = pick('[data-act="map"]');
  mapCard.hidden = !getPreferences().miniMap;
  mapCard.addEventListener('click', openMap);
  pick('[data-act="keeper"]').addEventListener('click', () => {
    const panel = openGamePanel(root, '店主档案');
    if (!panel) return;
    const state = getState();
    const headline = document.createElement('p');
    const player = document.createElement('strong');
    player.textContent = state.profile.name || '小馆店主';
    headline.append(player, ` · ${seasonInfo(state.season).name} · ${dayLabel(state.day)}`);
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

  const rail=pick('.ticket-rail');
  let markup='';
  rail.onclick=e=>{
    const id=(e.target as HTMLElement).closest('button')?.dataset.action?.split(':')[1];
    if(id && !isLocked()) {
      selectOrder(id);
      rail.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true});
    }
  };
  const refresh = (): void => {
    const state = getState();
    const next=tickets();
    if (markup!==next) { markup=next; rail.innerHTML=next; }
    day.textContent = `${seasonInfo(state.season).name} · ${dayLabel(state.day)}`;
    clock.textContent = clockText(state.minutes);
    gold.textContent = String(state.gold);
    phase.textContent = phaseLabels[state.business.phase];
    phase.dataset.phase = state.business.phase;
  };
  const { profile } = getState();
  name.textContent = profile.name || '小馆店主';
  refresh();

  const offHud = on('hud', ({ reason }) => {
    refresh();
    if (reason === 'preferences') mapCard.hidden = !getPreferences().miniMap;
    if (reason === 'business') roomMap.highlight();
  });
  const offPrompt = on('prompt', ({ text }) => {
    target.textContent = text ? `附近 · ${text}` : '';
    target.hidden = !text;
  });
  const offMap = on('scene-map', ({ area, landmarks, bounds, preview }) => {
    wrap.dataset.area=area;
    const indoors=area==='restaurant';
    rail.hidden=!indoors;
    mapCard.classList.toggle('hud-paper',indoors);
    mapArea.textContent = AREA_LABELS[area];
    if(indoors)roomMap.setLayout(area,landmarks,bounds,preview);
    else townMap.setLayout(area,landmarks,bounds,preview);
  });
  const offPosition = on('position', ({ area, x, y }) => {
    if(area!==wrap.dataset.area)return;
    if(area==='restaurant')roomMap.setPosition(x,y);
    else townMap.setPosition(area,x,y);
  });

  return { openMap, dispose: () => { offHud(); offPrompt(); offMap(); offPosition(); wrap.remove(); } };
}
