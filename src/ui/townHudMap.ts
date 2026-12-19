import { isDining } from '../core/business';
import type { MapLandmark, MapRect, PlayArea } from '../bridge';
import interiorUrl from '../../assets/restaurant/interior-v2.png';
import theme from '../config/theme.json';
import { protagonistArt } from '../config/protagonists';
import { getState } from '../core/state';
import { openGamePanel } from './gamePanel';
import { WORLD_H as TOWN_H,WORLD_W as TOWN_W,displayBox,NATIVE_MAP_LAYERS,NATIVE_LANDMARKS,PIXEL_WORLD } from '../town/nativeTownArt';

export const AREA_LABELS: Record<PlayArea, string> = { restaurant: '四季小馆', plaza: '栖木镇' };

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, String(value)));
  return element;
}

// 小图始终是以 (0,0) 为中心的圆窗；地图单位分别为餐厅 4 像素、镇上 1 格。
// 位置事件给的是各自在世界中的比例，站点矩形则是世界像素，不能再用相机屏幕坐标。
const ROOM_UNIT = 4;
const TOWN_UNIT = 12;
const sizes = {
  restaurant: { w: theme.viewport.width / ROOM_UNIT, h: theme.viewport.height / ROOM_UNIT },
  plaza: { w: TOWN_W / TOWN_UNIT, h: TOWN_H / TOWN_UNIT },
};

const roomRect = ({ x, y, width, height }: MapRect) => ({
  x: (x - width / 2) / ROOM_UNIT, y: (y - height / 2) / ROOM_UNIT,
  width: width / ROOM_UNIT, height: height / ROOM_UNIT,
});

// 头像通过 SVG 图案裁出首帧，避免整张动作图撑大点位的边界。
function avatar(surface: SVGSVGElement, detail: boolean) {
  const art = protagonistArt(getState().profile.gender);
  const id = detail ? 'map-face-large' : 'map-face-small';
  const defs = svg('defs', {});
  const pattern = svg('pattern', { id, width: 1, height: 1, viewBox: '17 6 30 30' });
  pattern.append(svg('image', { href: art.url, width: art.frameSize * 6, height: art.frameSize * 4 }));
  defs.append(pattern);
  const pin = svg('g', { class: 'map-player', 'data-avatar': art.id });
  pin.append(
    svg('circle', { r: 10, fill: '#4d291b' }),
    svg('circle', { r: 8.8, fill: '#ffda83' }),
    svg('circle', { r: 7.6, fill: '#fff5d7' }),
    svg('circle', { r: 7.6, fill: 'url(#' + id + ')' }),
  );
  surface.append(defs, pin);
  return pin;
}

// 圆形小地图、点击展开的全图和室外场景复用同一张原始 PNG，不单独绘制。
function townLayer(layer: SVGGElement, detail: boolean): void {
  const unit=PIXEL_WORLD/TOWN_UNIT;
  for(const art of NATIVE_MAP_LAYERS){
    const box=displayBox(art);
    const image=svg('image',{
      x:box.x*unit,y:box.y*unit,width:box.w*unit,height:box.h*unit,preserveAspectRatio:'none',
      href:art.url,class:'town-native-layer town-'+art.kind,
      'data-native-id':art.id,'image-rendering':'pixelated',
    });
    if(art.kind==='house')image.setAttribute('data-house-id',art.id);
    layer.append(image);
  }
  for(const spot of NATIVE_LANDMARKS){
    const x = spot.x / TOWN_UNIT, y = spot.y / TOWN_UNIT;
    const g = svg('g', { class: 'map-place', 'data-landmark': spot.id, 'aria-label': spot.name, transform: 'translate(' + x + ' ' + y + ')' });
    const title = svg('title', {});
    title.textContent = spot.name;
    g.append(title);
    if (spot.id === 'restaurant') {
      g.append(svg('path', { d:'M-4-10H4V-6H2V-3L0 0L-2-3V-6H-4Z', fill:'#ffda66', stroke:'#672c20', 'stroke-width':1 }));
    }
    if (detail) {
      const text = svg('text', labelPosition(spot.id));
      text.textContent = spot.name.split('（')[0];
      g.append(text);
    }
    layer.append(g);
  }
}

function labelPosition(id: string) {
  const offsets: Record<string, [number, number]> = {
    restaurant: [-10,-12], 'west-exit': [-4,14], market: [0,16], 'wooden-bridge': [0,-10],
    'town-supplies': [0,-10], miya: [-8,4], 'east-exit': [15,-1],
    'south-exit': [-16,10], 'beacon-view': [0,15],
  };
  const [x,y] = offsets[id] ?? [0, -4];
  return { x, y, 'text-anchor': x > 0 ? 'middle' : 'end' };
}

export function createHudMap(map: SVGSVGElement) {
  const world = svg('g', { id: 'map-world' });
  const guide = svg('path', {
    class: 'map-guidance', d: 'M56 0L46-5L48 0L46 5Z', fill: '#ffde63',
    stroke: '#612e1e', 'stroke-width': 1.6, visibility: 'hidden',
  });
  map.append(world, guide);
  const player = avatar(map, false);
  player.id = 'town-map-player';
  player.setAttribute('transform', 'translate(0 0)');
  player.setAttribute('visibility', 'hidden');
  let area: PlayArea = 'restaurant';
  let landmarks: MapLandmark[] = [];
  let preview: string | undefined;
  let bounds: MapRect | undefined;
  let center: { x: number; y: number } | undefined;
  let destination: MapRect | undefined;

  function target(): string | undefined {
    const { order } = getState().business;
    if (!order || area !== 'restaurant' || isDining()) return;
    if (order.pass && getState().business.staff.includes('aman')) return order.table;
    return order.step === 'ordered' ? 'stove' : order.step === 'cooked' ? order.pass ?? order.table : 'counter';
  }

  function pointToStation() {
    if (center && destination) {
      const dx = destination.x / ROOM_UNIT - center.x, dy = destination.y / ROOM_UNIT - center.y;
      if (Math.hypot(dx, dy) > 52) {
        guide.setAttribute('transform', 'rotate(' + Math.atan2(dy, dx) * 180 / Math.PI + ')');
        guide.removeAttribute('visibility');
        return;
      }
    }
    guide.setAttribute('visibility', 'hidden');
  }

  function highlight(): void {
    const current = target();
    destination = landmarks.find(place => place.id === current)?.rect;
    world.querySelectorAll<SVGGElement>('.map-landmark').forEach(item => {
      item.classList.toggle('is-target', item.dataset.landmark === current);
    });
    pointToStation();
  }

  function draw(layer: SVGGElement, detail: boolean): void {
    layer.replaceChildren();
    if (area === 'plaza') {
      townLayer(layer, detail);
      return;
    }
    if (bounds) layer.append(svg('image', {
      ...roomRect(bounds), href: preview ?? interiorUrl, preserveAspectRatio: 'none', class: 'map-interior-art',
    }));
    const current = target();
    for (const place of landmarks) {
      const g = svg('g', { 'data-landmark': place.id, 'aria-label': place.label, class: 'map-landmark' });
      const title = svg('title', {});
      title.textContent = place.label;
      g.classList.toggle('is-target', place.id === current);
      g.append(svg('rect', { ...roomRect(place.rect), rx: 1 }), title);
      layer.append(g);
    }
  }

  function setLayout(next: PlayArea, items: MapLandmark[], room?: MapRect, image?: string): void {
    area = next;
    bounds = room;
    preview = image;
    landmarks = items.map(({ id, label, rect: { x, y, width, height } }) => ({ id, label, rect: { x, y, width, height } }));
    center = undefined;
    map.dataset.area = area;
    world.removeAttribute('transform');
    player.setAttribute('visibility', 'hidden');
    draw(world, false);
    highlight();
  }

  function setPosition(source: PlayArea, x: number, y: number): void {
    if (source !== area || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const next = { x: x * sizes[area].w, y: y * sizes[area].h };
    if (center?.x === next.x && center.y === next.y) return;
    center = next;
    // 只移动底图，不重建图层，也不在边界处推离中央头像。
    world.setAttribute('transform', 'translate(' + -next.x + ' ' + -next.y + ')');
    player.removeAttribute('visibility');
    pointToStation();
  }

  function show(parent: HTMLElement): void {
    const panel = openGamePanel(parent, '地图 · ' + AREA_LABELS[area], 'KeyM');
    if (!panel) return;
    panel.body.parentElement?.classList.add('map-panel', 'map-panel--' + area);
    const crop = area === 'restaurant' && bounds ? Object.values(roomRect(bounds)).join(' ')
      : '0 0 ' + sizes[area].w + ' ' + sizes[area].h;
    panel.body.style.aspectRatio = area === 'restaurant' && bounds ? bounds.width + ' / ' + bounds.height : TOWN_W + ' / ' + TOWN_H;
    const detail = svg('svg', { class: 'mini-map map-detail', viewBox: crop, role: 'img',
      'data-area': area, 'aria-label': AREA_LABELS[area] + '地图，头像显示你的位置' });
    const layer = svg('g', {});
    detail.append(layer);
    draw(layer, true);
    if (center) {
      const face = avatar(detail, true);
      face.setAttribute('transform', 'translate(' + center.x + ' ' + center.y + ') scale(' + (area === 'plaza' ? .8 : .55) + ')');
    }
    panel.body.append(detail);
  }

  return { setLayout, setPosition, highlight, show };
}
