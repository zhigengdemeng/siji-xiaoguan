import { isDining } from '../core/business';
import type { MapLandmark, MapRect, PlayArea } from '../bridge';
import interiorUrl from '../../assets/restaurant/interior-v2.png';
import theme from '../config/theme.json';
import { isPlazaPath, PLAZA_TREES } from '../config/plazaLayout';
import { protagonistArt } from '../config/protagonists';
import { getState } from '../core/state';
import { openGamePanel } from './gamePanel';

export const AREA_LABELS: Record<PlayArea, string> = { restaurant: '四季小馆', plaza: '栖木镇广场' };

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

const view = ({ x, y, width: w, height: h }: MapRect) => ({
  x: sx(x - w / 2), y: sy(y - h / 2), width: sx(w), height: sy(h),
});

function drawFloor(map: SVGSVGElement, area: PlayArea, bounds?: MapRect, preview?: string): void {
  const colors = theme.colors;
  if (area === 'restaurant') {
    if (bounds) map.append(svg('image', {
      ...view(bounds), href: preview ?? interiorUrl, preserveAspectRatio: 'none', class: 'map-interior-art',
    }));
    return;
  }
  const { tile, cols, rows } = theme.world;
  const x = (width - tile * cols) / 2;
  const y = (height - tile * rows) / 2;
  map.append(svg('rect', { width: MAP_WIDTH, height: MAP_HEIGHT, fill: '#536f42' }));
  const ground = svg('g', { 'shape-rendering': 'crispEdges' });
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const path = isPlazaPath(col, row);
      const alt = (row + col) % 2 === 0;
      ground.append(svg('rect', {
        x: sx(x + col * tile), y: sy(y + row * tile), width: sx(tile), height: sy(tile),
        fill: path ? (alt ? colors.pathA : colors.pathB) : (alt ? colors.grassA : colors.grassB),
      }));
    }
  }
  map.append(ground);
  for (const [col, row] of PLAZA_TREES) {
    const tree = svg('g', { transform: `translate(${sx(x + (col + 0.5) * tile)} ${sy(y + (row + 0.5) * tile)})` });
    tree.append(
      svg('path', { d: 'M-1 1h2v3h-2z', fill: '#715234' }),
      svg('path', { d: 'M-1-3h2v1h1v1h1v3h-6v-3h1v-1h1z', fill: colors.leaf }),
      svg('path', { d: 'M-1-2h2v1h1v1h-4v-1h1z', fill: '#7f9c58' }),
    );
    map.append(tree);
  }
}

function createPlayerPin(): SVGGElement {
  const art = protagonistArt(getState().profile.gender);
  const pin = svg('g', { id: 'map-player', class: 'map-player', visibility: 'hidden', 'data-avatar': art.id });
  const face = svg('svg', { x: -5, y: -5, width: 10, height: 10, viewBox: '17 6 30 30' });
  face.append(svg('image', { href: art.url, width: art.frameSize * 6, height: art.frameSize * 4 }));
  pin.append(svg('path', { d: 'M-2 3.8H2L0 6.3Z' }), svg('circle', { r: 5.2 }), face);
  return pin;
}

export function createHudMap(map: SVGSVGElement) {
  const player = createPlayerPin();
  let area: PlayArea = 'restaurant';
  let landmarks: MapLandmark[] = [];
  let preview: string | undefined;
  let bounds: MapRect | undefined;

  function mark(landmark: MapLandmark): SVGGElement {
    const group = svg('g', { 'data-landmark': landmark.id, 'aria-label': landmark.label, class: 'map-landmark' });
    group.append(svg('rect', { ...view(landmark.rect), rx: 1 }));
    const title = svg('title', {});
    title.textContent = landmark.label;
    group.append(title);
    return group;
  }

  function target(): string | undefined {
    const { order } = getState().business;
    if (!order || area !== 'restaurant' || isDining()) return;
    if (order.pass && getState().business.staff.includes('aman')) return order.table;
    return order.step === 'ordered' ? 'stove' : order.step === 'cooked' ? order.pass ?? order.table : 'counter';
  }

  function highlight(svgMap = map): void {
    const current = target();
    svgMap.querySelectorAll<SVGGElement>('[data-landmark]').forEach((item) => {
      item.classList.toggle('is-target', item.dataset.landmark === current);
    });
  }

  function draw(svgMap: SVGSVGElement): void {
    svgMap.replaceChildren();
    svgMap.dataset.area = area;
    drawFloor(svgMap, area, bounds, preview);
    svgMap.append(...landmarks.map(mark));
    highlight(svgMap);
  }

  function setLayout(next: PlayArea, items: MapLandmark[], room?: MapRect, image?: string): void {
    area = next;
    bounds = room;
    preview = image;
    landmarks = items.map(({ id, label, rect: { x, y, width, height } }) => ({ id, label, rect: { x, y, width, height } }));
    draw(map);
    player.setAttribute('visibility', 'hidden');
    map.append(player);
  }

  function setPosition(x: number, y: number): void {
    const px = x * MAP_WIDTH;
    const py = y * MAP_HEIGHT;
    player.setAttribute('transform', `translate(${px} ${py - 6})`);
    player.dataset.x = String(px);
    player.dataset.y = String(py);
    player.removeAttribute('visibility');
  }

  function show(parent: HTMLElement): void {
    const panel = openGamePanel(parent, `地图 · ${AREA_LABELS[area]}`);
    if (!panel) return;
    const crop = bounds ? Object.values(view(bounds)).join(' ') : `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`;
    panel.body.parentElement?.classList.add('map-panel', `map-panel--${area}`);
    const mapDetail = svg('svg', { class: 'mini-map map-detail', viewBox: crop, role: 'img', 'aria-label': `${AREA_LABELS[area]}地图，头像显示你的位置` });
    draw(mapDetail);
    const playerDetail = player.cloneNode(true) as SVGGElement;
    playerDetail.removeAttribute('id');
    mapDetail.append(playerDetail);
    panel.body.append(mapDetail);
  }

  setLayout(area, []);
  return { setLayout, setPosition, highlight, show };
}
