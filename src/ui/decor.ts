import type Phaser from 'phaser';
import { layout, INTERIOR_SIZE, type Decor } from '../config/restaurantLayout';
import { getState, persist } from '../core/state';
import { setLocked } from '../core/runtime';
import { drawRoom } from '../game/restaurantRoom';
import { checkRoom, contains, pieces } from '../game/roomRoutes';
import './decor.css';

export function openDecor(scene: Phaser.Scene) {
  setLocked(true);
  const state = getState();
  let draft: Decor = { ...state.decor };
  const undo: Decor[] = [];
  let selected = 'table_a';
  type Part = 'set'|'style'|'top'|'runner'|'ornament';
  let part: Part = 'set';
  const sets = [
    [0,0,0,0],[5,1,2,0],[6,2,3,2],[7,3,4,4],[9,4,5,5],[8,2,1,3],[10,4,1,2],
  ];
  const choices = {
    set:['原有布置','桃花宴','竹间茶','桂子秋','初雪席','灯下小酌','木作茶坊'],
    style:['原木椅','樱粉','青玉','枫红','雾蓝','团花凳','湘竹椅','朱漆椅','藤编墩','云靠椅','茶坊长凳'],
    top:['原木方桌','榉木方桌','月圆桌','八角桌','包铜桌'],
    runner:['素锦','不铺桌旗','桃花锦','竹青织','秋杏纹','霜蓝绣'],
    ornament:['桃枝','留空','双盏茶','暖灯','金桂','白梅'],
  };
  let lastView = '';
  let drag: { x: number; y: number } | undefined;
  const panel = document.createElement('section');
  panel.className = 'decor';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-label','小馆装修');
  panel.innerHTML = `
    <header><strong>小馆装修</strong><span role="status"></span>
      <button data-action="undo">撤销</button><button data-action="reset">还原布局</button>
      <button data-action="cancel">取消</button><button data-action="save">保存</button></header>
    <main><canvas width="${INTERIOR_SIZE.width}" height="${INTERIOR_SIZE.height}"></canvas>
    </main>
    <aside><select aria-label="选择家具"></select><nav></nav><div class="samples"></div>
      <small>拖动家具移动 · Ctrl+Z 撤销</small></aside>`;
  document.body.append(panel);
  const canvas = panel.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const status = panel.querySelector<HTMLElement>('[role=status]')!;
  const styles = panel.querySelector<HTMLElement>('.samples')!;
  const selector = panel.querySelector('select')!;
  selector.innerHTML = pieces(layout(draft)).map(p=>`<option value="${p.id}">${p.label}</option>`).join('');
  selector.onchange = () => { selected = selector.value; part='set'; render(); };
  function patch(i:number) {
    if(part !== 'set') {
      const current=draft[selected];
      if(part==='style' || current?.top || current?.runner || current?.ornament) return { [part]:i };
      const season=selected==='table_b'?4:selected==='table_c'?5:2;
      return {runner:season,ornament:season===2?0:season,[part]:i};
    }
    const [seat,top,runner,ornament]=sets[i];
    const booth = selected==='table_d'||selected==='table_e';
    return {style:booth ? [0,1,2,3,4,0,2][i] : seat, top, runner, ornament};
  }
  const sample = document.createElement('canvas');
  sample.width = canvas.width; sample.height = canvas.height;
  const paint = sample.getContext('2d')!;
  function catalog(room:ReturnType<typeof layout>, target:ReturnType<typeof pieces>[number]) {
    const table=room.TABLES.find(t=>t.id===selected);
    if (!table) part='style';
    const key=selected+part+JSON.stringify(draft);
    if (key===lastView) return;
    lastView=key;
    selector.value=selected;
    const booth=table && !('chairs' in table);
    const tabs = table ? {set:'套装',top:'桌型',style:booth?'卡座':'座椅',runner:'桌旗',ornament:'摆件'} :
      {style:selected.startsWith('planter')?'花箱':'挂帘'};
    panel.querySelector('nav')!.innerHTML=Object.entries(tabs).map(([id,name])=>
      `<button data-part="${id}" aria-pressed="${part===id}">${name}</button>`).join('');
    const names=table ? booth && part==='style' ? ['松绿','樱粉','青玉','枫红','雾蓝'] : choices[part]
      : selected.startsWith('planter') ? ['春樱','夏竹','秋枫','冬雪'] : ['无帘','春桃帘','夏竹帘','秋枫帘','冬雪帘'];
    const base=draft[selected] ?? {x:0,y:0};
    const scroll=styles.scrollTop;
    styles.replaceChildren();
    const [l,t,r,b]=target.box;
    names.forEach((name,i)=>{
      const change=patch(i);
      const active=Object.entries(part==='set'?change:{[part]:i}).every(([k,v])=>(base[k as keyof typeof base] ?? (selected==='planterRight'?2:0))===v);
      const button=document.createElement('button');
      button.dataset.style=String(i);
      button.setAttribute('aria-pressed',String(active));
      const icon=document.createElement('canvas');
      icon.width=180; icon.height=122;

      let x=(l+r)/2, y=(t+b)/2, w=Math.max(r-l+14,(b-t+22)*1.48);
      if (table && part!=='set') {
        x=table.x+(booth?167:0); y=table.y+(booth?18:0);
        const small=booth||'solo' in table;
        w=small?170:290;
        if(part==='style') { [x,y]=table.seat; y-=6; w=booth?218:137; }
        if(part==='ornament') { y-=small?31:51; w=small?87:132; }
      }
      paint.save();
      paint.beginPath();
      paint.rect(Math.floor(x-w/2)-1,Math.floor(y-w*61/180)-1,w+3,w+3);
      paint.clip();
      drawRoom(scene,layout({...draft,[selected]:{...base,...change}}),paint);
      paint.restore();
      icon.getContext('2d')!.drawImage(sample,x-w/2,y-w*61/180,w,w*122/180,0,0,180,122);
      button.append(icon,name);
      styles.append(button);
    });
    styles.scrollTop=scroll;
  }
  const save = panel.querySelector<HTMLButtonElement>('[data-action=save]')!;
  function render(data = draft) {
    const room = layout(data);
    drawRoom(scene,room,ctx);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#65370b30';
    ctx.beginPath();
    for (let x=40;x<1840;x+=40) { ctx.moveTo(x,240); ctx.lineTo(x,1000); }
    for (let y=240;y<=1000;y+=40) { ctx.moveTo(40,y); ctx.lineTo(1840,y); }
    ctx.stroke();
    const target = pieces(room).find(p=>p.id===selected);
    const error = checkRoom(room);
    if (target) {
      const [x,y,r,b] = target.box;
      ctx.lineWidth = 6;
      ctx.strokeStyle = error ? '#b63420' : '#40712e';
      ctx.fillStyle = error ? '#ed432c44' : '#a5f06724';
      ctx.fillRect(x,y,r-x,b-y);
      ctx.strokeRect(x,y,r-x,b-y);
    }
    if (target && data===draft) catalog(room,target);
    status.textContent = error || (target ? '点击家具搭配 · 拖动调整位置' : '点击家具换款式 · 拖动调整位置');
    status.classList.toggle('bad',!!error);
    save.disabled = !!error;
    panel.querySelector<HTMLButtonElement>('[data-action=undo]')!.disabled = !undo.length;
    return error;
  }
  function commit(next: Decor) {
    undo.push(draft);
    draft = next;
    render();
  }
  function point(event: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    return {x:(event.clientX-r.left)*canvas.width/r.width,y:(event.clientY-r.top)*canvas.height/r.height};
  }
  canvas.onpointerdown = event => {
    if (event.button !== 0 || drag) return;
    const {x,y} = point(event);
    const hit = pieces(layout(draft)).find(p=>contains(p.box,x,y));
    if (!hit) return;
    if (selected!==hit.id) { part='set'; styles.scrollTop=0; }
    selected = hit.id;
    if (selected) {
      drag = {x,y};
      canvas.setPointerCapture(event.pointerId);
    }
    render();
  };
  function moved(event: PointerEvent) {
    const {x,y} = point(event);
    const old = draft[selected] ?? {x:0,y:0};
    return {...draft,[selected]:{...old, x:old.x+40*Math.round((x-drag!.x)/40), y:old.y+40*Math.round((y-drag!.y)/40)}};
  }
  canvas.onpointermove = e => { if (drag) render(moved(e)); };
  canvas.onpointerup = e => {
    if (!drag) return;
    const next = moved(e);
    drag = undefined;
    const error = render(next);
    if (error) {
      render();
      status.textContent = error;
      status.classList.add('bad');
    } else if (next[selected].x !== (draft[selected]?.x ?? 0) || next[selected].y !== (draft[selected]?.y ?? 0)) commit(next);
  };
  canvas.onpointercancel = () => { drag = undefined; render(); };
  function close() {
    scene.events.off('shutdown',close);
    window.removeEventListener('keydown', key, true);
    panel.remove();
    setLocked(false);
  }
  function act(action: string) {
    drag = undefined;
    if (action === 'cancel') { close(); return; }
    if (action === 'undo') { draft = undo.pop() ?? draft; render(); }
    if (action === 'reset') { commit({}); }
    if (action === 'save' && !checkRoom(layout(draft))) {
      const previous = state.decor;
      state.decor = draft;
      if (!persist()) { state.decor = previous; status.textContent = '存档写入失败'; return; }
      close();
      scene.scene.restart();
    }
  }
  function key(e: KeyboardEvent) {
    if (e.code === 'Escape' || e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) {
      e.stopImmediatePropagation();
      if (!e.repeat) act('cancel');
    } else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
      e.preventDefault();
      act('undo');
    }
  }
  panel.onclick = e => {
    const button = (e.target as HTMLElement).closest('button');
    if (!button) return;
    if (button.dataset.action) act(button.dataset.action);
    else if (button.dataset.part) {
      part=button.dataset.part as Part;
      styles.scrollTop=0;
      render();
      panel.querySelector<HTMLButtonElement>(`[data-part="${part}"]`)?.focus({preventScroll:true});
    } else if (button.dataset.style && selected && button.getAttribute('aria-pressed')!=='true') {
      commit({...draft,[selected]:{...(draft[selected] ?? {x:0,y:0}),...patch(Number(button.dataset.style))}});
      styles.querySelector<HTMLButtonElement>(`[data-style="${button.dataset.style}"]`)?.focus({preventScroll:true});
    }
  };
  window.addEventListener('keydown',key,true);
  scene.events.once('shutdown',close);
  render();
}
