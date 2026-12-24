import { gearIcon, fishIcon } from './fishIcons';
import { icon } from './farmBench';
import { foodIcon } from './businessCatalog';
import { RODS, FISH } from '../core/fishing';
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

  const badges:Record<string,string>={
    knife:`<svg aria-hidden="true" viewBox="0 0 20 20" shape-rendering="crispEdges">
      <path fill="#502b21" d="M1 14h2v-2h2v-2h2V8h2V6h2V4h2V2h3v2h2v2h2v3h-2v2h-2v2h-2v2h-3v-2H9v2H7v2H5v2H1Z"/>
      <path fill="#d58539" d="M2 15h2v-2h2v-2h1v3H6v2H4v2H2Z"/>
      <path fill="#8ba1ad" d="M8 9h2V7h2V5h2V3h1v2h2v2h2v1h-2v2h-2v2h-2v2h-1v-2h-2v-2H8Z"/>
      <path fill="#fff9df" d="M11 12h2v-2h2V8h2V6h1v3h-2v2h-2v2h-3Z"/><path fill="#62473a" d="M13 5h2v2h-2Z"/></svg>`,fire:foodIcon('vegetable_soup'),eye:foodIcon('mushroom'),
    hands:foodIcon('berry'),green:foodIcon('carrot'),woodcraft:icon('axe'),angler:fishIcon(FISH[0]),
    ledger:`<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">
      <path fill="#633920" d="M5 1h6v1h2v2h2v8h-2v2h-2v1H5v-1H3v-2H1V4h2V2h2Z"/>
      <path fill="#dd7823" d="M5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2Z"/>
      <path fill="#ffce49" d="M5 2h6v1h1v2h1v6h-2v1H5v-1H3V5h1V3h1Z"/>
      <path fill="#fff6a3" d="M5 3h5v1H6v1H5v2H4V5h1Z"/><path fill="#ae5725" d="M6 6h4v4H6Z"/></svg>`,
  };
  const skillCards = SKILLS.map(
    (skill) => `
      <button type="button" class="skill" aria-label="${skill.line} · ${skill.name}" data-skill="${skill.id}" aria-pressed="${skill.id === skillId}">
        ${badges[skill.id]}<b>${skill.name}</b>
      </button>
    `,
  ).join('');

  root.innerHTML = `
    <div class="create-screen">
      <img class="create-backdrop" src="${titleBgUrl}" alt="" />
      <form class="title-paper create-paper" aria-labelledby="create-title">
        <header class="title-paper-head"><h2 id="create-title">店主手册</h2><span class="create-progress">第一步 · 店主资料</span></header>
        <div class="create-body">
          <section class="create-keeper" aria-label="店主资料">
            <div class="keeper-scene"><div class="character-preview"><img src="${protagonistArt('female').url}" alt="女主角预览" /><img src="${protagonistArt('male').url}" alt="男主角预览" hidden /></div></div>
            <div class="pills" role="group" aria-label="店主外观">
              ${GENDERS.map(
                (item) => `<button type="button" class="pill" data-gender="${item.id}" aria-pressed="${item.id === gender}">${item.label}</button>`,
              ).join('')}
            </div>
            <label for="name-input">店主名字</label>
            <input class="text-input" id="name-input" maxlength="12" value="阿柚" />
          </section>
          <section class="create-skills" aria-labelledby="skills-title">
            <h3 id="skills-title">初始本领 <small>任选一项</small></h3>
            <div class="skill-grid" role="group" aria-labelledby="skills-title">${skillCards}</div>
            <p class="skill-description" aria-live="polite">${SKILLS.find((skill) => skill.id === skillId)?.desc ?? ''}</p>
            <fieldset class="starter-tackle"><legend>随身鱼竿</legend>
              ${RODS.slice(0,2).map((rod,i)=>`<label>
                <input type="radio" name="starter-rod" value="${i}" ${i===0?'checked':''}>
                ${gearIcon('rod',i)}<span><b>${rod.name}</b><small>${i?'灵敏，易遇珍鱼':'平稳，容易控竿'}</small></span>
              </label>`).join('')}
            </fieldset>
          </section>
        </div>
        <div class="season-picker" role="group" aria-label="开局季节" inert hidden>
          ${seasons.map(({ id, name }) => `<button type="button" class="season-option" data-season="${id}" aria-pressed="${id === season}">
             <span class="season-picture" aria-hidden="true"></span><strong>${name}季</strong>
          </button>`).join('')}
          <p class="season-caption" aria-live="polite">${seasons.find(s=>s.id===season)?.caption}</p>
        </div>
        <div class="title-paper-actions">
          <button type="button" class="title-paper-button" data-act="back">返回</button>
          <button type="submit" class="title-paper-button primary" data-act="start">选择季节</button>
        </div>
      </form>
    </div>
  `;

  const previews = root.querySelectorAll<HTMLImageElement>('.character-preview img');
  const genderButtons = root.querySelectorAll<HTMLButtonElement>('[data-gender]');
  genderButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.gender as Gender;
      gender = next;
      previews[0].hidden = next === 'male';
      previews[1].hidden = next !== 'male';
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

  for(const group of Array.from(root.querySelectorAll<HTMLElement>('.skill-grid,.pills,.season-picker'))){
    group.addEventListener('keydown',event=>{
      if(!event.key.startsWith('Arrow')||event.altKey||event.ctrlKey||event.metaKey)return;
      const buttons=Array.from(group.querySelectorAll('button'));
      const index=buttons.findIndex(button=>button===event.target);
      if(index<0)return;
      const rowSize=buttons.filter(button=>button.offsetTop===buttons[0].offsetTop).length;
      const columns=rowSize===buttons.length?1:rowSize;
      const delta=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:event.key==='ArrowDown'?columns:-columns;
      event.preventDefault();
      const next=buttons[(index+delta+buttons.length)%buttons.length];
      next.focus();
      next.click();
    });
  }

  const seasonButtons = root.querySelectorAll<HTMLButtonElement>('[data-season]');
  seasonButtons.forEach((button) => button.addEventListener('click', () => {
    season = button.dataset.season as Season;
    root.querySelector('.season-caption')!.textContent=seasons.find(s=>s.id===season)!.caption;
    seasonButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  }));

  const submit = root.querySelector<HTMLButtonElement>('[data-act="start"]')!;
  function showSeasonStep(visible: boolean): void {
    choosingSeason = visible;
    root.querySelector<HTMLElement>('.create-progress')!.textContent=visible?'第二步 · 开局季节':'第一步 · 店主资料';
    for (const [selector, inactive] of [['.create-body', visible], ['.season-picker', !visible]] as const) {
      const page = root.querySelector<HTMLElement>(selector)!;
      page.inert = inactive;
      page.hidden = inactive;
    }
    root.querySelector<HTMLElement>('.keeper-scene')!.dataset.season=season;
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
    handlers.onConfirm({ name, gender, skillId, starterRod:Number(root.querySelector<HTMLInputElement>('[name="starter-rod"]:checked')!.value) }, season);
  });
}
