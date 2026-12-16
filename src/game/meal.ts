import Phaser from 'phaser';
import foodUrl from '../../assets/menu-food.png';
import { foodCells } from '../config/foodArt';
import { TABLES, PASSES, tableName } from '../config/restaurantLayout';
import { walk } from './diners';
import { orders, serve, mealProgress } from '../core/business';
import { isLocked } from '../core/runtime';
import { getState, type ServiceOrder } from '../core/state';
import type { PlayerMotion } from './playerMotion';

export function preloadMeal(scene: Phaser.Scene) {
  if (!scene.textures.exists('meal')) {
    scene.load.spritesheet('meal', foodUrl, { frameWidth: 362, frameHeight: 362 });
  }
}

export function createMeal(scene: Phaser.Scene, motion: PlayerMotion, sx: (n: number) => number, sy: (n: number) => number, graph: ReturnType<typeof import('./roomRoutes').routes>) {
  function placeSetting() {
    const plate = scene.add.ellipse(0, 0, 21, 10, 0xfff1cb).setStrokeStyle(2, 0x925634);
    const rim = scene.add.ellipse(0, 0, 15, 6, 0xe9d3ac);
    const food = scene.add.image(0, 0, 'meal').setOrigin(.5, .9);
    const steam = scene.add.graphics();
    const meal = scene.add.container(0, 0, [plate, rim, food, steam]).setVisible(false);
    return { plate, rim, food, steam, meal };
  }
  const key = 'server-aman';
  if (!scene.textures.exists(key)) scene.textures.createCanvas(key, 24, 32);
  const server = scene.add.image(0, 0, key).setOrigin(.5, 1).setScale(1.7).setVisible(false);
  function createPlates() {
    const tray = scene.add.graphics();
    tray.fillStyle(0x57301c).fillRoundedRect(-17, -2, 34, 6, 2);
    tray.fillStyle(0xe39b4e).fillRect(-16, -1, 32, 2);
    for (const x of [-12, 8]) {
      tray.fillStyle(0x63392b).fillRect(x - 1, 0, 6, 5);
      tray.fillStyle(0xffcf98).fillRect(x, 0, 4, 4);
    }
    const first = placeSetting();
    const second = placeSetting();
    const settings = [first, second];
    const { meal } = first;
    meal.addAt(tray, 0);
    const pickup = scene.add.text(0, 0, '', {
      fontSize: '12px', color: '#fff3cf', backgroundColor: '#56331d',
      padding: { x: 5, y: 3 },
    }).setOrigin(.5, 1).setDepth(1100).setVisible(false);
    return { settings, second, meal, tray, pickup };
  }

  // Keep the tray attached to its ticket, independent of the selected HUD card.
  const plates = new Map<ServiceOrder, ReturnType<typeof createPlates>>();
  const queue = new Set<ServiceOrder>();
  let delivery: { ticket: ServiceOrder; walkTo: ReturnType<typeof walk>; route: [number, number][]; lower: number } | undefined;
  let returning: ReturnType<typeof walk> | undefined;

  const cleanupKey = 'room-cleaner';
  if (!scene.textures.exists(cleanupKey)) scene.textures.createCanvas(cleanupKey, 24, 32);
  const cleaner = scene.add.image(0, 0, cleanupKey).setOrigin(.5, 1).setScale(1.7).setVisible(false);
  const cloth = scene.add.graphics().setVisible(false);
  type Plate = ReturnType<typeof placeSetting>['meal'];
  const cleaning: {table: typeof TABLES[number]; dishes: Plate[]}[] = [];
  const stack: Plate[] = [];
  let travel: ReturnType<typeof walk> | undefined;
  let from = PASSES[0].box;
  let returningDishes = false;
  let elapsed = 0;
  function tidy(delta:number, tickets:ServiceOrder[]) {
    if (isLocked()) return;
    const job = cleaning[0];
    if (!travel && !elapsed) returningDishes = !job;
    if (!job && !cleaner.visible) return;
    if (!travel && !elapsed) {
      const destination = job?.table.box ?? PASSES[0].box;
      const route = graph.deliver(from,destination);
      from = destination;
      if (route.length > 1) travel = walk(scene,cleaner,97,route,sx,sy);
    }
    const arrived = !travel || travel(delta);
    const dir = cleaner.flipX ? -1 : 1;
    stack.forEach((plate,i)=>plate.setPosition(cleaner.x+dir*14,cleaner.y-19-i*3).setDepth(cleaner.y+1+i));
    if (!arrived) return;
    travel = undefined;
    if (returningDishes || !job) {
      for (const plate of stack.splice(0)) plate.destroy();
      cleaner.setVisible(false);
      return;
    }
    // A new seating at the same table takes priority over cosmetic cleanup.
    if (tickets.some(t=>t.table===job.table.id)) {
      for (const plate of job.dishes) plate.destroy();
      cloth.clear().setVisible(false);
      cleaning.shift();
      elapsed=0;
      return;
    }
    elapsed += delta;
    const [l,t,r,b] = job.table.box;
    const x = sx((l+r)/2), y = sy((t+b)/2);
    cleaner.setFlipX(cleaner.x>x);
    if (elapsed < 380) {
      const amount = elapsed/380;
      job.dishes.forEach((plate,i)=>{
        const px = i===1 && 'secondPlate' in job.table ? job.table.secondPlate[0] : job.table.plate[0];
        plate.setPosition(Phaser.Math.Linear(sx(px),cleaner.x + (cleaner.flipX ? -14 : 14),amount),
          Phaser.Math.Linear(sy(job.table.plate[1]),cleaner.y-19-(stack.length+i)*3,amount)-Math.sin(Math.PI*amount)*4);
        plate.setDepth(cleaner.y+2+i);
      });
      return;
    }
    stack.push(...job.dishes.splice(0));
    const phase = (elapsed-380)/1100;
    // Work on the near edge, keeping the brush clear of the centrepiece.
    const small = !('chairs' in job.table) || 'solo' in job.table;
    const reach = Phaser.Math.Clamp(cleaner.y - 13 - y, small ? -12 : -29, small ? 12 : 24);
    const cx = Math.round(x + Math.sin(phase*4*Math.PI)*(small ? 8 : 14));
    const cy = Math.round(y + reach + Math.cos(phase*2*Math.PI)*4);
    cloth.clear().setVisible(true).setDepth(Math.max(cleaner.y,y)+12);
    if (phase < .82) {
      cloth.fillStyle(0x583222).fillRect(cx-8,cy-3,16,8);
      cloth.fillStyle(0x7bc6ad).fillRect(cx-7,cy-2,14,6);
      cloth.fillStyle(0xe6fff1).fillRect(cx-6,cy,12,2);
      const hx = Math.round(cleaner.x + (cleaner.flipX ? -10 : 10));
      const hy = Math.round(cleaner.y - 13);
      cloth.lineStyle(4,0x532916).lineBetween(hx,hy,cx,cy-2);
      cloth.lineStyle(2,0xeaa356).lineBetween(hx,hy,cx,cy-2);
      cloth.fillStyle(0x583222).fillRect(hx-4,hy-3,9,7);
      cloth.fillStyle(0xffd5a3).fillRect(hx-3,hy-2,7,5);
    }
    if (phase>.6) {
      for (const side of [-1,1]) {
        const px = x+side*8, py=y-side*6;
        cloth.fillStyle(0xfffee6).fillRect(px-4,py,10,2).fillRect(px,py-4,2,10);
      }
    }
    if (phase>=1) {
      cloth.setVisible(false);
      elapsed=0;
      cleaning.shift();
    }
  }

  function update(time: number, delta: number) {
    const tickets = orders();
    const staffed = getState().business.staff.includes('aman');
    for (const [ticket, view] of plates) {
      if (tickets.includes(ticket) && ticket.step !== 'ordered') continue;
      plates.delete(ticket);
      view.pickup.destroy();
      const table = TABLES.find(t=>t.id===ticket.table);
      const dishes:Plate[] = [];
      for (const {meal} of view.settings) {
        if (meal.visible && ticket.step==='served' && table && getState().business.phase==='open') dishes.push(meal);
        else meal.destroy();
      }
      if (table && dishes.length) cleaning.push({table,dishes});
    }
    tidy(delta,tickets);
    for (const ticket of queue) {
      if (!staffed || !ticket.pass || ticket.step !== 'cooked' || !tickets.includes(ticket)) queue.delete(ticket);
    }
    for (const ticket of tickets) {
      if (ticket.step === 'ordered') continue;
      if (!plates.has(ticket)) plates.set(ticket, createPlates());
      if (staffed && ticket.pass && ticket.step === 'cooked') queue.add(ticket);
    }
    if (delivery && !queue.has(delivery.ticket)) {
      delivery = undefined;
      server.setVisible(false);
    }
    if (!isLocked()) {
      if (returning?.(delta)) {
        returning = undefined;
        server.setVisible(false);
      }
      const ticket = queue.values().next().value;
      if (ticket && !delivery && !returning) {
        const pass = PASSES.find(item => item.id === ticket.pass);
        const table = TABLES.find(item => item.id === ticket.table);
        if (pass && table) {
          const route = graph.deliver(pass.box, table.box);
          if (route.length === 1) route.unshift([pass.box[0],pass.box[3]+25]);
          if (route.length) delivery = { ticket, route, walkTo: walk(scene, server, 154, route, sx, sy), lower: 0 };
        }
      }
      if (delivery && (delivery.lower > 0 || delivery.walkTo(delta))) {
        const { ticket, route } = delivery;
        const table = TABLES.find(item => item.id === ticket.table)!;
        server.setFlipX(table.plate[0] < route[route.length - 1][0]);
        delivery.lower += Math.max(1, delta);
        if (delivery.lower >= 360) {
          delivery = undefined;
          queue.delete(ticket);
          const nextPass = queue.values().next().value?.pass;
          const counter = PASSES.find(item => item.id === nextPass);
          const back = counter ? graph.deliver(table.box, counter.box) : [...route].reverse();
          if (back.length >= 2) returning = walk(scene, server, 154, back, sx, sy);
          else server.setVisible(false);
          serve(ticket.table, true);
        }
      }
    }
    for (const [order, view] of plates) {
      render(order, view, time);
    }
  }

  function render(order: ServiceOrder, view: ReturnType<typeof createPlates>, time: number) {
    const {pickup, second, meal, tray, settings} = view;
    pickup.setVisible(false);
    second.meal.setVisible(false);
    meal.setScale(1);
    const table = TABLES.find(item => item.id === order.table);
    if (!table) return;
    const pass = PASSES.find(item => item.id === order.pass);
    const assigned = queue.has(order);
    const delivering = delivery?.ticket === order;
    const carrying = order.step === 'cooked' && (!pass || delivering);
    const progress = carrying || pass ? 0 : mealProgress(order);
    // Let the actor reach forward before the plate appears on the table.
    const handoff = !carrying && !pass && progress < .01;
    meal.setVisible(!handoff);
    if (delivery && delivering) {
      meal.setPosition(server.x + (server.flipX ? -18 : 18), server.y - 19 + Math.min(1, delivery.lower / 360) * 5).setDepth(server.y + 1);
    } else if (pass) {
      const [x, y, right, bottom] = pass.box;
      pickup.setText(tableName(table.id) + ' · ' + (assigned ? '待送' : '待取'))
        .setPosition(sx((x + right) / 2), sy(y) - 28).setVisible(true);
      meal.setPosition(sx((x + right) / 2), sy(y + 10)).setDepth(sy(bottom) + 1);
    } else if (carrying) {
      const facing = motion.facing;
      const side = facing === 'left' ? -1 : facing === 'right' ? 1 : 0;
      const bob = Math.sin(time / 165) * .7;
      const offset = facing === 'up' ? 14 : side * 21;
      meal.setPosition(motion.target.x + offset, motion.feetY - (facing === 'up' ? 30 : 21) + bob);
      meal.setDepth(motion.feetY + (facing === 'up' ? -1 : 1));
    } else {
      const [left, top] = table.plate;
      const x = sx(left);
      const y = sy(top);
      // The reach pose covers the handoff. Settle the plate vertically at its place.
      const settle = Phaser.Math.Clamp((progress - .01) * 75, 0, 1);
      const height = y - 3 * (1 - settle) ** 2;
      meal.setPosition(x, height).setDepth(y + 2);
      if ('secondPlate' in table && !handoff) {
        meal.setScale(.78);
        second.meal.setVisible(true).setScale(.78)
          .setPosition(sx(table.secondPlate[0]), height).setDepth(y + 2);
      }
    }
    tray.setVisible(carrying);
    for (const { meal: serving, plate, rim, food, steam } of settings) {
      if (!serving.visible) continue;
      plate.setVisible(!carrying);
      rim.setVisible(!carrying);
      const size = carrying ? 22 : progress < .35 ? 20 : progress < .7 ? 16 : 11;
      food.setFrame(foodCells.indexOf(order.recipeId)).setDisplaySize(size, size).setVisible(progress < 1);
      steam.clear();
      if (progress >= 1) {
        steam.fillStyle(0x9e562f).fillRect(-4, -1, 2, 1).fillRect(3, 1, 1, 1);
        steam.fillStyle(0xfffcf4).fillRect(-6, -3, 5, 1);
      }
      if (order.recipeId === 'vegetable_soup' && progress < .55) {
        for (let i = 0; i < 3; i++) {
          const rise = (time / 1050 + i / 3) % 1;
          steam.fillStyle(0xfff9df, .85 * (1 - rise))
            .fillEllipse((i - 1) * 5 + Math.sin(rise * 6), -size - rise * 10, 2, 5);
        }
      }
    }
  }
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, update));
}
