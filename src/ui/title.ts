import titleBgUrl from '../../assets/title-menu.png';
import './titleGarden.css';

export interface TitleHandlers {
  onStart: () => void;
  onSettings: () => void;
  onCredits: () => void;
  onReset: () => void;
  onResidents: () => void;
  onLeave: () => void;
  canContinue: boolean;
}

export function renderTitle(root: HTMLElement, handlers: TitleHandlers): void {
  const entries = [
    ['start', handlers.canContinue ? '继续游戏' : '开始游戏', handlers.onStart, 35],
    ['residents', '图鉴手册', handlers.onResidents, 43.2],
    ['settings', '游戏设置', handlers.onSettings, 50.6],
    ['credits', '制作人员', handlers.onCredits, 58],
    ['leave', '离开游戏', handlers.onLeave, 65.4],
    ['reset', '清空存档', handlers.onReset, 75.3],
  ] as const;
  root.innerHTML = `
    <div class="title-screen">
      <img class="title-bg" src="${titleBgUrl}" alt="" aria-hidden="true" />
      <div class="title-line-cover" aria-hidden="true"><img class="title-bg" src="${titleBgUrl}" alt="" /></div>
      <div class="title-garden" aria-hidden="true">
        ${[[6, 68], [24, 78], [36, 46], [42, 86], [57, 26], [75, 81], [90, 42], [94, 72]].map(([x, y], i) =>
          `<i style="left:${x}%;top:${y}%;animation-delay:-${i * 1.37}s"></i>`).join('')}
        <span></span>
      </div>
      <h1 class="title-heading">四季小馆</h1>
      <nav class="title-menu" aria-label="主菜单">
        ${entries.map(([action, label, , top]) => `
          <button type="button" data-act="${action}" style="--menu-top:${top}%">
            <span${action === 'start' && handlers.canContinue ? ' class="title-continue"' : ''}>${label}</span>
          </button>`).join('')}
      </nav>
    </div>
  `;

  const img = root.querySelector<HTMLImageElement>('.title-bg');
  img?.addEventListener('error', () => img.parentElement?.classList.add('title-art-missing'));
  for (const [action, , handler] of entries) {
    root.querySelector<HTMLButtonElement>(`[data-act="${action}"]`)?.addEventListener('click', handler);
  }
}

export function clearTitle(root: HTMLElement): void {
  root.innerHTML = '';
}
