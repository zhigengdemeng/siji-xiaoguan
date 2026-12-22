import { openGamePanel } from './gamePanel';
import { bindPantry, pantry } from './pantry';
import { getState, persist } from '../core/state';
import { farm, recipes } from '../core/farm';
import { inventoryList, findIngredient } from '../core/inventory';
import { findSkill, skillLine } from '../core/skills';
import { seasonInfo } from '../core/seasons';
import { protagonistArt } from '../config/protagonists';
import { foodIcon } from './businessCatalog';
import { icon } from './farmBench';
import { openResidentGuide } from './residentGuide';
import './journal.css';

const defaults=['axe','hoe','upgraded','rod','carrot','apple','egg','milk','potato','flour'];
export function openInventory(parent:HTMLElement,slot?:number){
  const panel=openGamePanel(parent,'背包','KeyI');
  if(!panel)return;
  const {body}=panel;
  body.parentElement!.classList.add('journal-panel');
  body.classList.add('journal');
  const state=getState(), f=farm(), foods=inventoryList();
  const items=new Map<string,{name:string,desc:string,qty?:number}>();
  items.set('axe',{name:'斧头',desc:'靠近西坡小树按 E 砍伐'});
  items.set('hoe',{name:'锄头',desc:'田里按 E 翻土播种，Q 换种'});
  items.set('upgraded',{name:'水壶',desc:'剩余 '+f.water+'/'+(f.upgraded?8:4)+' · 木桶旁按 E 补水'});
  items.set('rod',{name:'鱼竿',desc:'在钓点按 E 抛竿'});
  for(const r of recipes)if(r.id!=='upgraded'&&f[r.id])items.set(r.id,r);
  for(const t of foods)items.set(t.id,{name:t.name,qty:t.count,desc:'保质 '+t.shelfDays+' 天'});
  if(f.wood)items.set('wood',{name:'木材',qty:f.wood,desc:'在西坡农具台制作农具'});
  const ids=[...items.keys()];
  const slots=(state.shortcuts??defaults).slice(0,10);
  let active=slot===undefined?'':slots[slot];
  if(!items.has(active))active=items.has('carrot')?'carrot':'axe';
  let tab='背包';
  const pic=(id:string)=>foodIcon(id)||icon(id);
  function cell(id:string,k?:number){
    const item=items.get(id);
    return `<button class="sq ${item&&active===id?'sel':''}" title="${item?.name??'空位'}" aria-label="${item?.name??'空位'}" ${k===undefined?'':'data-slot="'+k+'"'} ${item?'draggable="true" data-item="'+id+'"':k===undefined?'disabled':''}>
      ${k===undefined?'':'<small>'+((k+1)%10)+'</small>'}${item?pic(id):''}${item?.qty?'<b>'+item.qty+'</b>':''}</button>`;
  }
  function bag(){
    const selected=items.get(active)!;
    return `<div class="pantry pack"><section><h4><span data-name></span><small>${seasonInfo(state.season).name} · 第${state.day}天</small></h4>
      <div class="hero"><span class="keeper-avatar"><img src="${protagonistArt(state.profile.gender).url}" alt="店主"></span>
      <div class="gear">${['axe','hoe','upgraded','rod'].map(id=>cell(id)).join('')}</div></div>
      <div class="detail"><b>四季小馆</b><span>金币 <b>${state.gold}</b></span></div></section>
      <section><h4>随身物品<small>${ids.length} / 24</small></h4>
      <div class="box">${Array.from({length:Math.max(24,ids.length)},(_,i)=>cell(ids[i])).join('')}</div>
      <div class="detail"><b>${selected.name}${selected.qty?' ×'+selected.qty:''}</b><span>${selected.desc}</span>
      ${findIngredient(active)?'<button class="game-button" data-details>查看菜谱</button>':''}</div></section></div>
      <div class="quick">${slots.map(cell).join('')}</div>`;
  }
  function draw(detail=''){
    const skill=findSkill(state.profile.skillId);
    const tabs=['背包','角色','技能','制作','图鉴','食材与菜谱'];
    body.innerHTML='<nav class="tabs">'+tabs.map(t=>`<button class="game-button ${t===tabs.at(-1)?'last':''}" data-tab="${t}" aria-pressed="${tab===t}">${t}</button>`).join('')+'</nav><div class="content"></div>';
    const page=body.querySelector<HTMLElement>('.content')!;
    if(tab==='背包')page.innerHTML=bag();
    if(tab==='角色')page.innerHTML=`<div class="hero"><span class="keeper-avatar"><img src="${protagonistArt(state.profile.gender).url}" alt="角色"></span><div><h3 data-name></h3><p>金币 ${state.gold}</p>今日已招待 ${state.business.served} 桌 · 收入 ${state.business.sales} 金币</div></div>`;
    if(tab==='技能')page.innerHTML=`<p class="work-note">初始技能 · ${skillLine(skill)}</p><p>${skill?.desc??''}</p><small>初始技能效果尚未接入</small>`;
    if(tab==='制作')page.innerHTML=`<p class="work-note">西坡农具台 · 持有木材 ${f.wood} 份 · 到温室右下方按 E 制作</p>`+recipes.map(r=>`<div class="work-row tools"><span class="sq">${pic(r.id)}</span><div><b>${r.name}</b><p>${r.desc}</p></div><b>${f[r.id]?'已制作':'木材 ×'+r.cost}</b></div>`).join('');
    if(tab==='食材与菜谱'){page.innerHTML=pantry(detail);bindPantry(page);}
    const name=body.querySelector('[data-name]');
    if(name)name.textContent=state.profile.name;
  }
  function select(id:string){
    if(!items.has(id))return;
    active=id;
    draw();
    body.querySelector<HTMLButtonElement>('.box .sel')?.focus({preventScroll:true});
  }
  body.onclick=e=>{
    const b=(e.target as Element).closest('button');
    if(!b)return;
    if(b.dataset.tab==='图鉴'){
      const restore=()=>{body.parentElement!.style.display=''; b.focus();};
      body.parentElement!.style.display='none';
      openResidentGuide(body.parentElement!.parentElement!,restore);
    }else if(b.dataset.tab){tab=b.dataset.tab;draw();body.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();}
    else if(b.hasAttribute('data-details')){tab='食材与菜谱';draw(active);}
    else if(b.dataset.item)select(b.dataset.item);
  };
  body.ondragstart=e=>{
    const id=(e.target as HTMLElement).dataset.item;
    if(id)e.dataTransfer?.setData('text/plain',id);
  };
  body.ondragover=e=>{if((e.target as Element).closest('[data-slot]'))e.preventDefault();};
  body.ondrop=e=>{
    const target=(e.target as Element).closest<HTMLElement>('[data-slot]');
    const id=e.dataTransfer?.getData('text/plain');
    if(!target||!id||!items.has(id))return;
    e.preventDefault();
    const to=Number(target.dataset.slot),from=slots.indexOf(id);
    if(from>=0)slots[from]=slots[to];
    slots[to]=id;
    state.shortcuts=slots;
    const saved=persist();
    select(id);
    if(!saved)body.querySelector('.detail span')!.textContent='快捷栏保存失败';
  };
  body.parentElement!.onkeydown=e=>{
    if(tab==='背包'&&/^Digit[0-9]$/.test(e.code)&&!e.ctrlKey&&!e.altKey&&!e.metaKey)
      select(slots[(Number(e.code.slice(-1))+9)%10]);
  };
  draw();
}
