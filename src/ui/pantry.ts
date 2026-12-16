import { seasonInfo } from '../core/seasons';
import { MENU, requirements, type Recipe } from '../core/business';
import { getState, persist } from '../core/state';
import { countOf, findIngredient, inventoryList, seasonLabel } from '../core/inventory';
import { foodIcon } from './businessCatalog';
import './pantry.css';

export function supplies(recipe: Recipe) {
  return requirements(recipe).map(({id,qty}) => {
    const item = findIngredient(id)!;
    const held = countOf(id);
    return { ...item, held, qty, missing: Math.max(0,qty-held) };
  });
}

function ingredientDetail(id: string) {
  const item = findIngredient(id)!;
  const state = getState();
  const season = seasonInfo(state.season);
  const fresh = state.inventory.find(i=>i.id === id)?.fresh;
  const origin = item.source === 'shop' ? '米娅的杂货铺 · '+item.price+' 金币 / 份' : '森林采集 · 参考价 '+item.price+' 金币';
  const tag = item.season === '四季' ? '四季常备' : item.season === season.name ? '当季鲜物' : seasonLabel(item.season)+'时鲜';
  return `<h4>食材小记 <button type="button" data-all>返回菜谱</button></h4>
    <div class="pan-detail">${foodIcon(id)}<div><b>${item.name} ×${countOf(id)}</b> · ${tag}
      <small>${origin}</small><small>保质 ${item.shelfDays} 天${fresh == null ? '' : ' · 新鲜度 '+fresh+'%'}</small></div></div>
    <p class="pan-season">${season.name} · ${season.caption}</p>`;
}

export function pantry(selected = '') {
  const inventory = inventoryList();
  const recipes = MENU.map(recipe => {
    const inputs = supplies(recipe);
    const missing = inputs.filter(i => i.missing);
    const portions = Math.min(...inputs.map(i => Math.floor(i.held / i.qty)));
    return {recipe, missing, portions};
  }).sort((a,b) => b.portions-a.portions || a.missing.length-b.missing.length);
  const cards = recipes.map(({recipe,missing,portions}) => {
    const input = selected && supplies(recipe).find(i=>i.id === selected);
    if (selected && !input) return '';
    const pinned = getState().shoppingRecipe === recipe.id;
    const shortage = missing.map(i => i.name+' ×'+i.missing).join('、');
    const cost = missing.reduce((n,i)=>n+i.price*i.missing,0);
    const buy = missing.length && missing.every(i=>i.source==='shop');
    return `<div class="pan-dish ${portions?'ready':''}">${foodIcon(recipe.id)}
      <div><b>${recipe.name}</b>${input ? ' · 每份用 '+input.qty : ''}<small>${portions ? '可做 '+portions+' 份' : '缺 '+shortage}</small></div>
      ${buy ? `<button data-list="${recipe.id}" aria-pressed="${pinned}">${pinned?'取消清单':'记缺料 · '+cost+' 金'}</button>`
        : `<em>${portions?'齐备':'森林采集'}</em>`}</div>`;
  }).join('');
  return `<div class="pantry"><section><h4>手头食材 <small>${inventory.length} 种 · ${inventory.reduce((n,i)=>n+i.count,0)} 份</small></h4>
    <div class="pan-shelf">${inventory.map(i=>`<button type="button" data-food="${i.id}" aria-pressed="${selected===i.id}" title="查看${i.name}详情">${foodIcon(i.id)}<span><b>${i.name} ×${i.count}</b><small>${seasonLabel(i.season)} · 保质 ${i.shelfDays} 天</small></span></button>`).join('') || '<p>袋子空了，去广场找米娅补货吧。</p>'}</div>
    </section><section class="pan-recipes" aria-live="polite">${selected ? ingredientDetail(selected) : `<h4>今日菜谱 <small>可做 ${recipes.filter(r=>r.portions).length} / ${recipes.length} 道</small></h4>`}${cards || '<p>已学菜谱暂时用不到这味食材。</p>'}</section></div>
    <div class="pan-hint" role="status">${shoppingHint()}</div>`;
}

function shoppingHint() {
  const recipe = MENU.find(r => r.id === getState().shoppingRecipe);
  return recipe ? '采购清单 · '+recipe.name+'　到米娅的杂货铺可一键选齐缺料。' : '点食材查看详情 · 记下缺料后，到米娅的杂货铺可一键选齐。';
}

export function bindPantry(root: HTMLElement) {
  root.addEventListener('click', event=>{
    const btn = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-list],[data-food],[data-all]');
    if (!btn) return;
    const sheet = root.querySelector('.pantry')!;
    const active = sheet.querySelector<HTMLButtonElement>('[data-food][aria-pressed=true]')?.dataset.food;
    const selected = btn.dataset.list ? active : btn.dataset.food === active ? '' : btn.dataset.food;
    if (btn.dataset.list) {
      const state = getState();
      const previous = state.shoppingRecipe;
      state.shoppingRecipe = previous === btn.dataset.list ? undefined : btn.dataset.list;
      if (!persist()) {
        state.shoppingRecipe = previous;
        root.querySelector('.pan-hint')!.textContent = '清单保存失败，请重试。';
        return;
      }
    }
    const next = document.createElement('template');
    next.innerHTML = pantry(selected);
    root.querySelector('.pan-hint')!.remove();
    sheet.replaceWith(next.content);
    const focus = btn.dataset.list ? `[data-list="${btn.dataset.list}"]` : `[data-food="${btn.dataset.food || active}"]`;
    root.querySelector<HTMLButtonElement>(focus)?.focus({preventScroll:true});
    if (!btn.dataset.list) root.querySelector(selected ? '.pan-recipes' : focus)?.scrollIntoView({block:'nearest'});
  });
}
