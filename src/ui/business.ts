import { isTable, tableName, type TableId } from '../config/restaurantLayout';
import {
  beginNextDay, closeShift, collectPayment, cook, dish, hire, kitchenProgress, openShift, requirements, serve,
} from '../core/business';
import { countOf, ingredientName } from '../core/inventory';
import './kitchen.css';
import { ingredientIcon } from './ingredientIcon';
import { getState } from '../core/state';
import story from '../data/story.json';
import { openGamePanel } from './gamePanel';
import { renderMenuPage, renderStaffPage } from './businessCatalog';

type Page = 'menu' | 'staff' | 'recruit' | 'shift' | 'kitchen' | TableId;
const button = (id: string, text: string, disabled = false) =>
  `<button type="button" class="game-button" data-action="${id}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const row = (left: string, right: string) => `<div class="work-row"><span>${left}</span><strong>${right}</strong></div>`;
export function openBusiness(parent: HTMLElement, initial: Page = 'shift', inShop = true, atCounter = false): void {
  const localTitle = initial === 'kitchen' ? '灶台' : isTable(initial) ? tableName(initial) : undefined;
  const panel = openGamePanel(parent, localTitle ?? '营业手册', 'KeyB');
  if (!panel) return;
  const { body, close } = panel;
  if (!localTitle) body.parentElement?.classList.add('work-panel--handbook');
  let page = initial;
  let confirmClose = false;
  let note = '';
  const selected = new Set<string>();
  let heating = false;
  let selectedDish = dish()?.id ?? '';

  function render(): void {
    const state = getState();
    const { business } = state;
    const { order, phase, sales, served, hireCosts } = business;
    const recipe = dish();
    let content = '';
    const tabs = [
      ['shift', '营业'], ['menu', '菜单'], ['staff', '员工'],
    ].map(([id, label]) => `<button type="button" class="game-button" data-action="${id}" aria-pressed="${id === page || (page === 'recruit' && id === 'staff')}">${label}</button>`).join('');
    const nav = !localTitle ? `<nav class="work-tabs" aria-label="营业手册页签">${tabs}</nav>` : '';

    if (page === 'menu') {
      content = renderMenuPage(selectedDish);
    } else if (page === 'staff' || page === 'recruit') {
      content = renderStaffPage(state, page === 'recruit');
    } else if (page === 'kitchen') {
      content = `${row('做菜步骤', '备料 → 做菜 → 上菜')}<p class="work-note">${kitchenProgress()}</p>`;
      if (order?.step === 'ordered' && recipe) {
        const inputs = requirements(recipe);
        const missing = inputs.some(({ id, qty }) => countOf(id) < qty);
        if (!heating) {
          content += row(`${tableName(order.table)} · 选择食材`, '持有 / 所需');
          content += `<div class="prep-grid">${inputs.map(({ id, qty }) =>
            `<button class="game-button" data-action="pick:${id}" aria-pressed="${selected.has(id)}" ${countOf(id) < qty ? 'disabled' : ''}>
              ${selected.has(id) ? '✓ ' : ingredientIcon(id)}${ingredientName(id)}　${countOf(id)} / ${qty}
            </button>`).join('')}</div>
            <div class="work-action">${button('heat', '开火', missing || selected.size !== inputs.length)}
            ${button('cook', '快速做菜', missing)}</div>`;
        } else {
          content += `<div class="stove" aria-hidden="true"><div class="soup-pot"></div></div>
            <div class="heat-track"><span></span><i></i></div>
            <div class="work-action">${button('finish', '出锅')}<span role="status">指针进入绿色区时出锅</span></div>`;
        }
      }
    } else if (isTable(page)) {
      if (order?.table !== page || !recipe) content = '<p>这桌现在空着。</p>';
      else {
        content = row(`客人点了${recipe.name}`, order.step === 'ordered' ? '等菜' : order.step === 'cooked' ? '可以上菜' : '请到柜台收款');
        if (order.step === 'cooked') content += `<div class="work-action">${button('serve', '上菜')}</div>`;
      }
    } else if (phase === 'closed') {
      content = `<p><strong>第 ${state.day} 天 · 打烊结算</strong></p>${row('招待客人', `${served} 桌`)}
        ${row('营业收入', `${sales} 金币`)}${row('招募支出', `${hireCosts} 金币`)}
        ${served > 0 && !state.flags.old_menu_seen ? `<p class="work-note">${story.first_service_note}</p>` : ''}
        <div class="work-action">${button('next', '开始下一天', !inShop)}</div>`;
    } else if (phase === 'ready') {
      content = `<p>${inShop ? '开门后客人会自己点菜。新店第一天，先做一桌试试。' : '回小馆后可以开始营业。'}</p>
        <div class="work-action">${button('open', '开始营业', !inShop)}</div>`;
    } else {
      const progress = order?.step === 'ordered' ? '去灶台做菜' : order?.step === 'cooked' ? '到餐桌上菜' : '请到柜台收款';
      content = `${order && recipe ? row(`${tableName(order.table)} · ${recipe.name}`, progress) : '<p>手头食材做不了菜单上的菜。可以去进货，或收工结算。</p>'}
        <p class="work-muted">已招待 ${served} 桌 · 收入 ${sales} 金币</p>
        ${confirmClose ? `<p>现在打烊，没上菜的客人会离店。</p><div class="work-action">${button('close-shift', '确认打烊')}${button('cancel', '继续营业')}</div>`
          : `<div class="work-action">${atCounter && order?.step === 'served' ? button('pay', '收款') : ''}${button('ask-close', '打烊', !inShop)}</div>`}`;
    }

    const focused = body.contains(document.activeElement) ? (document.activeElement as HTMLButtonElement).dataset.action : null;
    body.innerHTML = `${nav}${content}${note ? `<p class="work-note" role="status">${note}</p>` : ''}`;
    if (focused) {
      const buttons = Array.from(body.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
      const nextFocus = focused.startsWith('hire:') && note ? 'roster' : focused;
      (buttons.find((item) => item.dataset.action === nextFocus) ?? buttons[0] ?? body.parentElement?.querySelector<HTMLButtonElement>('[data-close]'))?.focus({ preventScroll: true });
    }
  }

  body.addEventListener('click', (event) => {
    const action = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')?.dataset.action;
    if (!action) return;
    note = '';
    if (action.startsWith('dish:')) {
      selectedDish = action.slice(5);
    } else if (action.startsWith('pick:')) {
      const id = action.slice(5);
      if (selected.has(id)) selected.delete(id);
      else selected.add(id);
    } else if (action.startsWith('hire:')) {
      if (hire(action.slice(5))) note = '聘用成功。';
    } else {
      switch (action) {
        case 'roster': page = 'staff'; confirmClose = false; break;
        case 'shift': case 'menu': case 'staff': case 'recruit':
          page = action;
          confirmClose = false;
          break;
        case 'open': openShift(); close(); return;
        case 'heat': heating = true; break;
        case 'finish': {
          const zone = body.querySelector('.heat-track span')!.getBoundingClientRect();
          const marker = body.querySelector('.heat-track i')!.getBoundingClientRect();
          const center = marker.left + marker.width / 2;
          if (center < zone.left || center > zone.right) {
            body.querySelector('[role="status"]')!.textContent = '再试一次，等指针进入绿色区';
            return;
          }
          if (cook()) { close(); return; }
          heating = false;
          break;
        }
        case 'cook':
          if (cook()) { close(); return; }
          break;
        case 'serve':
          if (serve(page)) { close(); return; }
          break;
        case 'pay':
          if (collectPayment()) note = '已收款。';
          break;
        case 'ask-close': confirmClose = true; break;
        case 'cancel': confirmClose = false; break;
        case 'close-shift': closeShift(); confirmClose = false; break;
        case 'next': beginNextDay(); close(); return;
      }
    }
    render();
  });
  render();
}
