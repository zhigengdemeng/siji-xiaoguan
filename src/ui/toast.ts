export interface ToastApi {
  show: (text: string, tone?: 'info' | 'good' | 'warn') => void;
  dispose: () => void;
}

export function mountToast(root: HTMLElement): ToastApi {
  const wrap = document.createElement('div');
  wrap.className = 'toast-wrap';
  root.appendChild(wrap);

  const show = (text: string, tone: 'info' | 'good' | 'warn' = 'info'): void => {
    const item = document.createElement('div');
    item.className = `toast ${tone}`;
    item.textContent = text;
    wrap.appendChild(item);

    while (wrap.childElementCount > 3) wrap.firstElementChild?.remove();

    window.setTimeout(() => {
      item.style.transition = 'opacity .25s ease, transform .25s ease';
      item.style.opacity = '0';
      item.style.transform = 'translateY(-4px)';
      window.setTimeout(() => item.remove(), 260);
    }, 2600);
  };

  return {
    show,
    dispose: () => wrap.remove(),
  };
}
