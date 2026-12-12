import { SKILLS } from '../core/skills';
import { seasons, type Season } from '../core/seasons';
import type { Gender, Profile } from '../core/state';
import { protagonistArt } from '../config/protagonists';
import titleBgUrl from '../../assets/title-menu.png';

export interface CharacterHandlers {
  onConfirm: (profile: Profile, season: Season) => void;
  onBack: () => void;
}

const GENDERS: { id: Gender; label: string }[] = [
  { id: 'female', label: '女' },
  { id: 'male', label: '男' },
  { id: 'none', label: '不指定' },
];

export function renderCharacter(root: HTMLElement, handlers: CharacterHandlers): void {
  let gender: Gender = 'female';
  let skillId = 'knife';
  let season: Season = 'spring';
  let choosingSeason = false;

  const skillCards = SKILLS.map(
    (skill) => `
      <button type="button" class="skill" data-skill="${skill.id}" aria-pressed="${skill.id === skillId}">
        <small>${skill.line}</small><b>${skill.name}</b>
      </button>
    `,
  ).join('');

  root.innerHTML = `
    <div class="create-screen">
      <img class="create-backdrop" src="${titleBgUrl}" alt="" />
      <form class="title-paper create-paper" aria-labelledby="create-title">
        <header class="title-paper-head"><h2 id="create-title">开张之前</h2></header>
        <div class="create-body">
          <section class="create-keeper" aria-label="店主资料">
            <div class="character-preview"><img src="${protagonistArt(gender).url}" alt="女主角预览" /></div>
            <div class="pills" role="group" aria-label="店主外观">
              ${GENDERS.map(
                (item) => `<button type="button" class="pill" data-gender="${item.id}" aria-pressed="${item.id === gender}">${item.label}</button>`,
              ).join('')}
            </div>
            <label for="name-input">店主名字</label>
            <input class="text-input" id="name-input" maxlength="12" value="阿柚" />
          </section>
          <section class="create-skills" aria-labelledby="skills-title">
            <h3 id="skills-title">初始本领 <small>选一项</small></h3>
            <div class="skill-grid" role="group" aria-labelledby="skills-title">${skillCards}</div>
            <p class="skill-description" aria-live="polite">${SKILLS.find((skill) => skill.id === skillId)?.desc ?? ''}</p>
            <small class="skill-pending">本领效果将在后续版本启用。</small>
          </section>
        </div>
        <div class="season-picker" role="group" aria-label="开局季节" hidden>
          ${seasons.map(({ id, name, caption }) => `<button type="button" class="season-option" data-season="${id}" aria-pressed="${id === season}">
             <span class="season-picture" aria-hidden="true"></span><strong>${name}季</strong><span>${caption}</span>
          </button>`).join('')}
        </div>
        <div class="title-paper-actions">
          <button type="button" class="title-paper-button" data-act="back">返回</button>
          <button type="submit" class="title-paper-button primary" data-act="start">选择季节</button>
        </div>
      </form>
    </div>
  `;

  const preview = root.querySelector<HTMLImageElement>('.character-preview img')!;
  const genderButtons = root.querySelectorAll<HTMLButtonElement>('[data-gender]');
  genderButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.gender as Gender;
      gender = next;
      preview.src = protagonistArt(next).url;
      preview.alt = next === 'male' ? '男主角预览' : next === 'female' ? '女主角预览' : '默认角色预览';
      genderButtons.forEach((item) => {
        const selected = item.dataset.gender === next;
        item.setAttribute('aria-pressed', String(selected));
      });
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-skill]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.skill ?? 'knife';
      skillId = next;
      root.querySelectorAll<HTMLButtonElement>('[data-skill]').forEach((item) => {
        item.setAttribute('aria-pressed', String(item.dataset.skill === next));
      });
      root.querySelector('.skill-description')!.textContent = SKILLS.find((skill) => skill.id === next)?.desc ?? '';
    });
  });

  const seasonButtons = root.querySelectorAll<HTMLButtonElement>('[data-season]');
  seasonButtons.forEach((button) => button.addEventListener('click', () => {
    season = button.dataset.season as Season;
    seasonButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  }));

  const submit = root.querySelector<HTMLButtonElement>('[data-act="start"]')!;
  function showSeasonStep(visible: boolean): void {
    choosingSeason = visible;
    root.querySelector<HTMLElement>('.create-body')!.hidden = visible;
    root.querySelector<HTMLElement>('.season-picker')!.hidden = !visible;
    root.querySelector('#create-title')!.textContent = visible ? '选择开局季节' : '开张之前';
    submit.textContent = visible ? '开始经营' : '选择季节';
    if (visible) root.querySelector<HTMLButtonElement>('[data-season][aria-pressed="true"]')?.focus();
    else submit.focus();
  }
  root.querySelector<HTMLButtonElement>('[data-act="back"]')?.addEventListener('click', () => {
    if (choosingSeason) showSeasonStep(false);
    else handlers.onBack();
  });

  root.querySelector('form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!choosingSeason) { showSeasonStep(true); return; }
    const nameInput = root.querySelector<HTMLInputElement>('#name-input');
    const name = (nameInput?.value ?? '').trim() || '阿柚';
    handlers.onConfirm({ name, gender, skillId }, season);
  });
}
