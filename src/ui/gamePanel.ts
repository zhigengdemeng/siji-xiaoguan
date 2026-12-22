import { isLocked, setLocked } from '../core/runtime';
import './gamePanel.css';

export function openGamePanel(parent: HTMLElement, title: string, shortcut?: string) {
  if (isLocked()) return null;
  setLocked(true);
  const opener = document.activeElement;
  const mask = document.createElement('div');
  mask.className = 'shop-mask work-mask';
  mask.innerHTML = `<section class="work-panel game-paper" role="dialog" aria-modal="true" aria-label="${title}">
    <header><h3>${title}</h3><button type="button" class="game-button" data-close>关闭 <small>Esc</small></button></header>
    <div class="work-body"></div>
  </section>`;
  const body = mask.querySelector<HTMLElement>('.work-body')!;
  const closeButton = mask.querySelector<HTMLButtonElement>('[data-close]')!;

  function close(): void {
    window.removeEventListener('keydown', handleKey, true);
    dismissPanel(mask);
    setLocked(false);
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
  }

  function handleKey(event: KeyboardEvent): void {
    if (mask.querySelector('dialog[open]')) return;
    if (event.code === 'Tab') {
      const buttons = Array.from(mask.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
      const end = event.shiftKey ? buttons[0] : buttons.at(-1);
      if (!mask.contains(document.activeElement) || document.activeElement === end) {
        event.preventDefault();
        (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
      }
      return;
    }
    if (event.code !== 'Escape' && event.code !== shortcut) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) close();
  }

  closeButton.addEventListener('click', close);
  mask.addEventListener('click', (event) => { if (event.target === mask) close(); });
  window.addEventListener('keydown', handleKey, true);
  parent.append(mask);
  closeButton.focus({ preventScroll: true });
  return { body, close };
}

export function dismissPanel(mask: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    mask.remove();
    return;
  }
  mask.inert = true;
  mask.style.pointerEvents = 'none';
  mask.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' })
    .onfinish = () => mask.remove();
}
