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
import { openSettings, playReminderSound } from './ui/settings';
import { isLocked, setLocked } from './core/runtime';
import { getPreferences } from './core/preferences';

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
on('business-reminder', ({ kind, text, tone }) => {
  const preferences = getPreferences();
  if (!preferences[kind]) return;
  toast.show(text, tone);
  if (preferences.reminderSound) playReminderSound();
});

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

function showSettings(): void {
  if (isLocked() || screenRoot.querySelector('.modal-mask')) return;
  const inGame = phaserGame !== null;
  openSettings(inGame ? uiRoot : screenRoot, stage, inGame ? () => {
    persist();
    stopGame();
    showTitle();
  } : undefined);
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
    onSettings: showSettings,
    onLeave: () => openModal(screenRoot, {
      title: '离开游戏',
      body: '<p>可以关闭这个浏览器标签页。已有存档会保留。</p>',
      okText: '返回菜单',
    }),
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
