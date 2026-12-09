import shopData from '../data/shop.json';
import { emit } from '../bridge';
import { getState, persist } from '../core/state';
import { setLocked } from '../core/runtime';
import { addItem, findIngredient, seasonLabel } from '../core/inventory';

interface ShopDef {
  name: string;
  items: string[];
}

const SHOPS = shopData as Record<string, ShopDef>;

/** 杂货铺面板：扣金币、加库存，然后刷新 HUD。 */
export function openShop(parent: HTMLElement, shopId: string, onDone?: () => void): void {
  const shop = SHOPS[shopId];
  if (!shop) return;

  setLocked(true);

  const mask = document.createElement('div');
  mask.className = 'shop-mask';
  mask.innerHTML = `
    <div class="shop">
      <div class="shop-head">
        <h3>${shop.name}</h3>
        <span class="shop-gold">金币 <b id="shop-gold">0</b></span>
      </div>
      <div class="shop-list"></div>
      <div class="actions">
        <button class="btn" data-act="close">不买了</button>
      </div>
    </div>
  `;
  parent.appendChild(mask);

  const listEl = mask.querySelector<HTMLElement>('.shop-list')!;
  const goldEl = mask.querySelector<HTMLElement>('#shop-gold')!;

  const refreshGold = (): void => {
    goldEl.textContent = String(getState().gold);
  };

  const renderRows = (): void => {
    listEl.innerHTML = shop.items
      .map((id) => {
        const item = findIngredient(id);
        if (!item) return '';
        const affordable = getState().gold >= item.price;
        return `
          <div class="shop-row">
            <span class="shop-name">${item.name}</span>
            <span class="shop-meta">${seasonLabel(item.season)} · 保质 ${item.shelfDays} 天</span>
            <span class="shop-price">${item.price} 金币</span>
            <button class="btn small" data-buy="${id}" ${affordable ? '' : 'disabled'}>买</button>
          </div>
        `;
      })
      .join('');
  };

  const close = (): void => {
    window.removeEventListener('keydown', onKey);
    mask.remove();
    setLocked(false);
    onDone?.();
  };

  function onKey(event: KeyboardEvent): void {
    if (event.code === 'Escape') {
      event.preventDefault();
      close();
    }
  }

  listEl.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const id = target.dataset.buy;
    if (!id) return;
    const item = findIngredient(id);
    if (!item) return;
    const state = getState();
    if (state.gold < item.price) {
      emit('toast', { text: '金币不够了', tone: 'warn' });
      return;
    }
    state.gold -= item.price;
    addItem(id, 1);
    persist();
    emit('toast', { text: `买了 ${item.name}（-${item.price}）`, tone: 'good' });
    emit('hud', { reason: 'shop' });
    refreshGold();
    renderRows();
  });

  mask.querySelector('[data-act="close"]')?.addEventListener('click', close);
  mask.addEventListener('click', (event) => {
    if (event.target === mask) close();
  });
  window.addEventListener('keydown', onKey);

  refreshGold();
  renderRows();
}
