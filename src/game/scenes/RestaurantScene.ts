import Phaser from 'phaser';
import interiorUrl from '../../../assets/restaurant/interior-v2.png';
import theme from '../../config/theme.json';
import { ENTRANCE_SPAWN, INTERIOR_FOREGROUND, INTERIOR_SIZE, SOLIDS, STATIONS, TABLES, type ArtBox } from '../../config/restaurantLayout';
import { distanceToRect } from '../nearby';
import { foregroundTexture } from '../interiorForeground';
import { addPlantBreeze } from '../plantBreeze';
import { ForegroundOcclusion } from '../foregroundOcclusion';
import { PlayerMotion } from '../playerMotion';
import { preloadMotionArt } from '../actorMotion';
import { protagonistArt } from '../../config/protagonists';
import gameConfig from '../../config/game.json';
import { emit, on } from '../../bridge';
import { getState, persist } from '../../core/state';
import { advance, clockText, dayLabel } from '../../core/time';
import { closeShift, dish, kitchenProgress, seatGuest } from '../../core/business';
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
  private guest!: Phaser.GameObjects.Rectangle;
  private guestLabel!: Phaser.GameObjects.Text;
  private foreground!: ForegroundOcclusion;
  private leaving = false;

  constructor() {
    super('Restaurant');
  }

  preload(): void {
    this.load.image('restaurant-interior', interiorUrl);
    preloadMotionArt(this, protagonistArt(getState().profile.gender));
  }

  create(): void {
    this.nearest = null;
    this.leaving = false;
    this.cameras.main.setBackgroundColor(color(theme.colors.ink));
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
    this.guest = this.add.rectangle(0, 0, 16, 18, 0x6a8351).setStrokeStyle(2, 0x354e32);
    this.guestLabel = this.add.text(0, 0, '', {
      fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
      fontSize: '12px',
      color: '#fff3d6',
      backgroundColor: '#473124',
      padding: { x: 4, y: 2 },
    }).setOrigin(0.5, 1).setDepth(100);
    const offHud = on('hud', ({ reason }) => {
      if (reason === 'business') this.refreshGuest();
    });
    const offGesture = on('business-reminder', ({ kind }) => {
      if (kind === 'cookingDone') this.motion.playGesture('cook');
      if (kind === 'served') this.motion.playGesture('serve');
    });
    this.events.once('destroy', offHud);
    this.events.once('shutdown', () => {
      offHud();
      offGesture();
      this.events.off('destroy', offHud);
    });
    seatGuest();
    this.refreshGuest();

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
    emit('scene-map', { area: 'restaurant', landmarks: this.stations, bounds: ROOM });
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
    this.input.keyboard?.on('keydown-E', (event: KeyboardEvent) => { if (!event.repeat) this.interact(); });
  }

  private interact(): void {
    if (isLocked() || this.leaving) return;
    const station = this.nearest;
    if (!station) return;
    this.motion.interact(station.reach.x, station.reach.y);
    const state = getState();
    state.interactions += 1;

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
    const closing = state.business.phase !== 'closed' && advance(state, delta);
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

  private refreshGuest(): void {
    const { order } = getState().business;
    const table = TABLES.find((station) => station.id === order?.table);
    this.guest.setVisible(!!table);
    this.guestLabel.setVisible(!!table);
    if (!table || !order) return;
    const [seatX, seatY] = table.seat;
    const x = sx(seatX);
    const y = sy(seatY);
    const status = order.step === 'ordered' ? dish()?.name : order.step === 'cooked' ? '等上菜' : '等结账';
    this.guest.setPosition(x, y).setDepth(y + 1);
    this.guestLabel.setPosition(x, y - 10).setText(`客人 · ${status ?? ''}`);
  }

  private updatePrompt(): void {
    if (isLocked()) {
      this.prompt.setVisible(false);
      return;
    }
    let best: Station | null = null;
    let bestDist = 29;
    for (const station of this.stations) {
      const dist = distanceToRect(this.player.x, this.player.y, station.reach);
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
      const { order } = getState().business;
      const hint = best.id === 'stove' ? `${kitchenProgress()} · E 查看`
        : order?.table === best.id && order.step === 'cooked' ? `按 E 给${best.label}上菜` : best.hint;
      this.prompt.setText(hint).setVisible(true).setPosition(this.player.x, this.motion.promptY);
    }
  }
}

/** 供 HUD 显示：本场景里各站点的名字，避免 UI 层硬编码 */
export const STATION_LABELS = ['灶台', '备菜台', '菜单板', '柜台', '餐桌', '门口'];
export const DAY_SAMPLE = { clock: clockText(gameConfig.dayStartMinute), label: dayLabel(1) };
