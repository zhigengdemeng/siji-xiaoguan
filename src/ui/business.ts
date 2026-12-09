import { emit } from '../bridge';
import { isTable, tableName, type TableId } from '../config/restaurantLayout';
import {
  MENU, STAFF, beginNextDay, closeShift, collectPayment, cook, dish, hire, openShift, requirements, serve,
} from '../core/business';
import { countOf, ingredientName } from '../core/inventory';
import { getState } from '../core/state';
import story from '../data/story.json';
import { openGamePanel } from './gamePanel';

type Page = 'menu' | 'staff' | 'recruit' | 'shift' | 'kitchen' | TableId;
const button = (id: string, text: string, disabled = false) =>
  `<button type="button" class="game-button" data-action="${id}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const row = (left: string, right: string) => `<div class="work-row"><span>${left}</span><strong>${right}</strong></div>`;
export function openBusiness(parent: HTMLElement, initial: Page = 'shift', inShop = true, atCounter = false): void {
  const localTitle = initial === 'kitchen' ? '灶台' : isTable(initial) ? tableName(initial) : undefined;
  const panel = openGamePanel(parent, localTitle ?? '营业手册', 'KeyB');
  if (!panel) return;
  const { body, close } = panel;
  let page = initial;
  let confirmClose = false;
  let note = '';

  function render(): void {
    const state = getState();
    const { business } = state;
    const { order, phase, staff, sales, served, hireCosts } = business;
    const recipe = dish();
    let content = '';
    const tabs = [
      ['shift', '营业'], ['menu', '菜单'], ['staff', '员工'],
    ].map(([id, label]) => `<button type="button" class="game-button" data-action="${id}" aria-pressed="${id === page || (page === 'recruit' && id === 'staff')}">${label}</button>`).join('');
    const nav = !localTitle ? `<nav class="work-tabs" aria-label="营业手册页签">${tabs}</nav>` : '';

    if (page === 'menu') {
      content = MENU.map((item) => row(item.name, `${item.price} 金币`)).join('');
    } else if (page === 'staff' || page === 'recruit') {
      const candidates = page === 'recruit';
      const people = STAFF.filter((person) => candidates !== staff.includes(person.id));
      content = candidates ? `<p>手头金币：${state.gold}</p>` : '';
      content += people.map((person) => `<div class="work-row">
        <span class="work-avatar" aria-hidden="true">${person.name.slice(-1)}</span>
        <span class="work-person"><strong>${person.name} · ${person.role}</strong><br><small>${person.skill}：${person.effect}</small></span>
        ${candidates ? button(`hire:${person.id}`, `聘用 ${person.fee} 金币`, state.gold < person.fee || phase === 'closed') : `<small>${phase === 'open' ? '在岗' : '待班'}</small>`}
      </div>`).join('') || `<p>${candidates ? '目前没有其他候选人。' : '还没有员工，开店时可以先自己招呼客人。'}</p>`;
      content += `<div class="work-action">${candidates ? button('staff', '查看已聘员工') : button('recruit', '招募')}</div>`;
    } else if (page === 'kitchen') {
      content = !order || !recipe ? '<p>还没有客人点菜。</p>' : row(`${tableName(order.table)} · ${recipe.name}`, order.step === 'ordered' ? '待制作' : '已做好');
      if (order?.step === 'ordered' && recipe) {
        const inputs = requirements(recipe);
        content += `<p>所需：${inputs.map(({ id, qty }) => `${ingredientName(id)} ×${qty}`).join('、')}</p>`;
        content += button('cook', '做菜', inputs.some(({ id, qty }) => countOf(id) < qty));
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
      (buttons.find((item) => item.dataset.action === focused) ?? buttons[0] ?? body.parentElement?.querySelector<HTMLButtonElement>('[data-close]'))?.focus({ preventScroll: true });
    }
  }

  body.addEventListener('click', (event) => {
    const action = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')?.dataset.action;
    if (!action) return;
    note = '';
    if (action.startsWith('hire:')) {
      if (hire(action.slice(5))) note = '聘用成功。';
    } else {
      switch (action) {
        case 'shift': case 'menu': case 'staff': case 'recruit':
          page = action;
          confirmClose = false;
          break;
        case 'open': openShift(); close(); return;
        case 'cook':
          if (cook()) { close(); emit('toast', { text: '做好了，去客人所在的桌上菜。', tone: 'good' }); return; }
          break;
        case 'serve':
          if (serve(page)) { close(); emit('toast', { text: '上菜了，去柜台收款。', tone: 'good' }); return; }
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
