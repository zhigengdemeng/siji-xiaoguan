import Phaser from 'phaser';
import './styles.css';
import theme from './config/theme.json';
import { RestaurantScene } from './game/scenes/RestaurantScene';
import { PlazaScene } from './game/scenes/PlazaScene';
import { on } from './bridge';
import { createState, setState, clearSave } from './core/state';
import type { Profile } from './core/state';
import { renderTitle } from './ui/title';
import { renderCharacter } from './ui/character';
import { mountHud, type HudApi } from './ui/hud';
import { mountToast, type ToastApi } from './ui/toast';
import { openModal } from './ui/modal';
import { openDialogue } from './ui/dialogue';
import { openShop } from './ui/shop';
import { openResidentGuide } from './ui/residentGuide';
import { inventoryList, seasonLabel } from './core/inventory';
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

function openInventory(): void {
  if (document.activeElement instanceof HTMLInputElement) return;
  const list = inventoryList();
  const rows = list
    .map(
      (line) =>
        `<li><b>${line.name}</b> × ${line.count}<span class="muted">　${seasonLabel(line.season)} · 保质 ${line.shelfDays} 天</span></li>`,
    )
    .join('');
  openModal(screenRoot, {
    title: `材料袋（${list.length} 种）`,
    body: rows ? `<ul>${rows}</ul>` : '<p>空的。去广场找米娅买点东西吧。</p>',
  });
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyI') openInventory();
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
    onResidents: showResidentGuide,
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
          <p>V0.2：能出门、能进货、能攒下一顿的材料。做菜与营业还在路上。</p>
        `,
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
      toast.show('存档已清空，下次从头开始', 'good');
    },
  });
}

function startGame(profile: Profile): void {
  screenRoot.innerHTML = '';
  clearSave();
  setState(createState(profile));
  hud = mountHud(uiRoot, showResidentGuide);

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

  toast.show(`欢迎回来，${profile.name}`, 'good');
}

on('exit-to-title', () => {
  stopGame();
  showTitle();
});

showTitle();
