import { discount, purchase } from '../core/mastery';
import { supplies } from './pantry';
import { MENU } from '../core/business';
import { dismissPanel } from './gamePanel';
import shopData from '../data/shop.json';
import { emit } from '../bridge';
import { getState, persist } from '../core/state';
import { isLocked, setLocked } from '../core/runtime';
import { countOf, findIngredient, seasonLabel } from '../core/inventory';
import { foodIcon } from './businessCatalog';
import './shop.css';

interface ShopDef {
  name: string;
  items: string[];
}

const SHOPS = shopData as Record<string, ShopDef>;

/** 杂货铺面板：扣金币、加库存，然后刷新 HUD。 */
export function openShop(parent: HTMLElement, shopId: string, onDone?: () => void): void {
  const shop = SHOPS[shopId];
  if (!shop || isLocked()) return;

  const opener = document.activeElement;
  setLocked(true);

  const mask = document.createElement('div');
  mask.className = 'shop-mask';
  mask.innerHTML = `
    <section class="shop game-paper grocery" role="dialog" aria-modal="true" aria-label="${shop.name}">
      <div class="shop-head">
        <h3>${shop.name}</h3>
        <span class="shop-gold">金币 <b id="shop-gold">0</b></span>
        <button type="button" class="game-button" data-act="close" data-close aria-label="离开柜台">关闭 <small>Esc</small></button>
      </div>
      <div class="shop-list"></div>
      <div class="basket" aria-live="polite"></div>
      <div class="actions">
        <button type="button" class="game-button" data-act="clear">清空</button>
        <button type="button" class="game-button" data-act="pay">结账</button>
      </div>
    </section>
  `;
  parent.appendChild(mask);

  const listEl = mask.querySelector<HTMLElement>('.shop-list')!;
  const goldEl = mask.querySelector<HTMLElement>('#shop-gold')!;

  const pay = mask.querySelector<HTMLButtonElement>('[data-act="pay"]')!;
  const clear = mask.querySelector<HTMLButtonElement>('[data-act="clear"]')!;
  const summary = mask.querySelector<HTMLElement>('.basket')!;
  const rows = shop.items.map(findIngredient).filter(item => item !== undefined).map(item => {
    const row = document.createElement('div');
    row.className = 'shop-row';
    row.dataset.item = item.id;
    row.innerHTML = `
      <div class="produce">${foodIcon(item.id)}<div><strong>${item.name}</strong>
        <small>${seasonLabel(item.season)} · 保质 ${item.shelfDays} 天</small></div></div>
      <span class="stock"></span><b class="shop-price">${item.price} 金币</b>
      <div class="stepper">
        <button aria-label="减少${item.name}">−</button>
        <input inputmode="numeric" value="0" aria-label="${item.name}购买数量">
        <button aria-label="增加${item.name}">＋</button>
        <button aria-label="增加五份${item.name}">+5</button>
      </div>`;
    listEl.append(row);
    const input = row.querySelector('input')!;
    const [minus, plus, five] = Array.from(row.querySelectorAll('button'));
    const entry = { item, row, input, minus, plus, five, qty: 0 };
    function change(qty: number) {
      entry.qty = qty;
      input.value = String(qty);
      refresh();
    }
    minus.onclick = () => change(entry.qty - 1);
    plus.onclick = () => change(entry.qty + 1);
    five.onclick = () => change(entry.qty + 5);
    input.onfocus = () => input.select();
    input.onclick = () => input.select();
    input.oninput = () => {
      if (!/^\d*$/.test(input.value)) input.value = String(entry.qty);
      entry.qty = Math.min(9999, Number(input.value));
      if (input.value) input.value = String(entry.qty);
      refresh();
    };
    input.onblur = () => { input.value = String(entry.qty); };
    input.onkeydown = event => {
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        (event.key === 'ArrowUp' ? plus : minus).click();
      }
      if (event.key === 'Enter') pay.focus();
    };
    return entry;
  });

  function refresh() {
    const gold = getState().gold;
    goldEl.textContent = String(gold);
    const subtotal = rows.reduce((sum,r) => sum + r.qty * r.item.price, 0);
    const count = rows.reduce((sum,r) => sum + r.qty, 0);
    const total=purchase(getState(),subtotal), savings=discount(getState());
    const left = gold - total;
    for (const {row,item,qty,minus,plus,five} of rows) {
      row.classList.toggle('picked', qty > 0);
      row.querySelector('.stock')!.textContent = '库存 ' + countOf(item.id);
      minus.disabled = !qty;
      plus.disabled = purchase(getState(),subtotal+item.price)>gold || qty >= 9999;
      five.disabled = purchase(getState(),subtotal+item.price*5)>gold || qty > 9994;
    }
    clear.disabled = !count;
    pay.disabled = !count || left < 0;
    summary.classList.toggle('short',left < 0);
    summary.innerHTML = `<span>已选 <b>${count}</b> 份</span><strong>${savings?'优惠 '+savings+'% · ':''}合计 ${total} 金币</strong>
      <span>${left < 0 ? '还差' : '剩余'} ${Math.abs(left)} 金币</span>`;
    return total;
  }
  function reset() {
    for (const r of rows) { r.qty = 0; r.input.value = '0'; }
    refresh();
    mask.querySelector<HTMLButtonElement>('[data-close]')!.focus({preventScroll:true});
  }
  const plan = MENU.find(r => r.id === getState().shoppingRecipe);
  const fill = document.createElement('button');
  if (plan && supplies(plan).some(i=>i.missing)) {
    fill.type = 'button';
    fill.className = 'game-button';
    fill.dataset.act = 'fill';
    fill.textContent = '补齐' + plan.name;
    fill.onclick = () => {
      for (const i of supplies(plan)) {
        const row = rows.find(r => r.item.id === i.id);
        if (row && row.qty < i.missing) {
          row.qty = i.missing;
          row.input.value = String(row.qty);
        }
      }
      refresh();
    };
    pay.before(fill);
  }
  clear.onclick = reset;
  pay.onclick = () => {
    const state = getState();
    const total = refresh();
    if (!total || total > state.gold) return;
    const previous = state.inventory;
    state.inventory = previous.map(item => ({ ...item }));
    for (const {item,qty} of rows) {
      if (!qty) continue;
      const held = state.inventory.find(i => i.id === item.id);
      if (held) held.qty += qty;
      else state.inventory.push({ id: item.id, qty, fresh: 100 });
    }
    state.gold -= total;
    const complete = plan && supplies(plan).every(i=>!i.missing);
    if (complete) delete state.shoppingRecipe;
    if (!persist()) {
      if (complete) state.shoppingRecipe = plan.id;
      state.inventory = previous;
      state.gold += total;
      summary.textContent = '存档失败，未扣款，请重试。';
      return;
    }
    if (complete) fill.remove();
    emit('hud', { reason: 'shop' });
    emit('toast', { text: `食材已放入背包，花费 ${total} 金币`, tone: 'good' });
    reset();
  };

  const close = (): void => {
    window.removeEventListener('keydown', onKey, true);
    dismissPanel(mask);
    setLocked(false);
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    onDone?.();
  };

  function onKey(event: KeyboardEvent): void {
    if (event.code === 'Tab') {
      const items = Array.from(mask.querySelectorAll<HTMLElement>('input, button:enabled'));
      if (document.activeElement === items[event.shiftKey ? 0 : items.length-1]) {
        event.preventDefault();
        items[event.shiftKey ? items.length-1 : 0].focus();
      }
    }
    if (event.code === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) close();
    }
  }

  mask.querySelector('[data-act="close"]')?.addEventListener('click', close);
  mask.addEventListener('click', (event) => {
    if (event.target === mask) close();
  });
  window.addEventListener('keydown', onKey, true);

  refresh();
  mask.querySelector<HTMLButtonElement>('[data-close]')!.focus({preventScroll:true});
}
