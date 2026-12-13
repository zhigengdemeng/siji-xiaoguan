import { isLocked } from '../core/runtime';
import Phaser from 'phaser';
import { TABLES } from '../config/restaurantLayout';
import { dish, mealProgress } from '../core/business';
import { getState } from '../core/state';

// All parts use the same right-facing seated pose. The opposite seat mirrors it.
const seated = [
  '....#######',
  '...#cccwwcc#',
  '..#clllcwwcc#',
  '..#cllllcwcc#',
  '..#cclllcclc####',
  '..#ccllllcclssss#',
  '..#dcclllww#ssss#',
  '..#ddccllww#####',
  '..#ddd####cccc#',
  '..#dddcccccccd#',
  '...#dddddddddd#',
  '....#######ddd#',
  '..........#ddd#',
  '..........#www##',
  '..........#bbbbb#',
  '...........#####',
];
const face = [
  '...########',
  '..#ssssssss#',
  '.#ssssssssss#',
  '.#ssssssssss#',
  '.#sssssss#ss#',
  '#psssssss#sss#',
  '#spssrrssssss#',
  '.#pssssssssb#',
  '..##ppssssss#',
  '....#pppp###',
  '....#sss#',
];
const fringe = [
  '....#######',
  '..##hhhhhhh##',
  '.#hhhHHHHhhhh#',
  '#hhHHhhhhHHhhh#',
  '#hhhhhhhhhhhhh#',
  '#hhhhhhhhh#hhh#',
  '#bhhhh#hh#..##',
  '#bhhh#.#h#',
  '.#bhh#..#',
  '.#bbh#',
  '..#bb#',
  '...##',
];
const styles = [
  ['..####', '.#hHHh#', '#hhhhh#', '#bhhhh#', '.#bbh#', '..###'],
  ['..###', '.#hHh#', '#hHHhh#', '#hhhhh#', '#bhhhh#', '#bhhhh#', '#bhhhh#', '#bhhhh#', '.#bhhh#', '.#bbhh#', '..####'],
  ['...##..##', '..#hh##hh#', '.#hhhhhHhh#', '..#hhhhhhh#'],
  ['..####', '.#hHHh#', '#hHhhh#', '#hhhhh#', '.#hhh#', '..#hh#', '..#hh#', '.#bhh#', '.#bh#', '..##'],
];
const hair = [
  ['#864633','#c5794a'], ['#47374a','#79617b'], ['#477978','#76a69a'],
  ['#c78643','#ffce75'], ['#a55564','#e38689'], ['#747584','#c1c1c0'],
];
const clothes = [
  ['#ad503d','#f68357'], ['#4a7568','#86bd8c'], ['#49618c','#7ea6cd'],
  ['#975378','#db87a1'], ['#b7742f','#f7ba46'], ['#795197','#b990ce'],
];
const skins = [['#ffdaab','#d69269'], ['#d99a69','#a86149'], ['#ffe3bd','#eeab88']];

function paintGuest(scene: Phaser.Scene, key: string, seed: number, bite: number, stride = 0) {
  const rng = new Phaser.Math.RandomDataGenerator([String(seed)]);
  const texture = scene.textures.get(key) as Phaser.Textures.CanvasTexture;
  const ctx = texture.getContext();
  ctx.clearRect(0, 0, 24, 32);
  const [h, H] = rng.pick(hair);
  const [c, l] = rng.pick(clothes);
  const [s, p] = rng.pick(skins);
  const colors: Record<string, string> = {
    '#': '#38242a', d: '#474158', b: '#553438', w: '#fff1cc', r: '#dc7962', h, H, c, l, s, p,
  };
  function layer(rows: string[], x: number, y: number) {
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        if (row[dx] === '.') continue;
        ctx.fillStyle = colors[row[dx]];
        ctx.fillRect(x + dx, y + dy, 1, 1);
      }
    });
  }
  const style = rng.integerInRange(0, styles.length - 1);
  layer(styles[style], [3, 3, 6, 1][style], [0, 9, 1, 6][style]);
  layer(seated, 5, 16);
  layer(face, 6, 8);
  layer(fringe, 4, 3);
  if (style === 0 || style === 3) layer(['.w.', 'wlw', '.w.'], 4, 7);
  if (rng.frac() < 0.32) layer(['########', '....#..#', '....####'], 10, 11);
  if (bite) {
    ctx.clearRect(17, 20, 7, 4);
    layer(['ccc#', 'ccw#', 'cww#', 'ddd#'], 13, 20);
    const handY = bite === 1 ? 17 : 14;
    layer(['..ww#', '..###', '...#', '.#ss#', '#css#', '#cll#', '#cl#', '#lc#', '.##'], 16, handY - 3);
    if (bite === 2) layer(['###'], 14, 12);
  }
  if (stride) {
    ctx.clearRect(0, 24, 24, 8);
    layer(['#ddddddd#','#ddddddd#'], 7, 24);
    for (const side of [-1, 1]) {
      const lift = side === stride ? 1 : 0;
      layer(['#dd#','#dd#','#ww#','#bb##','#####'], 9 + side * (lift ? 3 : 2), 27 - lift);
    }
  }
  texture.refresh();
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
}

type Point = [number, number];
export function walk(scene: Phaser.Scene, image: Phaser.GameObjects.Image, seed: number,
  route: Point[], sx: (v: number) => number, sy: (v: number) => number) {
  let frame = -1, elapsed = 0, index = 1;
  image.setPosition(sx(route[0][0]), sy(route[0][1])).setVisible(true);
  return (delta: number) => {
    if (isLocked()) delta = 0;
    elapsed += delta;
    const next = Math.floor(elapsed / 155) % 2;
    if (frame !== next) {
      frame = next;
      paintGuest(scene, image.texture.key, seed, 0, frame ? 1 : -1);
    }
    const [x,y] = route[index];
    const dx = sx(x) - image.x, dy = sy(y) - image.y;
    const distance = Math.hypot(dx, dy);
    const ratio = distance ? Math.min(1, delta * .115 / distance) : 1;
    if (dx) image.setFlipX(dx < 0);
    image.setPosition(image.x + dx * ratio, image.y + dy * ratio).setDepth(image.y);
    if (ratio === 1) index++;
    return index === route.length;
  };
}

export function createDiners(scene: Phaser.Scene, sx: (v: number) => number, sy: (v: number) => number, player: Phaser.GameObjects.Rectangle, graph: ReturnType<typeof import('./roomRoutes').routes>) {
  const seats = TABLES.flatMap((table, index) => ('solo' in table ? [false] : [false, true]).map(right => {
    const key = 'diner-' + table.id + (right ? '-right' : '-left');
    if (!scene.textures.exists(key)) scene.textures.createCanvas(key, 24, 32);
    const [left, y] = table.seat;
    const x = right ? table.box[0] + table.box[2] - left : left;
    const guest = scene.add.image(sx(x), sy(y) + 16, key).setOrigin(0.5, 1)
      .setScale(1.7).setFlipX(right).setDepth(sy(y) + 17);
    scene.tweens.add({
      targets: guest, scaleY: 1.73, duration: 1450 + 90 * index,
      delay: right ? 730 : 0, ease: 'Sine.easeInOut', repeat: -1, yoyo: true,
    });
    return { table, x, key, guest, index, right, seed: 0, bite: 0, arrival: undefined as ReturnType<typeof walk> | undefined };
  }));
  const label = scene.add.text(0, 0, '', {
    fontFamily: 'system-ui, "Microsoft YaHei", sans-serif', fontSize: '12px',
    color: '#fff3d6', backgroundColor: '#473124', padding: { x: 5, y: 2 },
  }).setOrigin(0.5, 1).setDepth(1000);
  let lastGroup = '';
  function eat(_time: number, delta: number) {
    for (const s of seats) {
      if (s.arrival?.(delta)) {
        s.arrival = undefined;
        s.guest.setFlipX(s.right).setY(sy(s.table.seat[1]) + 16).setDepth(sy(s.table.seat[1]) + 17);
        paintGuest(scene, s.key, s.seed, 0);
      }
    }
    const overlaps = Math.abs(player.x - label.x) < label.width / 2 + 16
      && player.y > label.y - label.height && player.y < label.y + 58;
    label.setAlpha(overlaps ? 0 : 1);
    const { order } = getState().business;
    if (order?.step !== 'served') return;
    const progress = mealProgress(order);
    for (const seat of seats) {
      if (seat.arrival || seat.table.id !== order.table) continue;
      const cycle = (progress * (seat.right ? 5 : 6) + (seat.right ? .38 : 0)) % 1;
      let bite = 0;
      if (progress > .04 && progress < .97 && cycle > .2 && cycle < .68) {
        bite = cycle > .33 && cycle < .54 ? 2 : 1;
      }
      if (seat.bite !== bite) {
        seat.bite = bite;
        paintGuest(scene, seat.key, seat.seed, bite);
      }
    }
    if (progress >= 1 && label.text.endsWith('用餐中')) {
      label.setText(label.text.replace('用餐中', '等结账'));
    }
  }
  scene.events.on(Phaser.Scenes.Events.UPDATE, eat);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, eat));
  return () => {
    const { day, business, dinerSeed } = getState();
    const { phase, order, served } = business;
    const active = TABLES.findIndex(t => t.id === order?.table);
    const group = [day, served, active, phase, business.waiting?.table].join('/');
    if (group !== lastGroup) {
      const entering = !!lastGroup;
      lastGroup = group;
      for (const seat of seats) {
        const { index, right, guest, key } = seat;
        const waiting = seat.table.id === business.waiting?.table;
        const visible = phase === 'open' && active >= 0 && (index === active || waiting
          || (!right && (seat.table.id === 'table_d' || seat.table.id === 'table_b' || (!business.waiting && seat.table.id === 'table_f'))));
        const seated = guest.visible && entering;
        guest.setVisible(visible);
        if (!visible) { seat.arrival = undefined; continue; }
        if (seated) continue;
        const seed = dinerSeed + day * 10007 + index * 103 + Number(right) + (served + Number(waiting)) * 31;
        seat.seed = seed;
        seat.bite = 0;
        if (entering && 'solo' in seat.table) {
          const [x,y] = seat.table.seat;
          const path = graph.arrive(seat.table.chairs[0].box);
          seat.arrival = walk(scene, guest, seed, [[940,985], ...path, [x,y+32]], sx, sy);
        } else {
          guest.setPosition(sx(seat.x), sy(seat.table.seat[1]) + 16);
          paintGuest(scene, key, seed, 0);
        }
      }
    }
    label.setVisible(active >= 0 && !!order);
    if (!order || active < 0) return;
    const table = TABLES[active];
    const status = order.step === 'ordered' ? dish()?.name : order.step === 'cooked' ? '等上菜' : '用餐中';
    label.setPosition(sx((table.box[0] + table.box[2]) / 2), sy(table.seat[1]) - 42)
      .setText(table.label + ' · ' + status);
  };
}
