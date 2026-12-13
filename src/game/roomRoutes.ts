import { moveBox, type ArtBox, type RoomLayout } from '../config/restaurantLayout';

type Point = [number, number];
const step = 20;
const cols = 95;
const position = (n: number): Point => [n % cols * step, Math.floor(n / cols) * step];
export const contains = ([l,t,r,b]: ArtBox, x: number, y: number, margin = 0) =>
  l - margin <= x && x <= r + margin && t - margin <= y && y <= b + margin;

export function pieces(room: RoomLayout) {
  const names: Record<string,string> = { buffet: '备餐柜', counter: '收银台', planterLeft: '花箱一', planterRight: '花箱二' };
  return [
    ...room.DIVIDERS,
    ...room.TABLES.map(t => ({ id: String(t.id), label: t.label, box: t.reach })),
    ...room.PASSES.map(p => ({ ...p, box: [p.box[0],p.box[1]-44,p.box[2],p.box[3]] as ArtBox })),
    ...Object.entries(room.FURNITURE).map(([id,p]) => ({ id, label: names[id], box: moveBox([p.source[0],p.source[1],p.source[2],p.footprint[3]-p.dy],p.dx,p.dy) })),
  ];
}

// Flood once from the entrance. Only accept interaction points on that connected floor.
export function routes(room: RoomLayout) {
  const obstacles = [...room.SOLIDS, ...room.STATIONS.filter(s => s.id !== 'door' && s.id !== 'counter').map(s => s.box)];
  const start = 43 * cols + 47;
  const blocked = new Uint8Array(cols * 55);
  for (let n=0; n<blocked.length; n++) {
    const [x,y] = position(n);
    if (obstacles.some(b => contains(b,x,y,17))) blocked[n] = 1;
  }
  const queue = [start];
  const prev = new Int32Array(blocked.length).fill(-1);
  prev[start] = start;
  for (let i=0; i<queue.length; i++) {
    const n = queue[i];
    for (const next of [n+1,n-1,n+cols,n-cols]) {
      if (blocked[next] || prev[next] !== -1) continue;
      prev[next] = n;
      queue.push(next);
    }
  }
  const cache = new Map<ArtBox,number>();
  function near(box: ArtBox) {
    if (cache.has(box)) return cache.get(box)!;
    let best = -1, score = Infinity;
    for (const n of queue) {
      const [x,y] = position(n);
      const dx = Math.max(0,box[0]-x,x-box[2]), dy = Math.max(0,box[1]-y,y-box[3]);
      if (dx*dx + dy*dy > 52*52) continue;
      const d = Math.hypot(x-(box[0]+box[2])/2,y-(box[1]+box[3])/2);
      if (d < score) { best = n; score = d; }
    }
    cache.set(box,best);
    return best;
  }
  function path(from: number, to: number): Point[] {
    const nodes = [from];
    const parent = new Map([[from,from]]);
    for (const n of nodes) {
      if (parent.has(to)) break;
      for (const k of [n+1,n-1,n+cols,n-cols]) {
        if (!(prev[k] >= 0) || parent.has(k)) continue;
        nodes.push(k);
        parent.set(k,n);
      }
    }
    const line = [to];
    for (let n=to; n!==from && parent.has(n);) {
      n = parent.get(n)!;
      line.push(n);
    }
    return line.reverse().filter((n,i,a) => n-a[i-1] !== a[i+1]-n).map(position);
  }
  const error = room.STATIONS.find(s => near(s.box) < 0);
  return {
    error: error ? '请给' + error.label + '留出通道' : '',
    near,
    deliver: (pass: ArtBox, table: ArtBox) => path(near(pass),near(table)),
    arrive: (chair: ArtBox) => path(start,near(chair)),
  };
}

export function checkRoom(room: RoomLayout) {
  const fixed: ArtBox[] = [[0,0,1882,238],[0,238,290,300],[1560,238,1882,428],
    [1695,428,1882,752],[1630,752,1882,1087],[802,896,1074,1087],[900,815,980,896]];
  const list = pieces(room);
  for (const [i, {box:[l,t,r,b],label}] of list.entries()) {
    if (l < 44 || b > 998 || fixed.some(([x,y,u,v]) => l<u && t<v && r>x && b>y))
      return label + '挡住了门口或墙边设施';
    for (const other of list.slice(i+1)) {
      const [x,y,u,v] = other.box;
      if (l<u && t<v && r>x && b>y) return label + '与' + other.label + '重叠';
    }
  }
  const graph = routes(room);
  if (graph.error) return graph.error;
  for (const t of room.TABLES) {
    if ('solo' in t && graph.arrive(t.chairs[0].box).length < 2) return '请给单人座留出通路';
    for (const pass of room.PASSES) {
      if (graph.near(pass.box) === graph.near(t.box)) return '请拉开出餐台和桌子的间距';
    }
  }
  return '';
}
