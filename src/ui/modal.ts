export interface ModalOptions {
  title: string;
  body: string;
  okText?: string;
  onClose?: () => void;
}

export function openModal(parent: HTMLElement, options: ModalOptions): void {
  const mask = document.createElement('div');
  mask.className = 'modal-mask';
  mask.innerHTML = `
    <div class="modal">
      <h3>${options.title}</h3>
      <div class="modal-body">${options.body}</div>
      <div class="actions">
        <button class="btn" data-act="ok">${options.okText ?? '知道了'}</button>
      </div>
    </div>
  `;
  parent.appendChild(mask);

  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' && event.key !== 'Enter') return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };

  const close = (): void => {
    window.removeEventListener('keydown', onKey, true);
    mask.remove();
    options.onClose?.();
  };

  mask.querySelector<HTMLButtonElement>('[data-act="ok"]')?.addEventListener('click', close);
  mask.addEventListener('click', (event) => {
    if (event.target === mask) close();
  });
  window.addEventListener('keydown', onKey, true);
}
