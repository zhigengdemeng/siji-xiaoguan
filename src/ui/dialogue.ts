import { isLocked, setLocked } from '../core/runtime';
import { getPreferences } from '../core/preferences';
import miyaPortrait from '../../assets/residents/miya.jpg';

export interface DialogueLine {
  speaker: string;
  text: string;
  residentId?: string;
}

const portraits: Record<string, string> = { miya: miyaPortrait };

export function openDialogue(parent: HTMLElement, lines: DialogueLine[], onDone?: () => void): void {
  if (isLocked()) return;
  if (!lines.length) { onDone?.(); return; }
  setLocked(true);

  const opener = document.activeElement;
  const mask = document.createElement('div');
  mask.className = 'dialog-mask';
  mask.innerHTML = `
    <section class="dialog game-paper" role="dialog" aria-modal="true" aria-label="对话">
      <div class="dialog-copy">
        <div class="dialog-heading"><b class="speaker"></b><span class="dialog-page"></span></div>
        <div class="dialog-text" aria-live="polite"></div>
        <div class="dialog-footer"><span>Esc 关闭</span><button type="button" class="game-button dialog-next"></button></div>
      </div>
      <div class="dialog-portrait" hidden><div class="dialog-image"></div><b></b></div>
    </section>`;
  parent.appendChild(mask);

  const speaker = mask.querySelector<HTMLElement>('.speaker')!;
  const text = mask.querySelector<HTMLElement>('.dialog-text')!;
  const page = mask.querySelector<HTMLElement>('.dialog-page')!;
  const portrait = mask.querySelector<HTMLElement>('.dialog-portrait')!;
  const image = mask.querySelector<HTMLElement>('.dialog-image')!;
  const name = portrait.querySelector('b')!;
  const nextButton = mask.querySelector<HTMLButtonElement>('.dialog-next')!;
  let index = 0;
  const preferences = getPreferences();
  page.hidden = !preferences.dialoguePage;

  function render(): void {
    const line = lines[index];
    const url = line.residentId ? portraits[line.residentId] : undefined;
    speaker.textContent = line.speaker || '小馆见闻';
    text.textContent = line.text;
    page.textContent = `${index + 1} / ${lines.length}`;
    portrait.hidden = !url || !preferences.dialoguePortrait;
    image.style.backgroundImage = !portrait.hidden ? `url("${url}")` : '';
    name.textContent = line.speaker;
    nextButton.textContent = index + 1 === lines.length ? '结束 ↵' : '继续 ↵';
  }

  function close(finished: boolean): void {
    window.removeEventListener('keydown', onKey, true);
    mask.remove();
    setLocked(false);
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    if (finished) onDone?.();
  }

  function next(): void { if (++index < lines.length) render(); else close(true); }

  function onKey(event: KeyboardEvent): void {
    if (!['Escape', 'Enter', 'Space', 'KeyE', 'Tab', 'KeyI'].includes(event.code)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat || event.code === 'KeyI' || event.code === 'Tab') return;
    if (event.code === 'Escape') close(false);
    else next();
  }

  nextButton.addEventListener('click', next);
  window.addEventListener('keydown', onKey, true);
  render();
  nextButton.focus({ preventScroll: true });
}
