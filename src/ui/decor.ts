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
  let selected = '';
  let drag: { x: number; y: number } | undefined;
  const panel = document.createElement('section');
  panel.className = 'decor';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-label','小馆装修');
  panel.innerHTML = `
    <header><strong>小馆装修</strong><span role="status"></span>
      <button data-action="undo">撤销</button><button data-action="reset">还原布局</button>
      <button data-action="cancel">取消</button><button data-action="save">保存</button></header>
    <canvas width="${INTERIOR_SIZE.width}" height="${INTERIOR_SIZE.height}"></canvas>
    <footer><b></b><div></div><span>拖动家具 · Ctrl+Z 撤销 · Esc 退出</span></footer>`;
  document.querySelector('#ui-root')!.append(panel);
  const canvas = panel.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const status = panel.querySelector<HTMLElement>('[role=status]')!;
  const styles = panel.querySelector('footer div')!;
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
    panel.querySelector('footer b')!.textContent = target?.label ?? '选择家具';
    status.textContent = error || (target ? '可放置' : '选中桌椅或花箱可换款式');
    status.classList.toggle('bad',!!error);
    save.disabled = !!error;
    panel.querySelector<HTMLButtonElement>('[data-action=undo]')!.disabled = !undo.length;
    const current = data[selected]?.style ?? (selected==='planterRight'?2:0);
    const options = selected.startsWith('planter') ? ['春樱','夏竹','秋枫','冬雪']
      : selected.startsWith('table_') ? ['原木绿','樱粉','青玉','枫红','雾蓝'] : [];
    styles.innerHTML = options.map((s,i)=>
      `<button data-style="${i}" aria-pressed="${i===current}">${s}</button>`).join('');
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
    selected = pieces(layout(draft)).find(p=>contains(p.box,x,y))?.id ?? '';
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
    if (action === 'reset') { selected = ''; commit({}); }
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
    else if (button.dataset.style && selected) commit({...draft,[selected]:{...(draft[selected] ?? {x:0,y:0}),style:Number(button.dataset.style)}});
  };
  window.addEventListener('keydown',key,true);
  scene.events.once('shutdown',close);
  render();
}
