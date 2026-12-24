import residents from '../data/residents.json';
import {direction,verticalStride} from './residentStride';
import {drawMealGuest} from './townLook';
import { guest as dinerProfile } from '../core/guestTaste';
import { isLocked } from '../core/runtime';
import Phaser from 'phaser';
import { TABLES } from '../config/restaurantLayout';
import { orders, mealProgress, readyToPay } from '../core/business';
import { getState, type ServiceOrder } from '../core/state';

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

function paintGuest(scene: Phaser.Scene, key: string, seed: number, bite: number, stride = 0, resident?:string) {
  const rng = new Phaser.Math.RandomDataGenerator([String(seed)]);
  const texture = scene.textures.get(key) as Phaser.Textures.CanvasTexture;
  if(resident)return drawMealGuest(scene,texture,resident,bite,stride);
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
  if (bite === 3 || bite === 4) {
    // Folded paper menu, with a raised page and fingers over the lower edge.
    const page = bite === 3 ? 'bwwwwb' : 'bwwwb.';
    layer(['..bb..', '.bwwb.', page, 'bwwwwb', 'brbrwb', 'bwwwwb', 'bbwwbb', '.bssb.', '..bb..'], 17, 14);
  } else if (bite === 5) {
    layer(['...#..', '..#s#.', '.#sss#', '..#s#.', '..#s#.', '.#ww#.', '.#lc#.', '#llc#.', '###...'], 17, 14);
  } else if (bite) {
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
  let frame = -1, elapsed = 0, index = 1, facing='';
  image.setPosition(sx(route[0][0]), sy(route[0][1])).setVisible(true);
  return (delta: number) => {
    if (isLocked()) delta = 0;
    elapsed += delta;
    const [x,y] = route[index];
    const dx = sx(x) - image.x, dy = sy(y) - image.y;
    const heading=direction(dx,dy),resident=image.getData('resident');
    const next = resident?Math.floor(elapsed / 76) % 8:Math.floor(elapsed/155)%2;
    if (frame !== next||heading!==facing) {
      facing=heading;
      frame = next;
      if(resident&&(heading==='up'||heading==='down')){
        const texture=image.texture as Phaser.Textures.CanvasTexture;
        const ctx=texture.getContext();
        ctx.clearRect(0,0,48,64);
        verticalStride(ctx,resident,heading==='up',next);
        texture.refresh();
      }else paintGuest(scene,image.texture.key,seed,0,resident?Math.sin(frame*Math.PI/4)||.01:frame?1:-1,resident);
    }
    const distance = Math.hypot(dx, dy);
    const ratio = distance ? Math.min(1, delta * .115 / distance) : 1;
    if(resident)image.setFlipX(heading==='left');
    else if(dx)image.setFlipX(dx<0);
    image.setPosition(image.x + dx * ratio, image.y + dy * ratio).setDepth(image.y);
    if (ratio === 1) index++;
    return index === route.length;
  };
}

export function createDiners(scene: Phaser.Scene, sx: (v: number) => number, sy: (v: number) => number, player: Phaser.GameObjects.Rectangle, graph: ReturnType<typeof import('./roomRoutes').routes>) {
  const seats = TABLES.flatMap((table, index) => ('solo' in table ? [false] : [false, true]).map(right => {
    const key = 'diner-' + table.id + (right ? '-right' : '-left');
    if (!scene.textures.exists(key)) scene.textures.createCanvas(key,48,64);
    const [left, y] = table.seat;
    const x = right ? table.box[0] + table.box[2] - left : left;
    const guest = scene.add.image(sx(x), sy(y) + 16, key).setOrigin(0.5, 1)
      .setScale(.94).setFlipX(right).setDepth(sy(y) + 17);
    scene.tweens.add({
      targets: guest, scaleY: .955, duration: 1450 + 90 * index,
      delay: right ? 730 : 0, ease: 'Sine.easeInOut', repeat: -1, yoyo: true,
    });

    guest.setVisible(false);
    const seatBox = 'chairs' in table ? table.chairs[right ? 2 : 0].box : table.box;
    const path = graph.arrive(graph.near(seatBox) < 0 ? table.box : seatBox);
    const route: Point[] = [[940,985], ...path, [x,y+32]];
    const label = right ? undefined : scene.add.text(sx((table.box[0]+table.box[2])/2),sy(y)-43,'',{
      fontFamily:'system-ui, "Microsoft YaHei", sans-serif',fontSize:'12px',
      color:'#fff3d6',backgroundColor:'#473124',padding:{x:5,y:2},
    }).setOrigin(.5,1).setDepth(1000).setVisible(false);
    return { table, x, key, guest, index, right, route, label, seed:0, pose:0, age:0, delay:0,
      name:'', ticket: undefined as ServiceOrder | undefined, leaving:false,
      travel:undefined as ReturnType<typeof walk> | undefined };
  }));

  function sit(s: typeof seats[number]) {
    const y = sy(s.table.seat[1])+16;
    s.guest.setPosition(sx(s.x),y).setVisible(true).setFlipX(s.right).setDepth(y+1);
    s.age = s.pose = 0;
    paintGuest(scene,s.key,s.seed,0,0,s.guest.getData('resident'));
  }

  function update(_time:number, delta:number) {
    if (isLocked()) return;
    for (const s of seats) {
      if (!s.ticket && !s.leaving) continue;
      if (s.delay > 0) {
        s.delay -= delta;
        if (s.delay > 0) continue;
        s.travel = walk(scene,s.guest,s.seed,s.leaving ? [...s.route].reverse() : s.route,sx,sy);
      }
      if (s.travel) {
        if (!s.travel(delta)) continue;
        s.travel = undefined;
        if (s.leaving) {
          s.leaving=false;
          s.guest.setVisible(false);
          continue;
        }
        sit(s);
      }
      const order = s.ticket;
      if (!order) continue;
      s.age += delta;
      const progress = order.step === 'served' ? mealProgress(order) : 0;
      const menu = order.step === 'ordered' && s.age < 2000;
      let pose = 0;
      if (menu) pose = 3 + Math.floor(s.age/460)%2;
      else if (order.step !== 'served' && (s.age+s.seed*19)%5800 < 720) pose=5;
      else if (progress > .04 && progress < .97) {
        const cycle = (progress * (s.right ? 5 : 6) + (s.right ? .38 : 0)) % 1;
        if (cycle > .2 && cycle < .68) pose = cycle > .33 && cycle < .54 ? 2 : 1;
      }
      if (s.pose !== pose) {
        s.pose=pose;
        paintGuest(scene,s.key,s.seed,pose,0,s.guest.getData('resident'));
      }
      const label=s.label;
      if (!label) continue;
      const active = order === getState().business.order;
      const status = menu ? '翻菜单' : order.step === 'ordered' ? '等菜' : order.step === 'cooked' ? '待上菜'
        : readyToPay(order) ? '等结账' : order.result?.perfect && progress < .4 ? '好吃！' : '用餐中';
      const text = (active ? s.name+' · ' : '') + status;
      if (label.text !== text) {
        label.setText(text);
        label.setBackgroundColor(active ? '#56632b' : '#473124');
        label.x = Phaser.Math.Clamp(sx((s.table.box[0]+s.table.box[2])/2),label.width/2+5,955-label.width/2);
      }
      const overlaps = Math.abs(player.x-label.x) < label.width/2+16
        && player.y > label.y-label.height && player.y < label.y+58;
      label.setVisible(!overlaps);
    }
  }
  scene.events.on(Phaser.Scenes.Events.UPDATE,update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>scene.events.off(Phaser.Scenes.Events.UPDATE,update));
  let initialized=false;
  return () => {
    const {day,business,dinerSeed} = getState();
    const tickets = business.phase === 'open' ? orders() : [];
    const leads = new Set<string>(tickets.map(t=>dinerProfile(t).id));
    const companions = residents.filter(p=>!leads.has(p.id));
    let pair=0;
    let stagger=1;
    for (const s of seats) {
      const ticket=tickets.find(t=>t.table===s.table.id);
      const person=ticket && dinerProfile(ticket);
      const id=person && (s.right
        ? pair<companions.length ? companions[(day+pair++)%companions.length].id : undefined
        : person.id);
      if (ticket === s.ticket && (!ticket || id===s.guest.getData('resident'))) continue;
      s.ticket=ticket;
      s.label?.setVisible(false);
      s.delay=0;
      s.travel=undefined;
      s.leaving=false;
      if (!ticket || !person) {
        if (s.guest.visible && business.phase==='open') {
          s.leaving=true;
          s.delay=s.right ? 480 : 1;
        } else s.guest.setVisible(false);
        continue;
      }
      s.guest.setData('resident',id);
      if (!id) {
        s.ticket=undefined;
        s.guest.setVisible(false);
        continue;
      }
      s.name=person.name;
      s.seed=s.right ? dinerSeed+day*10007+s.index*103+person.identity*31 : 101+person.identity*307;
      if (initialized && ticket.step==='ordered') {
        s.guest.setVisible(false);
        s.delay=stagger;
        stagger+=480;
      } else {
        sit(s);
        s.age=2000;
      }
    }
    initialized=true;
  };
}
