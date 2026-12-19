import type Phaser from 'phaser';
import data from './qimuWaterMotionData.json';

/** Four resident surfaces: foaming falls, downstream current, shoreline crests and offshore ripples. */
const PHASE_MS = 1000 / (data.fps * 1.4);
const CELL = 2;
const Z = -19; // base terrain is -20; bridge/stair/dock/boat and all other scenery is above this
const PALETTE_STRIDE = 13;
const FADE_ALPHA = [.46, .68, .88, 1];
const PALETTE = Object.fromEntries(Object.entries(data.swatches).map(([id, [r, g, b, opacity]]) =>
  [Number(id), { rgb: (r << 16) | (g << 8) | b, opacity }],
));
type Tr = { kind: number; x: number; y: number; right: number; bottom: number; phaseCount: number; offset: number; frames: number[] };
type Packed = { scan: Uint8Array; traces: Tr[] };
let compiled: Packed | null = null;

function decoded(): Packed {
  if (compiled) return compiled;
  const scan = Uint8Array.from(atob(data.scan), c => c.charCodeAt(0));
  const traces = data.tracks.map(([kind, x, y, right, bottom, phaseCount, offset, count, head]) => {
    const frames: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const runCount = scan[head];
      frames.push(head);
      head += 1 + runCount * 3;
    }
    return { kind, x, y, right, bottom, phaseCount, offset, frames };
  });
  compiled = { scan, traces };
  return compiled;
}

/**
 * Optional outdoor-only effect. Zero changes to collision, base graphics or M maps.
 * All strokes use the exact collision-neutral art grid, with native positions pre-cropped
 * to the verified water masks. Graphics is used only for subpixel-free rectangles in
 * both Phaser renderers; neither shaders nor a second copy of the terrain are needed.
 */
export function mountQimuWaterMotion(scene: Phaser.Scene, setting = () => true) {
  const layer = scene.add.graphics().setDepth(Z).setName('water-motion:qimu');
  const prefersLess = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const forcedOff = typeof location !== 'undefined' && new Set(['off', '0', 'false']).has(new URLSearchParams(location.search).get('water') ?? '');
  const groups: number[][] = Array.from({ length: PALETTE_STRIDE * FADE_ALPHA.length }, () => []);
  let override: boolean | null = null;
  let elapsed = 0, tick = 0, lastDraw = -1;
  let showing = true;
  let runs = 0, tracesShown = 0, nativePixels = 0, drawMs = 0;
  const byKind = [0,0,0,0,0];
  const shouldShow = () => override ?? (!forcedOff && !prefersLess?.matches && setting());
  function redraw() {
    layer.clear();
    for (const group of groups) group.length = 0;
    runs = tracesShown = nativePixels = 0;
    byKind.fill(0);
    const started = performance.now();
    const view = scene.cameras.main.worldView;
    // Camera worldView is updated in render. Pad by two tiles to cover one frame of camera movement.
    const x0 = Math.max(0, Math.floor(view.x / CELL) - 32), y0 = Math.max(0, Math.floor(view.y / CELL) - 32);
    const x1 = Math.min(data.stage[0], Math.ceil(view.right / CELL) + 32), y1 = Math.min(data.stage[1], Math.ceil(view.bottom / CELL) + 32);
    const { scan, traces } = decoded();
    for (const t of traces) {
      if (t.right <= x0 || t.bottom <= y0 || t.x > x1 || t.y > y1) continue;
      // 河流和瀑布沿原水域轨迹连续播放，保留两帧逐渐消散的水沫。
      const flowing = t.kind===1 || t.kind===2;
      const period = flowing ? t.frames.length : t.phaseCount;
      let printed = false;
      for(let trail=flowing?2:0;trail>=0;trail--){
        const fi = (tick + t.offset + period - trail) % period;
        const at = t.frames[fi];
        if (at === undefined) continue;
        const count = scan[at];
        const life = fi / Math.max(1, t.frames.length - 1);
        const fade = Math.max(0,Math.min(3, Math.floor(5 * Math.sin(life * Math.PI))) - trail);
        for (let k = at + 1, end = k + count * 3; k < end; k += 3) {
          const x = t.x + scan[k], y = t.y + scan[k+1], w = (scan[k+2] >> 4) + 1;
          if (x + w < x0 || x > x1 || y < y0 || y > y1) continue;
          const tone = scan[k+2] & 15;
          groups[tone + fade * PALETTE_STRIDE].push(x * CELL, y * CELL, w * CELL);
          runs += 1; nativePixels += w;
          printed = true;
        }
      }
      if (printed) { tracesShown += 1; byKind[t.kind] += 1; }
    }
    for (let i = 0; i < groups.length; i += 1) {
      const group = groups[i];
      if (!group.length) continue;
      const tone = PALETTE[i % PALETTE_STRIDE];
      layer.fillStyle(tone.rgb, Math.min(1,tone.opacity * 1.45 * FADE_ALPHA[Math.floor(i / PALETTE_STRIDE)]));
      for (let t = 0; t < group.length; t += 3) layer.fillRect(group[t], group[t+1], group[t+2], CELL);
    }
    drawMs = performance.now() - started;
  }

  function update(delta: number): void {
    showing = shouldShow();
    if (layer.visible !== showing) layer.setVisible(showing);
    if (!showing) {
      if (lastDraw >= 0) {
        layer.clear();
        lastDraw = -1; runs = tracesShown = nativePixels = drawMs = 0;
        byKind.fill(0);
      }
      return;
    }
    if (Number.isFinite(delta)) elapsed += Math.max(0, Math.min(delta, 250));
    tick = Math.floor(elapsed / PHASE_MS);
    if (tick === lastDraw) return;
    lastDraw = tick;
    redraw();
  }
  function setEnabled(enabled: boolean | null): void {
    override = enabled;
    update(0);
  }
  const stats = () => ({ enabled: showing, tick, depth: Z, runs, traces: tracesShown, nativePixels,
    falls: byKind[1], river: byKind[2], coast: byKind[3], sea: byKind[4], drawMs });
  scene.events.once('shutdown', () => layer.destroy());
  update(0);
  return { update, setEnabled, stats };
}

