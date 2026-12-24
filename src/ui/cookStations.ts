import { foodIcon } from './businessCatalog';
import './cookStations.css';

export function cookingSteps(id:string) {
  if (id==='apple_pie' || id==='berry_bread') return ['铺馅','烘烤','点缀'];
  return ['切配',id==='mushroom_egg'?'翻面':'控火','调味'];
}

type Finish = (points:number)=>void;
const slots = [0,1,2,3,4,5];
export function fillPastry(root:HTMLElement, fruit:string, done:Finish) {
  const start=Math.floor(Math.random()*6);
  const pattern=[start,(start+2)%6,(start+4)%6];
  if(Math.random()<.5) pattern.reverse();
  root.innerHTML = `<div class="pastry-board">${slots.map(i=>
    `<button aria-label="第${i+1}格" data-slot="${i}">${pattern.includes(i)?pattern.indexOf(i)+1:''}</button>`).join('')}</div>
    <div class="chef-row"><span role="status">记住 1 → 2 → 3 的位置，点第一格后提示会藏起来。</span>
    <button class="game-button chef-act">再看一次</button></div>`;
  const cells=Array.from(root.querySelectorAll('button[data-slot]') as NodeListOf<HTMLButtonElement>);
  const note=root.querySelector<HTMLElement>('[role=status]')!;
  const next=root.querySelector<HTMLButtonElement>('.chef-act')!;
  let filled=0,points=0;
  function reveal(show:boolean) {
    cells.forEach((cell,i)=>{
      if (cell.disabled) return;
      const n=pattern.indexOf(i)+1;
      cell.textContent=show && n?String(n):'';
      cell.setAttribute('aria-label',`第${i+1}格`+(cell.textContent?'，顺序'+n:''));
    });
  }
  next.onclick=()=>reveal(true);
  reveal(true);
  cells.forEach((cell,i)=>cell.onclick=()=>{
    reveal(false);
    const correct=i===pattern[filled];
    if(correct) points++;
    // A misplaced fruit still fills the intended cavity, leaving later moves playable.
    const target=cells[pattern[filled++]];
    target.disabled=true;
    target.innerHTML=foodIcon(fruit);
    note.textContent=(correct?'铺得正好':'帮你摆正了')+' · 铺馅 '+filled+'/3';
    if(filled===3) {
      cells.forEach(c=>c.disabled=true);
      next.textContent='送入烤炉';
      next.onclick=()=>done(points);
      next.focus();
    }
  });
  cells[pattern[0]].focus();
}

// Each pastry has its own baking time. The pan uses the same browning scale twice.
export function brown(root:HTMLElement,id:string,done:Finish,fire=false) {
  const low=fire ? .74 : .8, high=fire ? 1.26 : 1.2;
  const pan=id==='mushroom_egg';
  const times=pan?[2.7,2.1]:[2.4,3.65,4.9];
  root.innerHTML=`<div class="browning ${pan?'skillet':'oven'}">${times.map((_,i)=>
    `<button data-batch="${i}" ${pan && i?'hidden':''}>${foodIcon(id)}
      <span class="bake-meter" style="--low:${low*50}%;--high:${high*50}%"><i></i></span><b>加热中</b></button>`).join('')}</div>
    <div class="chef-row"><span role="status">${pan?'指针进绿区时翻面，再煎另一面。':'三份小点心火候不同，进绿区时逐个点出炉。'}</span>
    <button class="game-button chef-act">${pan?'翻面':'取出第一份'}</button></div>`;
  const action=root.querySelector<HTMLButtonElement>('.chef-act')!;
  const note=root.querySelector<HTMLElement>('[role=status]')!;
  const cells=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-batch]'));
  let elapsed=0, prev=performance.now(), points=0, count=0;
  const progress=(i:number)=>elapsed/times[i];
  function take(i:number) {
    const cell=cells[i];
    if(cell.disabled || cell.hidden) return;
    const p=progress(i);
    const good=p>=low && p<=high;
    cell.disabled=true;
    cell.querySelector('b')!.textContent=good?'金黄酥香':p<low?'偏生':'偏焦';
    points+=Number(good);
    count++;
    note.textContent=cell.querySelector('b')!.textContent+' · '+count+'/'+times.length;
    if(count===times.length) {
      action.textContent='装盘';
      action.onclick=()=>done(Math.round(points*3/count));
    } else if(pan) {
      cell.hidden=true;
      cells[1].hidden=false;
      cells[1].classList.add('turned');
      elapsed=0;
      action.textContent='起锅';
    } else action.textContent='取出下一份';
    action.focus();
  }
  action.onclick=()=>take(cells.findIndex(c=>!c.disabled));
  cells.forEach((cell,i)=>cell.onclick=()=>take(i));
  function tick(now:number) {
    if(!action.isConnected || count===times.length) return;
    if(!document.hidden) elapsed+=Math.min(.08,(now-prev)/1000);
    prev=now;
    cells.forEach((cell,i)=>{
      if(cell.hidden || cell.disabled) return;
      const p=progress(i);
      cell.dataset.ready=p<low?'early':p<=high?'gold':'late';
      cell.querySelector<HTMLElement>('.bake-meter i')!.style.left=Math.min(100,p*50)+'%';
      cell.querySelector<HTMLElement>('.food-art')!.style.filter='brightness('+Math.max(.48,1.45-p*.45)+')';
      cell.querySelector('b')!.textContent=p<low?'加热中':p<=high?(pan?(i?'起锅！':'翻面！'):'出炉！'):'火大了';
    });
    requestAnimationFrame(tick);
  }
  action.focus();
  requestAnimationFrame(tick);
}
