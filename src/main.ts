import Phaser from 'phaser';
import './styles.css';
import theme from './config/theme.json';
import { isTable } from './config/restaurantLayout';
import { RestaurantScene } from './game/scenes/RestaurantScene';
import { PlazaScene } from './game/scenes/PlazaScene';
import { on } from './bridge';
import { createState, setState, clearSave, loadSave, persist } from './core/state';
import type { GameState, Profile } from './core/state';
import { renderTitle } from './ui/title';
import { renderCharacter } from './ui/character';
import { mountHud, type HudApi } from './ui/hud';
import { mountToast, type ToastApi } from './ui/toast';
import { openModal } from './ui/modal';
import { openDialogue } from './ui/dialogue';
import { openShop } from './ui/shop';
import { openInventory } from './ui/inventory';
import { openResidentGuide } from './ui/residentGuide';
import { openBusiness } from './ui/business';
import { openGamePanel } from './ui/gamePanel';
import { isLocked, setLocked } from './core/runtime';

function must<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`找不到元素：${selector}`);
  return element;
}

const app = must<HTMLDivElement>('#app');
const stage = document.createElement('div');
stage.className = 'stage';
while (app.firstChild) stage.appendChild(app.firstChild);
app.appendChild(stage);

const gameRoot = must<HTMLDivElement>('#game-root');
const uiRoot = must<HTMLDivElement>('#ui-root');
const screenRoot = must<HTMLDivElement>('#screen-root');
const toastRoot = must<HTMLDivElement>('#toast-root');

let phaserGame: Phaser.Game | null = null;
let hud: HudApi | null = null;

const toast: ToastApi = mountToast(toastRoot);
on('toast', ({ text, tone }) => toast.show(text, tone));

// 对话与店铺挂在 uiRoot 上：切场景时它们不跟 Phaser 一起被销毁
on('dialogue', ({ lines, after }) => {
  openDialogue(uiRoot, lines, () => {
    if (after?.kind === 'shop') openShop(uiRoot, after.id);
  });
});
on('shop', ({ id }) => openShop(uiRoot, id));
on('interact', ({ station }) => {
  if (isTable(station)) {
    openBusiness(uiRoot, station);
    return;
  }
  switch (station) {
    case 'stove': openBusiness(uiRoot, 'kitchen'); break;
    case 'board': openBusiness(uiRoot, 'menu'); break;
    case 'counter': openBusiness(uiRoot, 'shift', true, true); break;
    case 'prep': showInventory(); break;
  }
});
on('shift-ended', () => showBusiness(true));

function showInventory(): void {
  if (!phaserGame || isLocked() || screenRoot.querySelector('.modal-mask')) return;
  openInventory(uiRoot);
}

function showBusiness(inShop = phaserGame?.scene.isActive('Restaurant') ?? false): void {
  if (!phaserGame || isLocked()) return;
  openBusiness(uiRoot, 'shift', inShop);
}

const CONTROLS = `
  <p><b>WASD / 方向键</b> 走动 · <b>按住 Shift</b> 跑步 · <b>E</b> 与附近的人或设施互动</p>
  <p><b>B</b> 营业手册 · <b>I</b> 材料袋 · <b>Esc</b> 关闭面板或打开设置</p>`;

function showSettings(): void {
  if (!phaserGame || isLocked()) return;
  const panel = openGamePanel(uiRoot, '设置');
  if (!panel) return;
  panel.body.innerHTML = `${CONTROLS}<div class="work-action">
    <button type="button" class="game-button" data-fullscreen>切换全屏</button>
    <button type="button" class="game-button" data-title>保存并回标题</button>
  </div>`;
  panel.body.querySelector<HTMLButtonElement>('[data-fullscreen]')!.disabled = !document.fullscreenEnabled;
  panel.body.querySelector('[data-fullscreen]')!.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      toast.show('当前窗口无法切换全屏。', 'warn');
    }
  });
  panel.body.querySelector('[data-title]')!.addEventListener('click', () => {
    panel.close();
    persist();
    stopGame();
    showTitle();
  });
}

window.addEventListener('keydown', (event) => {
  if (!phaserGame || event.repeat || isLocked()) return;
  switch (event.code) {
    case 'KeyI': showInventory(); break;
    case 'KeyB': showBusiness(); break;
    case 'Escape': event.preventDefault(); showSettings(); break;
  }
});

function showResidentGuide(): void {
  if (isLocked() || screenRoot.querySelector('.modal-mask')) return;
  setLocked(true);
  openResidentGuide(screenRoot, () => setLocked(false));
}

function stopGame(): void {
  setLocked(false);
  hud?.dispose();
  hud = null;
  phaserGame?.destroy(true);
  phaserGame = null;
  uiRoot.innerHTML = '';
}

function showTitle(): void {
  renderTitle(screenRoot, {
    canContinue: loadSave() !== null,
    onResidents: showResidentGuide,
    onStart: () => {
      const save = loadSave();
      if (save) { startGame(save); return; }
      renderCharacter(screenRoot, {
        onBack: () => showTitle(),
        onConfirm: (profile: Profile) => startGame(createState(profile)),
      });
    },
    onHelp: () => {
      openModal(screenRoot, {
        title: '操作说明',
        body: `${CONTROLS}<p>回小馆开门营业，客人会自己点菜。到灶台做菜，再上菜、收款。</p>`,
      });
    },
    onCredits: () => {
      openModal(screenRoot, {
        title: '制作人员',
        body: `
          <p><strong>策划：</strong>饼卷鱼</p>
          <p><strong>美术：</strong>数据线</p>
          <p><strong>程序：</strong>zhigeng</p>
          <p>以上为主要分工，三位成员均有跨岗位参与。</p>
          <p><strong>AI 协助：</strong>Codex、DeepSeek Harness</p>
          <p><strong>技术：</strong>Phaser 3.90 · Vite · TypeScript</p>
        `,
      });
    },
    onReset: () => {
      clearSave();
      showTitle();
      toast.show('存档已清空，下次从头开始', 'good');
    },
  });
}

function startGame(state: GameState): void {
  screenRoot.innerHTML = '';
  setState(state);
  hud = mountHud(uiRoot, { residents: showResidentGuide, inventory: showInventory, business: () => showBusiness(), settings: showSettings });

  phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: gameRoot,
    width: theme.viewport.width,
    height: theme.viewport.height,
    backgroundColor: theme.colors.ink,
    physics: {
      default: 'arcade',
      arcade: { debug: false },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [RestaurantScene, PlazaScene],
  });

  toast.show(`欢迎回来，${state.profile.name}`, 'good');
}

showTitle();
