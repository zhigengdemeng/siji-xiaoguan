import { cookingSteps, fillPastry, brown } from './cookStations';
import type { PassId } from '../config/restaurantLayout';
import { cook, dish } from '../core/business';
import { guest, scoreDish } from '../core/guestTaste';
import { getState, type ServiceOrder } from '../core/state';
import { foodIcon } from './businessCatalog';

export function startKitchen(sheet: HTMLElement, order: ServiceOrder, close: () => void, pass?: PassId) {
  const person = guest(order);
  const recipe = dish()!;
  const steps=cookingSteps(recipe.id);
  const state = getState();
  let hits = 0, cuts = 0, heat = 0;
  const memory = state.flags['favorite_' + person.id] ? '　上回喜欢' + person.memory : '';
  function page(step: number, body: string) {
    sheet.innerHTML = `<section class="cook-play">
      <div class="cook-steps">${steps.map((s,i)=>`<b class="${i===step?'live':''}">${i+1}　${s}</b>`).join('')}</div>
      <p class="taste-line"><b>${person.name}</b>　${person.clue}${memory}</p>
      ${body}</section>`;
  }
  const get = (s: string) => sheet.querySelector<HTMLElement>(s)!;
  const main = (name: string) => `<button class="game-button chef-act">${name}</button>`;
  function station() {
    page(1,'<div class="station-game"></div>');
    brown(get('.station-game'),recipe.id,points=>{heat=points;season();},state.profile.skillId==='fire');
  }
  if(steps[0]==='铺馅') {
    page(0,'<div class="station-game"></div>');
    fillPastry(get('.station-game'),recipe.inputs[0].id,points=>{hits=points;station();});
    return;
  }
  page(0, `<div class="chop-board"><div class="cut-zone"></div><div class="blade"></div>
    ${[23,50,77].map(x=>`<div class="cut-item" style="left:${x}%">${foodIcon(recipe.inputs[0].id)}</div>`).join('')}</div>
    <div class="chef-row"><span role="status">刀锋经过绿区时落刀 · 共三刀</span>${main('落刀')}</div>`);
  const board = get('.chop-board'), zone = get('.cut-zone'), blade = get('.blade');
  const zones = [23,50,77];
  const tolerance = state.profile.skillId==='fire'?22:17;
  const width = state.profile.skillId === 'knife' ? 23 : 17;
  zone.style.width = width + '%';
  zone.style.left = zones[0] + '%';
  const act = get('.chef-act');
  act.focus();
  let last = -Infinity;
  function chop() {
    if (cuts >= 3 || performance.now()-last < 240) return;
    last = performance.now();
    const rect = zone.getBoundingClientRect();
    const x = blade.getBoundingClientRect().left;
    const good = x >= rect.left && x <= rect.right;
    if (good) hits++;
    blade.animate([{ top:'5%' },{ top:'45%' },{ top:'5%' }], {duration:210});
    const item = board.querySelectorAll<HTMLElement>('.cut-item')[cuts];
    item.classList.add(good ? 'sliced' : 'missed');
    if (good) item.insertAdjacentHTML('beforeend',foodIcon(recipe.inputs[0].id));
    cuts++;
    get('[role=status]').textContent = (good ? '漂亮！' : '偏了一点　') + '刀工 ' + hits + ' / 3';
    if (cuts === 3) {
      act.textContent = '开火';
      zone.hidden = true;
      blade.hidden = true;
      act.onclick = recipe.id==='mushroom_egg'?station:fire;
    } else zone.style.left = zones[cuts] + '%';
  }
  act.onclick = chop;
  board.onclick = chop;
  function fire() {
    page(1, `<div class="stove"><div class="soup-pot"></div></div>
      <div class="heat-track"><span></span><i></i></div>
      <div class="chef-row"><span role="status">按住升温，松开降温。让指针留在绿区。</span>${main('按住加火')}</div>
      <progress max="5" value="0"></progress>`);
    const button = get('.chef-act'), marker = get('.heat-track i'), target = get('.heat-track span');
    const progress = sheet.querySelector('progress')!;
    marker.style.animation = 'none';
    let held = false, temp = 18, elapsed = 0, steady = 0, prev = 0;
    const tick = (time:number) => {
      if (!button.isConnected) return;
      const dt = Math.min(.08, (time-prev)/1000);
      prev = time;
      elapsed += dt;
      temp = Math.max(0,Math.min(100,temp + dt*(held ? 44 : -26)));
      const center = 47 + 13*Math.sin(elapsed*1.6);
      target.style.left = center-tolerance+'%';
      target.style.right = 100-center-tolerance+'%';
      marker.style.left = temp+'%';
      const ok = Math.abs(temp-center)<=tolerance;
      if (ok) steady += dt;
      progress.value = elapsed;
      get('[role=status]').textContent = (ok?'稳住！':temp<center?'添把火':'松手降温') + '　合适火候 ' + steady.toFixed(1) + ' 秒';
      if (elapsed < 5) requestAnimationFrame(tick);
      else {
        heat = steady >= 3 ? 3 : steady >= 2 ? 2 : steady >= 1 ? 1 : 0;
        season();
      }
    };
    function press() {
      held = true;
      if (!prev) { prev = performance.now(); requestAnimationFrame(tick); }
    }
    button.onpointerdown = e => { button.setPointerCapture(e.pointerId); press(); };
    button.onpointerup = button.onlostpointercapture = button.onblur = () => { held = false; };
    button.onkeydown = e => { if (e.code==='Space' && !e.repeat) press(); };
    button.onkeyup = e => { if (e.code==='Space') held = false; };
    button.focus();
  }
  function season() {
    page(2, `<div class="chef-result">${foodIcon(recipe.id)}<strong>${recipe.name}</strong>　${steps[0]} ${hits}/3　火候 ${heat}/3</div>
      <p>最后加什么？猜中口味 +4 金币，三项全满另奖 3 金币。</p>
      <div class="chef-row">${person.flavors.map((s,i)=>`<button class="game-button" data-flavor="${i}">${s}</button>`).join('')}</div>`);
    sheet.querySelectorAll<HTMLButtonElement>('[data-flavor]').forEach(btn => {
      btn.onclick = () => {
        const result = scoreDish(order,hits,heat,Number(btn.dataset.flavor));
        if (cook(result, pass)) close();
      };
    });
  }
}
