import { BANKS, FISH, GEAR, BAITS, favorite, totalCaught, type Angling, type GearKey } from '../core/fishing';
import { getState, hasState, loadSave, persist } from '../core/state';
import { seasonInfo } from '../core/seasons';
import { fishIcon, gearIcon } from './fishIcons';
import './fishGuide.css';

const tiers = ['常见','稀有','传说'];
const keys:GearKey[]=['rod','bait','float'];
const labels={rod:'鱼竿',bait:'鱼饵',float:'浮漂'};

export function mountFishGuide(sheet: HTMLElement) {
  const playing=hasState();
  const state=playing?getState():loadSave();
  const log:Angling=state?.angling??{rod:0,records:{}};
  const count=totalCaught(log);
  const known=FISH.filter(f=>log.records[f.id]);
  let selected=known[0]??FISH[0];
  let view:number=selected.bank;
  const groups=BANKS.map((_,i)=>FISH.filter(f=>f.bank===i));
  const order=groups.flat();
  const equipped=(k:GearKey)=>log[k]??0;
  sheet.innerHTML=`
    <div class="fish-summary"><strong>栖木镇鱼谱</strong>
      <span class="fish-progress">已收录 ${known.length} / ${FISH.length} 种</span>
      <progress max="${FISH.length}" value="${known.length}" aria-label="收集进度"></progress>
      <span>累计 ${count} 条</span>
    </div>
    <div class="fish-nav">${groups.map((group,i)=>`<button data-bank="${i}">${BANKS[i]} · ${group.filter(f=>log.records[f.id]).length}/${group.length}</button>`).join('')}
      <button data-bank="${groups.length}">钓具箱</button>
    </div>
    <div class="fish-panels">
      <div class="fish-pages">
        <div class="fish-grid">${order.map((f,i)=>`<button type="button" class="fish-slot" data-fish="${f.id}" aria-label="${log.records[f.id]?f.name:'未发现鱼种 '+(i+1)}">
          <small>${String(i+1).padStart(2,'0')}</small>${fishIcon(f,!log.records[f.id])}
          <span>${log.records[f.id]?f.name:'？？？'}</span></button>`).join('')}</div>
        <div class="fish-detail" aria-live="polite"></div>
      </div>
      <div class="tackle">${keys.map(k=>`<div><strong>${labels[k]}</strong>${GEAR[k].map((g,i)=>`
        <button data-gear="${k}" data-index="${i}" ${!playing||count<g.need?'disabled':''}>
          ${gearIcon(k,i)}<span>${g.name}<small>${count<g.need?'再钓 '+(g.need-count)+' 条解锁':g.description}</small></span>
        </button>`).join('')}</div>`).join('')}</div>
    </div>
    <div class="kit-bar"><span></span><small role="status"></small></div>`;
  const detail=sheet.querySelector<HTMLElement>('.fish-detail')!;
  const pages=sheet.querySelector<HTMLElement>('.fish-pages')!;
  const tackle=sheet.querySelector<HTMLElement>('.tackle')!;
  const nav=Array.from(sheet.querySelectorAll<HTMLButtonElement>('[data-bank]'));
  const slots=Array.from(sheet.querySelectorAll<HTMLButtonElement>('.fish-slot'));
  const status=sheet.querySelector<HTMLElement>('.kit-bar small')!;
  const tools=sheet.querySelectorAll<HTMLButtonElement>('[data-gear]');
  function showKit(){
    sheet.querySelector('.kit-bar span')!.textContent=keys.map(k=>GEAR[k][equipped(k)].name).join('  /  ');
    tools.forEach(btn=>btn.setAttribute('aria-pressed',String(equipped(btn.dataset.gear as GearKey)===Number(btn.dataset.index))));
  }
  tools.forEach(btn=>btn.onclick=()=>{
    if(!playing||!state||btn.disabled)return;
    const k=btn.dataset.gear as GearKey;
    log[k]=Number(btn.dataset.index);
    state.angling=log;
    showKit();
    status.textContent=persist()?'已装备，下次抛竿生效':'本次已装备，存档失败';
  });
  function show(index:number){
    view=index;
    nav.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    pages.hidden=index===groups.length;
    tackle.hidden=index!==groups.length;
    status.textContent=index===groups.length?(playing?'点击装备 · 鱼饵可重复用':'进入游戏后可更换钓具'):'在钓具箱更换装备';
    if(index===groups.length)return;
    if(selected.bank!==index)selected=groups[index][0];
    const f=selected,record=log.records[f.id];
    slots.forEach((slot,i)=>{
      slot.hidden=order[i].bank!==index;
      slot.setAttribute('aria-pressed',String(order[i]===f));
    });
    detail.innerHTML=`<div class="fish-water">${fishIcon(f,!record)}</div>
      <strong>${record?f.name:'未发现'}</strong> <b class="fish-tier-${f.rarity}">${tiers[f.rarity]}</b>
      <p>${BANKS[f.bank]} · ${f.season?seasonInfo(f.season).name+'季更常见':'四季可钓'}</p>
      <p>偏爱${BAITS[favorite(f)].name} · ${record?'钓获 '+record.count+' 条':'体长 '+f.min+'–'+f.max+' 厘米'}</p>
      ${record?'<p>最长 '+record.best+' 厘米</p>':''}`;
  }
  nav.forEach((b,i)=>b.onclick=()=>show(i));
  slots.forEach((b,i)=>b.onclick=()=>{selected=order[i];show(selected.bank);});
  showKit();
  show(view);
  return (step:number)=>{
    if(view===groups.length){show(step<0?groups.length-1:0);nav[view].focus();return;}
    const i=(order.indexOf(selected)+step+order.length)%order.length;
    selected=order[i];show(selected.bank);slots[i].focus();
  };
}
