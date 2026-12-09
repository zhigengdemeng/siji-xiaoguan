import { setLocked } from '../core/runtime';

export interface DialogueLine {
  speaker: string;
  text: string;
}

/**
 * 底部对话框。点击、空格、回车、E 都能往下翻，
 * 最后一句之后自动关掉并把输入交还场景。
 */
export function openDialogue(parent: HTMLElement, lines: DialogueLine[], onDone?: () => void): void {
  if (!lines.length) {
    onDone?.();
    return;
  }

  setLocked(true);

  const mask = document.createElement('div');
  mask.className = 'dialog-mask';
  mask.innerHTML = `
    <div class="dialog">
      <div class="speaker"></div>
      <div class="dialog-text"></div>
      <div class="dialog-hint">空格 / 点击 继续</div>
    </div>
  `;
  parent.appendChild(mask);

  const speakerEl = mask.querySelector<HTMLElement>('.speaker')!;
  const textEl = mask.querySelector<HTMLElement>('.dialog-text')!;

  let index = 0;
  let openedAt = Date.now();

  const render = (): void => {
    const line = lines[index];
    speakerEl.textContent = line.speaker;
    speakerEl.hidden = !line.speaker;
    textEl.textContent = line.text;
  };

  const close = (): void => {
    window.removeEventListener('keydown', onKey);
    mask.remove();
    setLocked(false);
    onDone?.();
  };

  const next = (): void => {
    if (Date.now() - openedAt < 220) return; // 防止开对话的那一下 E 立刻翻页
    index += 1;
    if (index >= lines.length) {
      close();
      return;
    }
    render();
    openedAt = Date.now();
  };

  function onKey(event: KeyboardEvent): void {
    if (event.code === 'Space' || event.code === 'Enter' || event.code === 'KeyE') {
      event.preventDefault();
      next();
    } else if (event.code === 'Escape') {
      event.preventDefault();
      close();
    }
  }

  mask.addEventListener('click', next);
  window.addEventListener('keydown', onKey);

  render();
}
