import Phaser from 'phaser';
import './styles.css';
import './ui/panels.css';
import './ui/titlePaper.css';
import planningPortrait from '../assets/credits-bingjuanyu.jpg';
import programmingPortrait from '../assets/credits-zhigeng.jpg';
import artPortrait from '../assets/credits-shujuxian.jpg';
import theme from './config/theme.json';
import { isTable } from './config/restaurantLayout';
import { RestaurantScene } from './game/scenes/RestaurantScene';
import { PlazaScene } from './game/scenes/PlazaScene';
import { on } from './bridge';
import { createState, setState, clearSave, loadSave, persist, getState } from './core/state';
import type { GameState } from './core/state';
import { renderTitle } from './ui/title';
import { renderCharacter } from './ui/character';
import { mountHud, type HudApi } from './ui/hud';
import { mountToast, type ToastApi } from './ui/toast';
import { openModal } from './ui/modal';
import { openDialogue } from './ui/dialogue';
import { openShop } from './ui/shop';
import { openInventory, toggleTool } from './ui/inventory';
import { openResidentGuide } from './ui/residentGuide';
import { openBusiness } from './ui/business';
import { openSettings, playReminderSound } from './ui/settings';
import { isLocked, setLocked } from './core/runtime';
import { getPreferences, savePreferences } from './core/preferences';
import { makeBackgroundMusic } from './ui/backgroundMusic';
import type { PlayArea } from './bridge';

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
const music=makeBackgroundMusic();
let musicArea:PlayArea='restaurant';
window.addEventListener('pointerdown',music.gesture);
window.addEventListener('keydown',music.gesture);
on('scene-map',({area})=>{
  musicArea=area;
  const s=getState();music.sync(area,s.business.phase,s.minutes,s.day);
});
let musicEnabled=false;
on('hud',()=>{
  if(phaserGame && musicEnabled!==getPreferences().music) {
    musicEnabled=getPreferences().music;
    const s=getState();
    if(musicEnabled) music.begin(musicArea,s.business.phase,s.minutes,s.day);
    else music.stop();
  }
  if(phaserGame){const s=getState();music.sync(musicArea,s.business.phase,s.minutes,s.day);}
});

const toast: ToastApi = mountToast(toastRoot);
on('casting',({active})=>toastRoot.classList.toggle('casting',active));
on('toast', ({ text, tone }) => toast.show(text, tone));
on('business-reminder', ({ kind, text, tone }) => {
  const preferences = getPreferences();
  if (!preferences[kind]) return;
  toast.show(text, tone);
  if (preferences.reminderSound) playReminderSound();
});

// 对话与店铺挂在 uiRoot 上：切场景时它们不跟 Phaser 一起被销毁
on('dialogue', ({ lines, after, anchors }) => {
  openDialogue(uiRoot, lines, () => {
    if (after?.kind === 'shop') openShop(uiRoot, after.id);
  }, { season: getState().season, anchors });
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
  if (/^Digit[0-9]$/.test(event.code) && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && !screenRoot.querySelector('.modal-mask')) {
    const slot=(Number(event.code.slice(-1))+9)%10;
    if(musicArea!=='plaza'||!toggleTool(slot))openInventory(uiRoot,slot);
    return;
  }
  switch (event.code) {
    case 'KeyI': showInventory(); break;
    case 'KeyM':
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      savePreferences({ ...getPreferences(), miniMap: !getPreferences().miniMap });
      break;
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
  music.stop();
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
        onConfirm: (profile, season) => startGame(createState(profile, season)),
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
          <dl class="credits-team">
            <div><dt>策划</dt><dd><img src="${planningPortrait}" alt="" />饼卷鱼</dd></div>
            <div><dt>程序</dt><dd><img src="${programmingPortrait}" alt="" />zhigeng</dd></div>
            <div><dt>美术</dt><dd><img src="${artPortrait}" alt="" />数据线</dd></div>
          </dl>
          <p class="credits-note">以上为主要分工，三位成员均有跨岗位参与。</p>
          <dl class="credits-details">
            <div><dt>AI 协助</dt><dd>Codex、DeepSeek Harness</dd></div>
            <div><dt>开发工具</dt><dd>Phaser 3.90 · Vite · TypeScript</dd></div>
          </dl>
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
  musicArea='restaurant';
  musicEnabled=getPreferences().music;
  if(musicEnabled) music.begin(musicArea,state.business.phase,state.minutes,state.day);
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
