import {preloadLook} from '../townLook';
import Phaser from 'phaser';
import { buildRestaurant, floorPreview } from '../restaurantRoom';
import chairs from '../../../assets/restaurant/chairs.png';
import planters from '../../../assets/restaurant/planters.png';
import { openDecor } from '../../ui/decor';
import { layout, useLayout } from '../../config/restaurantLayout';
import { routes } from '../roomRoutes';
import interiorUrl from '../../../assets/restaurant/interior-v2.png';
import theme from '../../config/theme.json';
import { ENTRANCE_SPAWN, INTERIOR_FOREGROUND, INTERIOR_SIZE, SOLIDS, STATIONS, PASSES, type ArtBox } from '../../config/restaurantLayout';
import { distanceToRect } from '../nearby';
import { foregroundTexture } from '../interiorForeground';
import { createDiners } from '../diners';
import { createMeal, preloadMeal } from '../meal';
import { addPlantBreeze } from '../plantBreeze';
import { ForegroundOcclusion } from '../foregroundOcclusion';
import { PlayerMotion } from '../playerMotion';
import { preloadMotionArt } from '../actorMotion';
import { protagonistArt } from '../../config/protagonists';
import gameConfig from '../../config/game.json';
import { emit, on } from '../../bridge';
import { getState, persist } from '../../core/state';
import { advance, clockText, dayLabel } from '../../core/time';
import { closeShift, kitchenProgress, seatGuest, serve, isDining, usePass, orders, readyToPay } from '../../core/business';
import { isLocked } from '../../core/runtime';
import story from '../../data/story.json';

const SCALE = Math.min(theme.viewport.width / INTERIOR_SIZE.width, theme.viewport.height / INTERIOR_SIZE.height);
const ROOM = {
  x: theme.viewport.width / 2, y: theme.viewport.height / 2,
  width: INTERIOR_SIZE.width * SCALE, height: INTERIOR_SIZE.height * SCALE,
};
const sx = (x: number) => ROOM.x - ROOM.width / 2 + x * SCALE;
const sy = (y: number) => ROOM.y - ROOM.height / 2 + y * SCALE;
const toWorldRect = ([left, top, right, bottom]: ArtBox) => ({
  x: sx((left + right) / 2), y: sy((top + bottom) / 2),
  width: (right - left) * SCALE, height: (bottom - top) * SCALE,
});

type Station = {
  id: string;
  label: string;
  hint: string;
  x: number;
  y: number;
  rect: Phaser.GameObjects.Rectangle;
  reach: ReturnType<typeof toWorldRect>;
};

function color(hex: string): number {
  return Phaser.Display.Color.HexStringToColor(hex).color;
}

export class RestaurantScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Rectangle;
  private motion!: PlayerMotion;
  private prompt!: Phaser.GameObjects.Text;
  private stations: Station[] = [];
  private nearest: Station | null = null;
  private hudTimer = 0;
  private mapAt = 0;
  private foreground!: ForegroundOcclusion;
  private leaving = false;

  constructor() {
    super('Restaurant');
  }

  preload(): void {
    preloadLook(this);
    if (!this.textures.exists('restaurant-atlas')) this.load.image('restaurant-atlas', interiorUrl);
    if (!this.textures.exists('seat-styles')) this.load.image('seat-styles', chairs);
    if (!this.textures.exists('season-planters')) this.load.image('season-planters', planters);
    preloadMeal(this);
    preloadMotionArt(this, protagonistArt(getState().profile.gender));
  }

  create(): void {
    this.nearest = null;
    this.leaving = false;
    this.cameras.main.setBackgroundColor(color(theme.colors.ink));
    const current = layout(getState().decor);
    useLayout(current);
    const graph = routes(current);
    buildRestaurant(this, current);
    const room = this.add.image(ROOM.x, ROOM.y, 'restaurant-interior').setDisplaySize(ROOM.width, ROOM.height).setDepth(-1);
    addPlantBreeze(this, room);
    this.foreground = new ForegroundOcclusion();
    for (const [id, { footprint, outline }] of Object.entries(INTERIOR_FOREGROUND)) {
      const key = `${id}-foreground`;
      const { left, top, width, height } = foregroundTexture(this, 'restaurant-interior', key, INTERIOR_SIZE, outline);
      const art = this.add.image(sx(left), sy(top), key).setOrigin(0).setDisplaySize(width * SCALE, height * SCALE);
      this.foreground.add(art, sy(footprint[3]), {
        left: sx(left), top: sy(top), right: sx(left + width), bottom: sy(top + height),
      });
    }
    this.createStations();
    this.createPlayer();
    this.bindKeys();
    const refreshGuest = createDiners(this, sx, sy, this.player, graph);
    createMeal(this, this.motion, sx, sy, graph);
    const offHud = on('hud', ({ reason }) => {
      if (reason === 'business') refreshGuest();
    });
    const offGesture = on('business-reminder', ({ kind }) => {
      if (kind === 'cookingDone') this.motion.playGesture('cook');
    });
    this.events.once('destroy', offHud);
    this.events.once('shutdown', () => {
      offHud();
      offGesture();
      this.events.off('destroy', offHud);
    });
    seatGuest();
    refreshGuest();

    this.prompt = this.add
      .text(0, 0, '', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: `${theme.prompt.fontSize}px`,
        color: '#fff4e0',
        backgroundColor: '#3a2a1ee6',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 1)
      .setDepth(9999)
      .setVisible(false);

    emit('prompt', { text: null });
    emit('scene-map', { area: 'restaurant', landmarks: this.stations, bounds: ROOM, preview: floorPreview(this) });
    emit('hud', { reason: 'scene-ready' });

    // 序章第一幕：进门就有一封信（只播一次）
    const state = getState();
    if (!state.flags.prologue_shown) {
      state.flags.prologue_shown = true;
      persist();
      emit('dialogue', { lines: story.prologue, flag: 'prologue_shown' });
    }
  }

  private createStations(): void {
    this.stations = STATIONS.map(({ id, label, hint, box, reach }) => {
      const { x, y, width, height } = toWorldRect(box);
      return { id, label, hint, x, y, rect: this.add.rectangle(x, y, width, height).setVisible(false), reach: toWorldRect(reach ?? box) };
    });
  }

  private createPlayer(): void {
    const x = sx(ENTRANCE_SPAWN[0]);
    const y = sy(ENTRANCE_SPAWN[1]);
    this.motion = new PlayerMotion(this, x, y, 17, 14, 12, protagonistArt(getState().profile.gender));
    this.player = this.motion.target;
    const solids = this.physics.add.staticGroup();
    for (const box of SOLIDS) {
      const { x, y, width, height } = toWorldRect(box);
      solids.add(this.add.rectangle(x, y, width, height).setVisible(false));
    }
    for (const station of this.stations) {
      if (station.id !== 'door' && station.id !== 'counter') solids.add(station.rect);
    }
    this.physics.add.collider(this.player, solids);
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-R', (event: KeyboardEvent) => {
      if (isLocked() || this.leaving || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (getState().business.phase === 'open') {
        emit('toast', { text: '营业中，请打烊后再装修。', tone: 'warn' });
        return;
      }
      openDecor(this);
    });
    this.input.keyboard?.on('keydown-E', (event: KeyboardEvent) => { if (!event.repeat) this.interact(); });
  }

  private interact(): void {
    if (isLocked() || this.leaving) return;
    const station = this.nearest;
    if (!station) return;
    this.motion.interact(station.reach.x, station.reach.y);
    const state = getState();
    state.interactions += 1;

    const pass = PASSES.find(item => item.id === station.id);
    if (pass) {
      const ok = usePass(pass.id);
      const placed = orders().find(o => o.pass === pass.id);
      const text = ok ? kitchenProgress() : placed
        ? state.business.staff.includes('aman') ? '阿满正在送餐' : '手上还有菜，请先上菜'
        : '在灶台选择出餐台，做好后可来这里取菜。';
      emit('toast', { text, tone: 'info' });
      return;
    }
    if (serve(station.id)) {
      this.motion.playGesture('serve');
      return;
    }
    const target = orders().find(o=>o.table===station.id);
    if (target?.pass) {
      emit('toast', { text: kitchenProgress(target), tone: 'info' });
      return;
    }

    if (station.id === 'door') {
      this.leaving = true;
      this.cameras.main.fadeOut(180, 20, 14, 10);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Plaza'));
      return;
    }

    emit('interact', { station: station.id });

  }

  update(time: number, delta: number): void {
    if (time >= this.mapAt) {
      this.mapAt = time + 100;
      emit('position', { area: 'restaurant', x: this.player.x / theme.viewport.width, y: this.player.y / theme.viewport.height });
    }
    const locked = isLocked() || this.leaving;
    this.motion.move(delta, locked);
    this.foreground.update(this.motion, delta);
    if (locked) {
      this.prompt.setVisible(false);
      return;
    }
    this.updatePrompt();

    const state = getState();
    const eating = orders().filter(isDining);
    const closing = state.business.phase !== 'closed' && advance(state, delta);
    if (eating.some(readyToPay) && !closing) {
      emit('hud', { reason: 'business' });
      emit('toast', { text: '客人用餐完毕，去柜台收款。', tone: 'good' });
    }
    this.hudTimer += delta;
    if (this.hudTimer > 400) {
      this.hudTimer = 0;
      emit('hud', { reason: 'time' });
    }
    if (closing) {
      closeShift();
      emit('shift-ended', undefined);
    }
  }

  private updatePrompt(): void {
    if (isLocked()) {
      this.prompt.setVisible(false);
      return;
    }
    let best: Station | null = null;
    let bestDist = 29;
    const all = orders();
    const carried = all.find(o=>o.step==='cooked' && !o.pass);
    for (const station of this.stations) {
      const serving = carried?.table === station.id;
      const dist = distanceToRect(this.player.x, this.player.y, serving ? station.rect : station.reach);
      if (dist < bestDist) {
        bestDist = dist;
        best = station;
      }
    }

    if (best !== this.nearest) {
      this.nearest = best;
      if (best) {
        emit('prompt', { text: best.label });
      } else {
        this.prompt.setVisible(false);
        emit('prompt', { text: null });
      }
    }
    if (best) {
      const id = best.id;
      const order = all.find(o=>o.table===id);
      const placed = all.find(o=>o.pass===id);
      if (placed && Math.abs(this.motion.promptY - best.reach.y + best.reach.height / 2 - 50) < 24) {
        this.prompt.setVisible(false);
        return;
      }
      const server = getState().business.staff.includes('aman');
      let hint = best.hint;
      if (placed) hint = server ? '阿满正在送餐' : carried ? '手上还有菜，请先上菜' : '按 E 取菜';
      else if (PASSES.some(p=>p.id===id) && carried) hint = server ? '按 E 交给阿满' : '按 E 暂放料理';
      else if (id==='counter' && all.some(readyToPay)) hint = '按 E 收款清桌';
      else if (id==='stove') hint = all.some(o=>o.step==='ordered') ? '按 E 选择订单做菜' : kitchenProgress()+' · E 查看';
      else if (order?.step==='cooked') hint = order.pass ? kitchenProgress(order) : `按 E 给${best.label}上菜`;
      else if (order?.step==='served') hint = readyToPay(order) ? '去柜台收款' : '按 E 聊聊';
      this.prompt.setText(hint).setVisible(true).setPosition(this.player.x, Math.max(all.length ? 82 : 0,this.motion.promptY));
    }
  }
}

/** 供 HUD 显示：本场景里各站点的名字，避免 UI 层硬编码 */
export const STATION_LABELS = ['灶台', '备菜台', '菜单板', '柜台', '餐桌', '门口'];
export const DAY_SAMPLE = { clock: clockText(gameConfig.dayStartMinute), label: dayLabel(1) };
