import { defaultPreferences, getPreferences, savePreferences, type Preferences } from '../core/preferences';
import { dishIcon } from './businessCatalogArt';
import { openGamePanel } from './gamePanel';
import './settings.css';

const tabs = ['营业提示', '声音', '对话', '操作'] as const;
const switches: ReadonlyArray<ReadonlyArray<readonly [keyof Preferences, string, string]>> = [
  [['newOrder', '新订单提醒', '▤'], ['lowIngredients', '食材不足提醒', '✿'],
    ['cookingDone', '烹饪完成提醒', dishIcon('vegetable_soup')], ['served', '出餐提醒', '♢']],
  [['reminderSound', '营业提示音', '♪']],
  [['dialoguePortrait', '显示人物立绘', '◈'], ['dialoguePage', '显示对话页码', '▤']],
  [['sprint', '按住 Shift 跑步', '⇧'], ['miniMap', '显示小地图（M）', '▧']],
];

let audio: AudioContext | undefined;

function settingsAudio(): AudioContext | undefined {
  if (!window.AudioContext) return undefined;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') void audio.resume().catch(() => {});
  return audio;
}

export function playReminderSound(): void {
  const context = settingsAudio();
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(660, now);
  oscillator.frequency.setValueAtTime(880, now + 0.085);
  gain.gain.setValueAtTime(0.075, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(now + 0.23);
}

export function openSettings(parent: HTMLElement, stage: HTMLElement, backToTitle?: () => void): void {
  const panel = openGamePanel(parent, '游戏设置');
  if (!panel) return;
  const { body, close } = panel;
  const frame = body.parentElement!;
  frame.classList.add('settings-panel');
  if (!backToTitle) frame.parentElement?.classList.add('settings-title-mask');
  frame.querySelector('[data-close]')!.textContent = '×';
  frame.querySelector('[data-close]')!.setAttribute('aria-label', '关闭设置');
  frame.querySelector('h3')!.insertAdjacentHTML('afterbegin', dishIcon('vegetable_soup'));
  let tab = 0;
  let draft = { ...getPreferences() };

  function render(): void {
    body.innerHTML = `
      <nav class="settings-tabs" aria-label="设置分类">
        ${tabs.map((label, index) => `<button type="button" data-tab="${index}" aria-pressed="${tab === index}">${label}</button>`).join('')}
      </nav>
      <div class="settings-options">
        ${switches[tab].map(([key, label, icon]) => `<button type="button" class="settings-option" role="switch"
          data-pref="${key}" aria-checked="${draft[key]}">
          <span class="settings-icon" aria-hidden="true">${icon}</span><span>${label}</span><span class="settings-switch" aria-hidden="true"></span>
        </button>`).join('')}
        ${tab === 1 ? '<button type="button" class="settings-button" data-sample>试听提示音</button>' : ''}
        ${tab === 3 ? `<div class="settings-keys">
          <span>移动 <kbd>WASD</kbd> <kbd>方向键</kbd></span><span>互动 <kbd>E</kbd></span>
          <span>装修 <kbd>R</kbd></span><span>营业手册 <kbd>B</kbd></span><span>材料袋 <kbd>I</kbd></span>
          <button type="button" class="settings-button" data-fullscreen ${document.fullscreenEnabled ? '' : 'disabled'}>切换全屏</button>
        </div>` : ''}
      </div>
      <div class="settings-actions">
        ${backToTitle ? '<button type="button" class="settings-button" data-title>保存并回标题</button>' : ''}
        <button type="button" class="settings-button" data-defaults>恢复默认</button>
        <button type="button" class="settings-button settings-primary" data-save>保存设置</button>
      </div>
      <p class="settings-status" role="status" hidden></p>`;
  }

  function status(message: string): void {
    const note = body.querySelector<HTMLElement>('.settings-status')!;
    note.hidden = false;
    note.textContent = message;
  }

  body.addEventListener('click', async (event) => {
    const button = (event.target as HTMLElement).closest('button');
    if (!button) return;
    const key = button.dataset.pref as keyof Preferences | undefined;
    if (key) {
      draft[key] = !draft[key];
      button.setAttribute('aria-checked', String(draft[key]));
    } else if (button.dataset.tab !== undefined) {
      tab = Number(button.dataset.tab);
      render();
      body.querySelector<HTMLButtonElement>(`[data-tab="${tab}"]`)?.focus();
    } else if (button.hasAttribute('data-defaults')) {
      draft = { ...defaultPreferences };
      render();
      body.querySelector<HTMLButtonElement>('[data-defaults]')?.focus();
      status('已恢复默认值，保存后生效。');
    } else if (button.hasAttribute('data-save')) {
      if (draft.reminderSound) settingsAudio();
      if (savePreferences(draft)) close();
      else status('浏览器无法保存设置。');
    } else if (button.hasAttribute('data-title')) {
      if (!savePreferences(draft)) {
        status('浏览器无法保存设置。');
        return;
      }
      close();
      backToTitle?.();
    } else if (button.hasAttribute('data-sample')) {
      playReminderSound();
    } else if (button.hasAttribute('data-fullscreen')) {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await stage.requestFullscreen();
      } catch {
        status('当前窗口无法切换全屏。');
      }
    }
  });
  render();
}
