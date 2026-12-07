import Phaser from 'phaser';
import './styles.css';
import theme from './config/theme.json';
import { RestaurantScene } from './game/scenes/RestaurantScene';
import { on } from './bridge';
import { createState, setState, clearSave } from './core/state';
import type { Profile } from './core/state';
import { renderTitle } from './ui/title';
import { renderCharacter } from './ui/character';
import { mountHud, type HudApi } from './ui/hud';
import { mountToast, type ToastApi } from './ui/toast';
import { openModal } from './ui/modal';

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

function stopGame(): void {
  hud?.dispose();
  hud = null;
  phaserGame?.destroy(true);
  phaserGame = null;
  uiRoot.innerHTML = '';
}

function showTitle(): void {
  renderTitle(screenRoot, {
    onStart: () => {
      renderCharacter(screenRoot, {
        onBack: () => showTitle(),
        onConfirm: (profile: Profile) => startGame(profile),
      });
    },
    onHelp: () => {
      openModal(screenRoot, {
        title: '操作说明',
        body: `
          <ul>
            <li><span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span> 或方向键：走动</li>
            <li><span class="kbd">E</span>：和身边的东西交互</li>
            <li><span class="kbd">Esc</span>：回标题界面</li>
          </ul>
          <p>V0.1 只验证三件事：能不能走、能不能碰、碰了有没有反应。</p>
        `,
      });
    },
    onCredits: () => {
      openModal(screenRoot, {
        title: '制作人员',
        body: `
          <p>策划：你</p>
          <p>程序：AI 协助（V0.1 骨架）</p>
          <p>美术：还没开始，画面全是占位色块</p>
          <p>引擎：Phaser 3.90 · Vite · TypeScript</p>
        `,
      });
    },
  });
}

function startGame(profile: Profile): void {
  screenRoot.innerHTML = '';
  clearSave();
  setState(createState(profile));
  hud = mountHud(uiRoot);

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
    scene: [RestaurantScene],
  });

  toast.show(`欢迎回来，${profile.name}`, 'good');
}

on('exit-to-title', () => {
  stopGame();
  showTitle();
});

showTitle();
