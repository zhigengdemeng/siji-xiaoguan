import titleBgUrl from '../../assets/title-bg.png';
import { drawTitleArt } from './titleArt';

export interface TitleHandlers {
  onStart: () => void;
  onHelp: () => void;
  onCredits: () => void;
  onReset: () => void;
  onResidents: () => void;
  canContinue: boolean;
}

/** 三个按钮在画面里的纵向位置（百分比），与底图上的四个木牌一一对应。 */
const MENU_TOPS = ['55.85%', '65.30%', '74.55%', '84.00%'];

export function renderTitle(root: HTMLElement, handlers: TitleHandlers): void {
  root.innerHTML = `
    <div class="title-screen">
      <canvas class="title-art" aria-hidden="true"></canvas>
      <img class="title-bg" src="${titleBgUrl}" alt="" aria-hidden="true" />
      <div class="title-shade"></div>
      <div class="title-content">
        <div class="sign">
          <h1>四季小馆</h1>
          <p>FOUR SEASONS · 营业试玩</p>
        </div>
        <div class="menu">
          <button data-act="start" style="top:${MENU_TOPS[0]}"><i>▶</i>${handlers.canContinue ? '继续游戏' : '开始游戏'}</button>
          <button data-act="help" style="top:${MENU_TOPS[1]}"><i>✦</i>操作说明</button>
          <button data-act="credits" style="top:${MENU_TOPS[2]}"><i>☰</i>制作人员</button>
          <button data-act="reset" style="top:${MENU_TOPS[3]}"><i>⟲</i>清空存档</button>
        </div>
      </div>
      <button type="button" class="resident-entry resident-entry-title" data-act="residents">居民手册</button>
      <div class="title-foot">从第一位客人开始</div>
    </div>
  `;

  // 底图：assets/title-bg.png 存在就用它；加载失败就退回 canvas 手绘图
  const img = root.querySelector<HTMLImageElement>('.title-bg');
  img?.addEventListener('error', () => img.remove());

  const canvas = root.querySelector<HTMLCanvasElement>('.title-art');
  if (canvas) drawTitleArt(canvas);

  root.querySelector<HTMLButtonElement>('[data-act="start"]')?.addEventListener('click', handlers.onStart);
  root.querySelector<HTMLButtonElement>('[data-act="help"]')?.addEventListener('click', handlers.onHelp);
  root.querySelector<HTMLButtonElement>('[data-act="credits"]')?.addEventListener('click', handlers.onCredits);
  root.querySelector<HTMLButtonElement>('[data-act="reset"]')?.addEventListener('click', handlers.onReset);
  root.querySelector<HTMLButtonElement>('[data-act="residents"]')?.addEventListener('click', handlers.onResidents);
}

export function clearTitle(root: HTMLElement): void {
  root.innerHTML = '';
}
