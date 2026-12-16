import { cookingSteps } from './cookStations';
import { tickets } from './orderRail';
import { orders, selectOrder, readyToPay, canPlace } from '../core/business';
import { pantry, bindPantry, supplies } from './pantry';
import { guest } from '../core/guestTaste';
import { startKitchen } from './cookGame';
import { seasonInfo } from '../core/seasons';
import { clockText } from '../core/time';
import './handbook.css';
import { PASSES, isTable, tableName, type TableId } from '../config/restaurantLayout';
import {
  beginNextDay, closeShift, collectPayment, cook, dish, hire, kitchenProgress, openShift, seatGuest, requirements, MENU, isDining,
} from '../core/business';
import { countOf, INGREDIENTS } from '../core/inventory';
import './kitchen.css';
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
  const destination = () => PASSES.find(p => p.id === sheet.querySelector<HTMLInputElement>('input[name="delivery"]:checked')?.value)?.id;
  const priority=orders().find(o=>initial==='kitchen' ? o.step==='ordered' : atCounter && readyToPay(o));
  const current=getState().business.order;
  if(priority && current && !(atCounter ? readyToPay(current) : current.step==='ordered')) selectOrder(priority.table);
  let lastTab = -1;
  let page = initial;
  let confirmClose = false;
  let note = '';
  if (initial === 'kitchen') bindPantry(body);
  let chatting = false;
  let storyOpen = false;
  let selectedDish = dish()?.id ?? '';

  function render(): void {
    const state = getState();
    const { business } = state;
    const { order, phase, sales, served, hireCosts } = business;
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
      body.parentElement!.classList.toggle('pantry-panel', !order);
      if (!order || !recipe) {
        const ready = MENU.some(r=>supplies(r).every(i=>!i.missing));
        const message = phase === 'closed' ? '今日已打烊' : !ready ? '缺少食材，补货后再接单'
          : phase === 'ready' ? '食材齐了，可以开店' : '有食材可接单';
        content = `<div class="pan-banner"><strong>${message}</strong>
          ${phase === 'ready' ? button('open-here','开店接单',!ready) : phase === 'closed'
            ? button('book','查看结算') : button('resume','接下一桌',!ready)}</div>${pantry()}`;
      } else {
        const person = guest(order);
        const inputs = supplies(recipe);
        const slots = [undefined,...PASSES.map(p=>p.id)].filter(p=>canPlace(p));
        const missing = inputs.some(i=>i.missing) || !slots.length;
        content = `<div class="ticket-rail">${tickets()}</div><div class="pan-order">${foodIcon(recipe.id)}<div><strong>${recipe.name}</strong>
          <small>${tableName(order.table)} · ${person.name}</small></div><b>${recipe.price} 金币</b></div>`;
        if (order.step === 'ordered') {
          content += `<p class="taste-line">${person.clue}</p>
            <div class="pan-shelf">${inputs.map(i=>`<div>${foodIcon(i.id)}<div><b>${i.name} ×${i.qty}</b>
              <small>库存 ${i.held} · ${i.missing ? '缺 '+i.missing : '已备齐'}</small></div></div>`).join('')}</div>
            <div class="dish-route" role="radiogroup" aria-label="出餐方式">
              <strong>出餐</strong><label><input type="radio" name="delivery" value="self" ${canPlace()?"checked":"disabled"}>自己端</label>
              ${PASSES.map(p => `<label><input type="radio" name="delivery" value="${p.id}" ${!canPlace(p.id)?"disabled":slots[0]===p.id?"checked":""}>${p.label}</label>`).join('')}
            </div>
            <small class="route-note">${business.staff.includes('aman') ? '选任一出餐台，阿满会自动送到桌边。' : '选出餐台可暂放菜品，到台前按 E 取菜。'}</small>
            <div class="pan-banner"><small>${cookingSteps(recipe.id).join(' · ')}</small>${button('cook','快速做菜',missing)}${button('heat','亲手做菜',missing)}</div>`;
        } else content += `<p class="taste-line">${kitchenProgress()}</p>`;
      }
    } else if (isTable(page)) {
      const ticket = orders().find(o=>o.table===page);
      if (ticket) {
        const person = guest(ticket);
        const after = ticket.step === 'served';
        const line = storyOpen ? person.story : after ? person.reply : chatting ? person.hint : person.clue;
        const companion = ['table_f','table_g'].includes(page) ? '' : '<p>同桌　' +
          (after ? '下回咱们还坐这桌吧。' : '我跟着吃，按这位的口味来。') + '</p>';
        content = row(person.name, MENU.find(r=>r.id === ticket.recipeId)!.name)
          + `<p class="taste-line">${line}</p>` + companion + button('talk', storyOpen ? '说回这道菜' : '聊聊近况')
          + (after ? row('手作小费', '+' + (ticket.result?.tip ?? 0) + ' 金币') :
            ticket.step === 'ordered' ? button('chat', chatting ? '再听一遍' : '细问口味') : '等上菜');
      } else content = '<p>这桌暂时没有订单。</p>';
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
      content = `<div class="ticket-rail">${tickets()}</div>${order && recipe ? `<div class="book-ticket">${foodIcon(recipe.id)}
        <span><strong>${tableName(order.table)} · ${recipe.name} · ${guest(order).name}</strong><br>${progress}${order.result ? "　小费 +" + order.result.tip : ""}</span></div>`
        : '<p>食材不足，去杂货铺进货或收工结算。</p>'}
        ${row('已招待', served + ' 桌')}${row('营业收入', sales + ' 金币')}
        ${confirmClose ? `<p>现在打烊，没上菜的客人会离店。</p><div class="work-action">${button('close-shift', '确认打烊')}${button('cancel', '继续营业')}</div>`
          : `<div class="work-action">${atCounter && order?.step === 'served' && !isDining() ? button('pay',tableName(order.table)+'收款清桌') : ''}${button('ask-close', '打烊', !inShop)}</div>`}`;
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
    if (action.startsWith('order:')) {
      selectOrder(action.slice(6));
    } else if (action.startsWith('dish:')) {
      selectedDish = action.slice(5);
      page = 'menu';
    } else if (action.startsWith('hire:')) {
      if (hire(action.slice(5))) note = '聘用成功。';
    } else {
      switch (action) {
        case 'roster': page = 'staff'; confirmClose = false; break;
        case 'stock': case 'ledger': case 'shift': case 'menu': case 'staff': case 'recruit':
          page = action;
          confirmClose = false;
          break;
        case 'book': close(); openBusiness(parent); return;
        case 'open-here': openShift(); break;
        case 'resume': seatGuest(); break;
        case 'open': openShift(); close(); return;
        case 'talk': storyOpen = !storyOpen; break;
        case 'chat': storyOpen = false; chatting = !chatting; break;
        case 'heat': {
          const ticket = getState().business.order;
          if (ticket && ticket.step === 'ordered') startKitchen(sheet, ticket, close, destination());
          return;
        }
        case 'cook':
          if (cook(undefined, destination())) { close(); return; }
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
