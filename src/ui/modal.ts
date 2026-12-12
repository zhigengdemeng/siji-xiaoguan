export interface ModalOptions {
  title: string;
  body: string;
  okText?: string;
  onClose?: () => void;
}

export function openModal(parent: HTMLElement, options: ModalOptions): void {
  if (parent.querySelector('.modal-mask')) return;
  const opener = document.activeElement;
  const mask = document.createElement('div');
  mask.className = 'modal-mask title-popup';
  mask.innerHTML = `
    <div class="modal title-paper" role="dialog" aria-modal="true" aria-labelledby="title-modal-heading">
      <header class="title-paper-head">
        <h3 id="title-modal-heading">${options.title}</h3>
        <button type="button" class="title-paper-button" data-close aria-label="关闭">×</button>
      </header>
      <div class="modal-body">${options.body}</div>
      <div class="title-paper-actions">
        <button type="button" class="title-paper-button primary" data-act="ok">${options.okText ?? '返回菜单'}</button>
      </div>
    </div>
  `;
  parent.appendChild(mask);

  const buttons = Array.from(mask.querySelectorAll('button'));
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Tab') {
      if (document.activeElement !== buttons[event.shiftKey ? 0 : buttons.length - 1]) return;
      event.preventDefault();
      buttons[event.shiftKey ? buttons.length - 1 : 0].focus();
      return;
    }
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };

  const close = (): void => {
    window.removeEventListener('keydown', onKey, true);
    mask.remove();
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    options.onClose?.();
  };

  buttons.forEach((button) => button.addEventListener('click', close));
  mask.addEventListener('click', (event) => {
    if (event.target === mask) close();
  });
  window.addEventListener('keydown', onKey, true);
  buttons[0].focus({ preventScroll: true });
}
