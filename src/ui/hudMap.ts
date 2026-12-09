import type { MapLandmark, MapRect, PlayArea } from '../bridge';
import theme from '../config/theme.json';
import { isTable } from '../config/restaurantLayout';
import { getState } from '../core/state';
import { openGamePanel } from './gamePanel';

export const AREA_LABELS: Record<PlayArea, string> = { restaurant: '四季小馆', plaza: '栖木镇广场' };
const LEGEND: Record<PlayArea, Record<string, string>> = {
  restaurant: {
    stove: '制作客人点的菜', prep: '查看现有食材', board: '查看菜品和价格', counter: '收款和打烊结算',
    door: '去栖木镇广场',
  },
  plaza: { shop: '购买食材', miya: '与米娅对话', door: '回小馆' },
};
const describe = (area: PlayArea, id: string) => isTable(id) ? '客人就座和上菜' : LEGEND[area][id] ?? '可交互';

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, String(value)));
  return element;
}

const MAP_WIDTH = 160;
const MAP_HEIGHT = 90;
const { width, height } = theme.viewport;
const sx = (x: number) => x / width * MAP_WIDTH;
const sy = (y: number) => y / height * MAP_HEIGHT;

function drawFloor(map: SVGSVGElement, area: PlayArea, bounds?: MapRect, obstacles: MapRect[] = []): void {
  function rectangle({ x, y, width: w, height: h }: MapRect, fill: string): void {
    map.append(svg('rect', { x: sx(x - w / 2), y: sy(y - h / 2), width: sx(w), height: sy(h), fill }));
  }
  const colors = theme.colors;
  if (bounds) {
    rectangle(bounds, colors.floorB);
    for (const obstacle of obstacles) rectangle(obstacle, '#ad885f');
    return;
  }
  const { tile, cols, rows } = theme.world;
  const x = (width - tile * cols) / 2;
  const y = (height - tile * rows) / 2;
  function floor(col: number, row: number, w: number, h: number, fill: string): void {
    map.append(svg('rect', { x: sx(x + col * tile), y: sy(y + row * tile), width: sx(w * tile), height: sy(h * tile), fill }));
  }
  floor(0, 0, cols, rows, area === 'restaurant' ? colors.wall : colors.grassB);
  if (area === 'restaurant') floor(1, 1, cols - 2, rows - 2, colors.floorB);
  else {
    floor(0, 8, cols, 2, colors.pathA);
    floor(16, 0, cols - 16, rows, colors.pathA);
  }
}

export function createHudMap(map: SVGSVGElement) {
  const player = svg('circle', { id: 'map-player', cx: 0, cy: 0, r: 2.8, class: 'map-player', visibility: 'hidden' });
  let area: PlayArea = 'restaurant';
  let landmarks: MapLandmark[] = [];
  let bounds: MapRect | undefined;
  let obstacles: MapRect[] = [];

  function mark(landmark: MapLandmark, index: number, numbered: boolean): SVGGElement {
    const { x, y, width: w, height: h } = landmark.rect;
    const group = svg('g', { 'data-landmark': landmark.id, class: 'map-landmark' });
    group.append(svg('rect', {
      x: sx(x - w / 2), y: sy(y - h / 2), width: sx(w), height: sy(h), rx: 1,
    }));
    const title = svg('title', {});
    title.textContent = landmark.label;
    group.append(title);
    if (numbered) {
      const number = svg('text', { x: sx(x), y: sy(y), 'text-anchor': 'middle', 'dominant-baseline': 'central' });
      number.textContent = String(index + 1);
      group.append(number);
    }
    return group;
  }

  function target(): string | undefined {
    const { order } = getState().business;
    if (!order || area !== 'restaurant') return;
    return order.step === 'ordered' ? 'stove' : order.step === 'cooked' ? order.table : 'counter';
  }

  function highlight(svgMap = map): void {
    const current = target();
    svgMap.querySelectorAll<SVGGElement>('[data-landmark]').forEach((item) => {
      item.classList.toggle('is-target', item.dataset.landmark === current);
    });
  }

  function draw(svgMap: SVGSVGElement, numbered: boolean): void {
    svgMap.replaceChildren();
    svgMap.dataset.area = area;
    drawFloor(svgMap, area, bounds, obstacles);
    svgMap.append(...landmarks.map((item, index) => mark(item, index, numbered)));
    highlight(svgMap);
  }

  function setLayout(next: PlayArea, items: MapLandmark[], room?: MapRect, solids: MapRect[] = []): void {
    area = next;
    bounds = room;
    obstacles = solids;
    landmarks = items.map(({ id, label, rect: { x, y, width, height } }) => ({ id, label, rect: { x, y, width, height } }));
    draw(map, false);
    player.setAttribute('visibility', 'hidden');
    map.append(player);
  }

  function setPosition(x: number, y: number): void {
    player.setAttribute('cx', String(x * MAP_WIDTH));
    player.setAttribute('cy', String(y * MAP_HEIGHT));
    player.removeAttribute('visibility');
  }

  function show(parent: HTMLElement): void {
    const panel = openGamePanel(parent, `地图 · ${AREA_LABELS[area]}`);
    if (!panel) return;
    const mapDetail = svg('svg', { class: 'mini-map map-detail', viewBox: `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`, 'aria-hidden': 'true' });
    draw(mapDetail, true);
    const playerDetail = player.cloneNode() as SVGCircleElement;
    playerDetail.removeAttribute('id');
    // 避免玩家位置盖住设施上的编号。
    playerDetail.setAttribute('r', '2');
    mapDetail.insertBefore(playerDetail, mapDetail.querySelector('.map-landmark'));
    const hint = document.createElement('p');
    hint.className = 'map-hint';
    const next = landmarks.find((item) => item.id === target());
    hint.textContent = next ? `白点是你。下一步：${next.label}，${describe(area, next.id)}。` : '白点是你。按地图编号找设施，靠近后按 E。';
    const list = document.createElement('ol');
    list.className = 'map-legend';
    for (const item of landmarks) {
      const li = document.createElement('li');
      li.textContent = `${item.label} · ${describe(area, item.id)}`;
      list.append(li);
    }
    panel.body.append(mapDetail, hint, list);
  }

  setLayout(area, []);
  return { setLayout, setPosition, highlight, show };
}
