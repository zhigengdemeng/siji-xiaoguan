import Phaser from 'phaser';
import foodUrl from '../../assets/menu-food.png';
import { foodCells } from '../config/foodArt';
import { TABLES, PASSES } from '../config/restaurantLayout';
import { walk } from './diners';
import { serve, mealProgress } from '../core/business';
import { getState } from '../core/state';
import type { PlayerMotion } from './playerMotion';

export function preloadMeal(scene: Phaser.Scene) {
  if (!scene.textures.exists('meal')) {
    scene.load.spritesheet('meal', foodUrl, { frameWidth: 362, frameHeight: 362 });
  }
}

export function createMeal(scene: Phaser.Scene, motion: PlayerMotion, sx: (n: number) => number, sy: (n: number) => number, graph: ReturnType<typeof import('./roomRoutes').routes>) {
  const tray = scene.add.graphics();
  tray.fillStyle(0x57301c).fillRoundedRect(-17, -2, 34, 6, 2);
  tray.fillStyle(0xe39b4e).fillRect(-16, -1, 32, 2);
  for (const x of [-12, 8]) {
    tray.fillStyle(0x63392b).fillRect(x - 1, 0, 6, 5);
    tray.fillStyle(0xffcf98).fillRect(x, 0, 4, 4);
  }
  const plate = scene.add.ellipse(0, 0, 21, 10, 0xfff1cb).setStrokeStyle(2, 0x925634);
  const rim = scene.add.ellipse(0, 0, 15, 6, 0xe9d3ac);
  const food = scene.add.image(0, 0, 'meal').setOrigin(.5, .9);
  const steam = scene.add.graphics();
  const meal = scene.add.container(0, 0, [tray, plate, rim, food, steam]).setVisible(false);
  const key = 'server-aman';
  if (!scene.textures.exists(key)) scene.textures.createCanvas(key, 24, 32);
  const server = scene.add.image(0, 0, key).setOrigin(.5, 1).setScale(1.7).setVisible(false);
  let settingDown = 0;
  let delivery: ReturnType<typeof walk> | undefined;
  let returning: ReturnType<typeof walk> | undefined;
  let route: [number,number][] = [];
  function update(time: number, delta: number) {
    if (returning?.(delta)) {
      returning = undefined;
      server.setVisible(false);
    }
    const order = getState().business.order;
    const table = TABLES.find(item => item.id === order?.table);
    if (!table || !order || order.step === 'ordered') {
      if (delivery) {
        server.setVisible(false);
        delivery = undefined;
      }
      meal.setVisible(false);
      return;
    }
    const pass = PASSES.find(item => item.id === order.pass);
    const assigned = pass && getState().business.staff.includes('aman');
    if (assigned && !delivery && !returning) {
      route = graph.deliver(pass.box, table.box);
      if (route.length < 2) route = [[pass.box[0],pass.box[3]+25], ...route];
      settingDown = 0;
      delivery = walk(scene, server, 154, route, sx, sy);
    }
    if (delivery && (settingDown > 0 || delivery(delta))) {
      server.setFlipX(table.plate[0] < route[route.length - 1][0]);
      settingDown += delta;
    }
    if (settingDown >= 360 && delivery) {
      delivery = undefined;
      returning = walk(scene, server, 154, [...route].reverse(), sx, sy);
      serve(table.id, true);
      meal.setVisible(false);
      return;
    }
    const carrying = order.step === 'cooked' && (!pass || !!delivery);
    const progress = carrying || pass ? 0 : mealProgress(order);
    // Let the actor reach forward before the plate appears on the table.
    const handoff = !carrying && !pass && progress < .01;
    meal.setVisible(!handoff);
    if (delivery) {
      meal.setPosition(server.x + (server.flipX ? -18 : 18), server.y - 19 + Math.min(1, settingDown / 360) * 5).setDepth(server.y + 1);
    } else if (pass) {
      const [x, y, right, bottom] = pass.box;
      meal.setPosition(sx((x + right) / 2), sy(y - 8)).setDepth(sy(bottom) + 1);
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
      meal.setPosition(x, y - 3 * (1 - settle) ** 2).setDepth(y + 2);
    }
    tray.setVisible(carrying);
    plate.setVisible(!carrying);
    rim.setVisible(!carrying);
    const size = carrying ? 22 : progress < .55 ? 20 : 14;
    food.setFrame(foodCells.indexOf(order.recipeId)).setDisplaySize(size, size).setVisible(progress < 1);
    steam.clear();
    if (order.recipeId === 'vegetable_soup' && progress < .55) {
      for (let i = 0; i < 3; i++) {
        const rise = (time / 1050 + i / 3) % 1;
        steam.fillStyle(0xfff9df, .85 * (1 - rise))
          .fillEllipse((i - 1) * 5 + Math.sin(rise * 6), -size - rise * 10, 2, 5);
      }
    }
  }
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, update));
}
