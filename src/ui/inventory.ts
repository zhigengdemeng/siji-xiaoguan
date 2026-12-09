import { inventoryList, seasonLabel } from '../core/inventory';
import { isLocked, setLocked } from '../core/runtime';
import { ingredientIcon } from './ingredientIcon';

export function openInventory(parent: HTMLElement): void {
  if (isLocked()) return;
  setLocked(true);
  const opener = document.activeElement;
  const items = inventoryList();
  const mask = document.createElement('div');
  mask.className = 'shop-mask bag-mask';
  mask.innerHTML = `
    <section class="shop game-paper bag" role="dialog" aria-modal="true" aria-label="材料袋">
      <div class="shop-head"><h3>材料袋</h3><span class="shop-gold">${items.length} 种食材</span></div>
      <div class="bag-body"><div class="bag-slots"></div><div class="bag-detail" aria-live="polite"></div></div>
      <div class="actions"><button type="button" class="game-button" data-close>收起</button></div>
    </section>`;
  parent.appendChild(mask);
  const slots = mask.querySelector<HTMLElement>('.bag-slots')!;
  const detail = mask.querySelector<HTMLElement>('.bag-detail')!;
  const closeButton = mask.querySelector<HTMLButtonElement>('[data-close]')!;
  const buttons = items.map((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bag-slot';
    button.setAttribute('aria-label', `${item.name}，${item.count} 份`);
    button.innerHTML = `<span aria-hidden="true">${ingredientIcon(item.id)}</span><b>${item.count}</b>`;
    button.addEventListener('click', () => select(index));
    slots.appendChild(button);
    return button;
  });
  for (let index = items.length; index < 8; index += 1) {
    const empty = document.createElement('span');
    empty.className = 'bag-slot empty';
    empty.setAttribute('aria-hidden', 'true');
    slots.appendChild(empty);
  }

  function select(index: number): void {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    const item = items[index];
    detail.textContent = '';
    if (!item) { detail.textContent = '材料袋是空的。可以去广场的杂货铺进货。'; return; }
    const name = document.createElement('strong');
    name.textContent = `${ingredientIcon(item.id)} ${item.name}`;
    const meta = document.createElement('p');
    meta.textContent = `${seasonLabel(item.season)} · 保质 ${item.shelfDays} 天 · ${item.count} 份`;
    detail.append(name, meta);
  }

  function close(): void {
    window.removeEventListener('keydown', onKey, true);
    mask.remove();
    setLocked(false);
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
  }
  function onKey(event: KeyboardEvent): void {
    if (event.code !== 'Escape' && event.code !== 'KeyI') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) close();
  }
  closeButton.addEventListener('click', close);
  mask.addEventListener('click', (event) => { if (event.target === mask) close(); });
  window.addEventListener('keydown', onKey, true);
  select(0);
  (buttons[0] ?? closeButton).focus({ preventScroll: true });
}
