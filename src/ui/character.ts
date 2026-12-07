import { SKILLS } from '../core/skills';
import type { Gender, Profile } from '../core/state';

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
        <p class="sub">这些以后都能改。V0.1 只是先把人物立起来，好让地图里有个「你」。</p>

        <div class="field">
          <label>名字</label>
          <input class="text-input" id="name-input" maxlength="12" value="阿柚" />
        </div>

        <div class="field">
          <label>性别</label>
          <div class="pills" id="gender-pills">
            ${GENDERS.map(
              (item) => `<button class="pill${item.id === gender ? ' on' : ''}" data-gender="${item.id}">${item.label}</button>`,
            ).join('')}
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

  root.querySelectorAll<HTMLButtonElement>('[data-gender]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.gender as Gender;
      gender = next;
      root.querySelectorAll<HTMLButtonElement>('[data-gender]').forEach((item) => {
        item.classList.toggle('on', item.dataset.gender === next);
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
