/**
 * 与餐厅同样以美术像素为准。这里仅做脚部几何判定；不取图片颜色、不绘制地图。
 * 地表、楼梯与阻挡均可被编辑，地块只是预留坐标，不会生成建筑或隐形墙。
 */
export type Point = readonly [number, number];
export type Region = { id: string; level: number; points: readonly Point[] };
export type Stair = { kind: 'stair' | 'bridge'; id: string; from: string; to: string; points: readonly Point[] };
export type Box = readonly [number, number, number, number];
export type Plot = { id: string; name: string; box: Box; door: Point; scale: number };
export type Plan = {
  name: string; width: number; height: number; scale: number; door: Point; spawn: Point;
  land: readonly Region[]; stairs: readonly Stair[];
  blocked: readonly { id: string; points: readonly Point[] }[];
  plots: readonly Plot[];
};

export const PLAYER_FOOT = { width: 16, height: 10, offset: 5 } as const;
export interface ObstacleSet {
  canMoveWorld(x1: number, y1: number, x2: number, y2: number): boolean;
}

function shape(id: string, points: readonly Point[]) {
  if (points.length < 3) throw new Error('轮廓至少需要三个点：' + id);
  const px = points.map(p => p[0]), py = points.map(p => p[1]);
  const l = Math.min(...px), r = Math.max(...px), t = Math.min(...py), b = Math.max(...py);
  return { id, contains(x: number, y: number) {
    if (x < l || y < t || x > r || y > b) return false;
    let inside = false;
    for (let j = points.length - 1, i = 0; i < points.length; j = i++) {
      const [ax, ay] = points[j], [bx, by] = points[i];
      if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
    }
    return inside;
  }};
}

export function terrainCollision(plan: Plan) {
  const { scale: s, width, height, land, stairs, blocked } = plan;
  if (!Number.isInteger(s) || s < 1 || width < 1 || height < 1) throw Error('地形尺寸或倍率错误');
  const ground = land.map(r => shape(r.id, r.points));
  const passages = stairs.map(r => shape(r.id, r.points));
  const forbidden = blocked.map(r => shape(r.id, r.points));
  const names = new Set(land.map(r => r.id));
  for (const st of stairs) if (!names.has(st.from) || !names.has(st.to)) {
    throw new Error('楼梯两端的地块编号错误：' + st.id);
  }
  function surfaceAtArt(x: number, y: number, openStairs = true): string | null {
    if (x < 0 || y < 0 || x >= width || y >= height) return null;
    for (const f of forbidden) if (f.contains(x, y)) return null;
    if (openStairs) for (const r of passages) if (r.contains(x, y)) return r.id;
    for (const r of ground) if (r.contains(x, y)) return r.id;
    return null;
  }
  // 脚底世界坐标 (x,y)；Arcade 身体中心在 y-5，身体覆盖 [x-8,y-10,x+8,y]。
  function canStand(x: number, y: number, openStairs = true) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const left = (x - PLAYER_FOOT.width / 2) / s, right = (x + PLAYER_FOOT.width / 2) / s;
    const top = (y - PLAYER_FOOT.height) / s, bottom = y / s;
    for (let row = 0; row <= 2; row++) {
      const cy = top + (bottom - top) * row / 2;
      if (!surfaceAtArt(left, cy, openStairs) || !surfaceAtArt(right, cy, openStairs)
          || !surfaceAtArt(x / s, cy, openStairs)) return false;
    }
    return true;
  }
  // 先分步，再按 X / Y 滑墙。每子步不超 2 世界像素，按住 Shift 也不能切过崖角。
  function resolve(x: number, y: number, dx: number, dy: number, obstacles?: ObstacleSet) {
    if (![x, y, dx, dy].every(Number.isFinite)) throw new Error('移动坐标错误');
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2));
    const sx = dx / steps, sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (sx && canStand(x + sx, y) && (!obstacles || obstacles.canMoveWorld(x, y, x + sx, y))) x += sx;
      if (sy && canStand(x, y + sy) && (!obstacles || obstacles.canMoveWorld(x, y, x, y + sy))) y += sy;
    }
    return { x, y };
  }
  if (!canStand(plan.spawn[0] * s, plan.spawn[1] * s) || !canStand(plan.door[0] * s, plan.door[1] * s)) {
    throw new Error('出入口不在可站立地面内');
  }
  return { surfaceAtArt, canStand, resolve };
}
