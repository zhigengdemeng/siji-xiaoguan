import { foodCells } from '../config/foodArt';
import { dailySupply, MENU, requirements, STAFF, STAFF_ROLES, type Staffer } from '../core/business';
import type { GameState } from '../core/state';
import { countOf, ingredientName, INGREDIENTS } from '../core/inventory';
import { employeeArt } from './businessCatalogArt';
import './businessCatalog.css';

const coin = '<i class="catalog-coin" aria-hidden="true"></i>';
const lock = `<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true">
  <path d="M4 7V5a4 4 0 1 1 8 0v2h2v8H2V7zm2 0h4V5a2 2 0 1 0-4 0z"/>
</svg>`;

export function foodIcon(id: string): string {
  const cell = foodCells.indexOf(id);
  if (cell < 0) return '';
  return `<i class="food-art" aria-hidden="true" style="background-position:${cell % 4 * 100 / 3}% ${Math.floor(cell / 4) * 50}%"></i>`;
}

export function renderMenuPage(selected: string): string {
  const recipe = MENU.find(({ id }) => id === selected) ?? MENU[0];
  const inputs = requirements(recipe).map(({ id, qty }) => ({ id, qty, held: countOf(id) }));
  return `<section class="catalog-section" aria-label="小馆菜单">
    <div class="menu-book">
      <section class="menu-list">
      <h4>今日菜谱</h4>
      <ul class="menu-cards">
        ${MENU.map(({ id, name, price }) => `<li data-dish="${id}" class="menu-card">
          <button type="button" class="menu-select" data-action="dish:${id}" aria-pressed="${id === recipe.id}">
            ${foodIcon(id)}
            <span class="menu-card-copy"><strong>${name}</strong><span class="catalog-price">${coin}${price} 金币</span></span>
          </button>
        </li>`).join('')}
      </ul>
      </section>
      <section class="menu-recipe" aria-label="菜谱">
        <div class="recipe-art">${foodIcon(recipe.id)}</div>
        <h4>${recipe.name}</h4>
        <div class="recipe-subtitle"><span>可做 ${Math.min(...inputs.map(({ held, qty }) => Math.floor(held / qty)))} 份</span><span>持有 / 所需</span></div>
        <ul>${inputs.map(({ id, held, qty }) => `<li data-short="${held < qty}"><span>${foodIcon(id)} ${ingredientName(id)}</span><strong>${held} / ${qty}</strong></li>`).join('')}</ul>
      </section>
      <section class="menu-stock">
        <h4>食材库存</h4>
        <ul>${INGREDIENTS.map(({ id, name }) => `<li class="${inputs.some(item => item.id === id) ? 'required' : ''}">
          ${foodIcon(id)}<span>${name}</span><b>${countOf(id)}</b>
        </li>`).join('')}</ul>
      </section>
    </div>
  </section>`;
}

function staffCard(person: Staffer, state: GameState, recruit: boolean, locked: boolean): string {
  const blocked = locked ? '待解锁' : state.business.phase === 'closed' ? '今日已打烊' : state.gold < person.fee ? '金币不足' : '';
  const supply = dailySupply(person.id, state.season);
  const duty = state.business.phase === 'open' ? '在岗' : '待班';
  return `<li class="staff-card" data-person="${person.id}">
    <span class="staff-portrait" data-role="${person.roleId}" aria-hidden="true">${employeeArt(person.id)}</span>
    <div class="staff-card-copy">
      <strong>${person.name}</strong><span class="staff-skill">${person.skill}</span>
      <small>${person.effect}</small>
      ${supply ? `<small class="daily-stock">次日起每日 · ${ingredientName(supply)} ×1</small>` : ''}
    </div>
    <div class="staff-card-action">
      ${recruit ? `<span class="catalog-price">${coin}${person.fee} 金币</span>
        <button type="button" class="game-button" data-action="hire:${person.id}" ${blocked ? 'disabled' : ''}
          aria-label="${blocked || `聘用${person.name}，${person.fee} 金币`}">${blocked || '聘用'}</button>`
        : `<span class="staff-status" data-duty="${duty}">${duty}</span>`}
    </div>
  </li>`;
}

export function renderStaffPage(state: GameState, recruit: boolean): string {
  const staff = state.business.staff;
  const groups = STAFF_ROLES.map((role) => {
    const roster = STAFF.filter((person) => person.roleId === role.id);
    const people = roster.filter((person) => recruit !== staff.includes(person.id));
    if (!recruit && !people.length) return '';

    const alreadyHired = roster.length > 0 && people.length === 0;
    const locked = recruit && !alreadyHired && !role.unlocked(state);
    const hint = locked ? role.hint : alreadyHired ? '本岗位暂无其他候选人。' : '暂时没有候选人。';
    return `<section class="staff-group" data-role-group="${role.id}" data-locked="${locked}">
      <h4>${role.label} <small>${role.area}</small>${locked ? `<span>${lock} 未解锁</span>` : ''}</h4>
      ${locked ? `<p class="staff-hint">${hint}</p>` : ''}
      ${people.length ? `<ul>${people.map((person) => staffCard(person, state, recruit, locked)).join('')}</ul>`
        : `<p class="staff-hint">${hint}</p>`}
    </section>`;
  }).join('');
  return `<section class="catalog-section" aria-label="${recruit ? '可招募岗位' : '已聘员工'}">
    <div class="staff-toolbar">
      <div class="staff-switch" role="group" aria-label="员工列表">
        <button type="button" class="game-button" data-action="roster" aria-pressed="${!recruit}">已聘员工 <span>${staff.length}</span></button>
        <button type="button" class="game-button" data-action="recruit" aria-pressed="${recruit}">招募</button>
      </div>
      <span class="catalog-price staff-wallet" aria-label="手头金币：${state.gold}">${coin}${state.gold} 金币</span>
    </div>
    <div class="staff-groups">
      ${groups || '<p class="staff-empty">还没有员工。开店时可以先自己招呼客人。</p>'}
    </div>
  </section>`;
}
