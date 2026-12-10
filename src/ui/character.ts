import { SKILLS } from '../core/skills';
import type { Gender, Profile } from '../core/state';
import { protagonistArt } from '../config/protagonists';

export interface CharacterHandlers {
  onConfirm: (profile: Profile) => void;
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

  const skillCards = SKILLS.map(
    (skill) => `
      <button class="skill${skill.id === skillId ? ' on' : ''}" data-skill="${skill.id}">
        <b>${skill.line} · ${skill.name}</b>
        <span>${skill.desc}</span>
      </button>
    `,
  ).join('');

  root.innerHTML = `
    <div class="create-screen">
      <div class="card">
        <h2>开张之前</h2>
        <p class="sub">给店主取个名字，选好外观和开店的第一项本领。</p>

        <div class="field">
          <label>名字</label>
          <input class="text-input" id="name-input" maxlength="12" value="阿柚" />
        </div>

        <div class="field">
          <label>性别</label>
          <div class="character-choice">
            <div class="pills" id="gender-pills">
              ${GENDERS.map(
                (item) => `<button class="pill${item.id === gender ? ' on' : ''}" data-gender="${item.id}" aria-pressed="${item.id === gender}">${item.label}</button>`,
              ).join('')}
            </div>
            <div class="character-preview"><img src="${protagonistArt(gender).url}" alt="女主角预览" /></div>
          </div>
        </div>

        <div class="field">
          <label>初始技能（一项）</label>
          <div class="skill-grid" id="skill-grid">${skillCards}</div>
        </div>

        <div class="actions">
          <button class="btn ghost" data-act="back">返回</button>
          <button class="btn" data-act="start">开始经营</button>
        </div>
      </div>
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
        item.classList.toggle('on', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-skill]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.skill ?? 'knife';
      skillId = next;
      root.querySelectorAll<HTMLButtonElement>('[data-skill]').forEach((item) => {
        item.classList.toggle('on', item.dataset.skill === next);
      });
    });
  });

  root.querySelector<HTMLButtonElement>('[data-act="back"]')?.addEventListener('click', handlers.onBack);

  root.querySelector<HTMLButtonElement>('[data-act="start"]')?.addEventListener('click', () => {
    const nameInput = root.querySelector<HTMLInputElement>('#name-input');
    const name = (nameInput?.value ?? '').trim() || '阿柚';
    handlers.onConfirm({ name, gender, skillId });
  });
}
