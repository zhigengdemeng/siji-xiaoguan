export interface TitleHandlers {
  onStart: () => void;
  onHelp: () => void;
  onCredits: () => void;
}

export function renderTitle(root: HTMLElement, handlers: TitleHandlers): void {
  root.innerHTML = `
    <div class="title-screen">
      <div class="title-left">
        <div class="sign">
          <h1>四季小馆</h1>
          <p>FOUR SEASONS · V0.1</p>
        </div>
        <div class="menu">
          <button data-act="start">开始游戏</button>
          <button data-act="help">操作说明</button>
          <button data-act="credits">制作人员</button>
        </div>
      </div>
      <div class="title-right">
        <div class="house">
          <span class="window a"></span>
          <span class="window b"></span>
        </div>
      </div>
      <div class="title-foot">V0.1 · 只验证「能走动、能交互、有反馈」 · 画面全是占位色块</div>
    </div>
  `;

  root.querySelector<HTMLButtonElement>('[data-act="start"]')?.addEventListener('click', handlers.onStart);
  root.querySelector<HTMLButtonElement>('[data-act="help"]')?.addEventListener('click', handlers.onHelp);
  root.querySelector<HTMLButtonElement>('[data-act="credits"]')?.addEventListener('click', handlers.onCredits);
}

export function clearTitle(root: HTMLElement): void {
  root.innerHTML = '';
}
