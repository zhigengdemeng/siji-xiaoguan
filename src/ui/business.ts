import { seasonInfo } from '../core/seasons';
import { clockText } from '../core/time';
import './handbook.css';
import { isTable, tableName, type TableId } from '../config/restaurantLayout';
import {
  beginNextDay, closeShift, collectPayment, cook, dish, hire, kitchenProgress, openShift, requirements, MENU, isDining,
} from '../core/business';
import { countOf, ingredientName, INGREDIENTS } from '../core/inventory';
import './kitchen.css';
import { ingredientIcon } from './ingredientIcon';
import { getState } from '../core/state';
import story from '../data/story.json';
import { openGamePanel } from './gamePanel';
import { foodIcon, renderMenuPage, renderStaffPage } from './businessCatalog';
import { staffPortrait } from './businessCatalogArt';

type Page = 'stock' | 'ledger' | 'menu' | 'staff' | 'recruit' | 'shift' | 'kitchen' | TableId;
const button = (id: string, text: string, disabled = false) =>
  `<button type="button" class="game-button" data-action="${id}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const row = (left: string, right: string) => `<div class="work-row"><span>${left}</span><strong>${right}</strong></div>`;
export function openBusiness(parent: HTMLElement, initial: Page = 'shift', inShop = true, atCounter = false): void {
  const localTitle = initial === 'kitchen' ? '灶台' : isTable(initial) ? tableName(initial) : undefined;
  const panel = openGamePanel(parent, localTitle ?? '营业手册', 'KeyB');
  if (!panel) return;
  const { body, close } = panel;
  const tabs = [
    ['shift', '营业', '<i class="shop-sign"></i>'],
    ['menu', '菜单', foodIcon('vegetable_soup')],
    ['staff', '员工', staffPortrait],
    ['stock', '仓库', foodIcon('carrot')],
    ['ledger', '账本', '<i class="account-book"></i>'],
  ];
  const sheet = document.createElement('div');
  sheet.className = 'book-sheet';
  if (!localTitle) {
    const frame = body.parentElement!;
    const state = getState();
    frame.classList.add('work-panel--handbook');
    frame.dataset.season = state.season;
    frame.querySelector('h3')!.insertAdjacentHTML('afterend',
      `<span class="book-date">${seasonInfo(state.season).name}季 · 第 ${state.day} 天　${clockText(state.minutes)}</span>`);
    body.innerHTML = `<nav class="work-tabs" aria-label="营业手册页签">${tabs.map(([id, label, icon]) =>
      `<button type="button" class="game-button" data-action="${id}">${icon}${label}</button>`).join('')}</nav>`;
  }
  body.append(sheet);
  let lastTab = -1;
  let page = initial;
  let confirmClose = false;
  let note = '';
  const selected = new Set<string>();
  let heating = false;
  let selectedDish = dish()?.id ?? '';

  function render(): void {
    const state = getState();
    const { business } = state;
    const { waiting, order, phase, sales, served, hireCosts } = business;
    const recipe = dish();
    let content = '';
    if (page === 'menu') {
      content = renderMenuPage(selectedDish);
    } else if (page === 'staff' || page === 'recruit') {
      content = renderStaffPage(state, page === 'recruit');
    } else if (page === 'stock') {
      content = `<div class="stock-book">${INGREDIENTS.map(({id,name,price,source}) =>
        `<div>${foodIcon(id)}<span>${name}<small>${source === 'shop' ? '杂货铺 · ' + price + ' 金币' : '森林采集'}</small></span><b>× ${countOf(id)}</b></div>`).join('')}</div>`;
    } else if (page === 'ledger') {
      content = `<section class="book-ledger"><h4>第 ${state.day} 天 · 营业记录</h4>
        ${row('已结账', served + ' 桌')}${row('营业收入', sales + ' 金币')}${row('招募支出', hireCosts + ' 金币')}
        ${row('手头资金', state.gold + ' 金币')}</section>`;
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
      if (waiting?.table === page) content = row('下一桌', MENU.find(r => r.id === waiting.recipeId)!.name);
      else if (order?.table !== page || !recipe) content = '<p>这桌暂时没有订单。</p>';
      else {
        content = row(`客人点了${recipe.name}`, order.step === 'ordered' ? '等菜' : order.step === 'cooked' ? kitchenProgress() : isDining() ? '客人用餐中' : '请到柜台收款');

      }
    } else if (phase === 'closed') {
      content = `<p><strong>第 ${state.day} 天 · 打烊结算</strong></p>${row('招待客人', `${served} 桌`)}
        ${row('营业收入', `${sales} 金币`)}${row('招募支出', `${hireCosts} 金币`)}
        ${served > 0 && !state.flags.old_menu_seen ? `<p class="work-note">${story.first_service_note}</p>` : ''}
        <div class="work-action">${button('next', '开始下一天', !inShop)}</div>`;
    } else if (phase === 'ready') {
      const available = MENU.filter(item => requirements(item).every(({ id, qty }) => countOf(id) >= qty));
      content = `<h4>开店准备</h4>
        ${row('可做菜品', available.length + ' / ' + MENU.length + ' 道')}
        ${row('食材种类', state.inventory.length + ' 种')}
        ${row('已聘员工', business.staff.length + ' 人')}
        <div class="book-specials">${available.map(item =>
          `<button data-action="dish:${item.id}">${foodIcon(item.id)}${item.name}</button>`).join('') || '食材不足，先去杂货铺补货。'}</div>
        <div class="work-action">${inShop ? '' : '回小馆后开店'}${button('open', '开始营业', !inShop)}</div>`;
    } else {
      const progress = order?.step === 'ordered' ? '去灶台做菜' : order?.step === 'cooked' ? kitchenProgress() : isDining() ? '客人用餐中' : '请到柜台收款';
      content = `<h4>当前订单</h4>${order && recipe ? `<div class="book-ticket">${foodIcon(recipe.id)}
        <span><strong>${tableName(order.table)} · ${recipe.name}</strong><br>${progress}</span></div>`
        : '<p>食材不足，去杂货铺进货或收工结算。</p>'}
        ${waiting ? row('下一桌 · ' + tableName(waiting.table), MENU.find(r => r.id === waiting.recipeId)!.name) : ''}
        ${row('已招待', served + ' 桌')}${row('营业收入', sales + ' 金币')}
        ${confirmClose ? `<p>现在打烊，没上菜的客人会离店。</p><div class="work-action">${button('close-shift', '确认打烊')}${button('cancel', '继续营业')}</div>`
          : `<div class="work-action">${atCounter && order?.step === 'served' && !isDining() ? button('pay', '收款') : ''}${button('ask-close', '打烊', !inShop)}</div>`}`;
    }

    if (page === 'shift') {
      const status = { ready: '待开张', open: '营业中', closed: '已打烊' }[phase];
      content = `<div class="book-overview"><div class="book-scene">
        <div class="book-landscape"><strong>${status}</strong></div>
        <div class="book-purse">手头资金 <b>${state.gold} 金币</b></div>
      </div><section class="book-day">${content}</section></div>`;
    }
    const focused = sheet.contains(document.activeElement) ? (document.activeElement as HTMLButtonElement).dataset.action : null;
    const tab = tabs.findIndex(([id]) => id === (page === 'recruit' ? 'staff' : page));
    body.querySelectorAll('.work-tabs button').forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === tab)));
    sheet.innerHTML = content + (note ? `<p class="work-note" role="status">${note}</p>` : '');
    if (tab !== lastTab) {
      sheet.scrollTop = 0;
      if (lastTab >= 0) {
        sheet.getAnimations().forEach(animation => animation.cancel());
        sheet.animate([{ opacity: .35, transform: `translateX(${tab > lastTab ? 12 : -12}px)` },
          { opacity: 1, transform: 'translateX(0)' }], { duration: 150, easing: 'ease-out' });
      }
      lastTab = tab;
    }
    if (focused) {
      const buttons = Array.from(sheet.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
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
      page = 'menu';
    } else if (action.startsWith('pick:')) {
      const id = action.slice(5);
      if (selected.has(id)) selected.delete(id);
      else selected.add(id);
    } else if (action.startsWith('hire:')) {
      if (hire(action.slice(5))) note = '聘用成功。';
    } else {
      switch (action) {
        case 'roster': page = 'staff'; confirmClose = false; break;
        case 'stock': case 'ledger': case 'shift': case 'menu': case 'staff': case 'recruit':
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
