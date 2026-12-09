import Phaser from 'phaser';
import theme from '../../config/theme.json';
import { distanceToRect } from '../nearby';
import gameConfig from '../../config/game.json';
import { emit } from '../../bridge';
import { getState } from '../../core/state';
import { advance, clockText, dayLabel, nextDay } from '../../core/time';
import { findSkill, skillLine } from '../../core/skills';
import { isLocked } from '../../core/runtime';
import story from '../../data/story.json';

const T = theme.world.tile;
const COLS = theme.world.cols;
const ROWS = theme.world.rows;
const OX = (theme.viewport.width - COLS * T) / 2;
const OY = (theme.viewport.height - ROWS * T) / 2;

type Station = {
  id: string;
  label: string;
  hint: string;
  x: number;
  y: number;
  rect: Phaser.GameObjects.Rectangle;
};

function color(hex: string): number {
  return Phaser.Display.Color.HexStringToColor(hex).color;
}

/** 一格的世界坐标中心 */
function cx(col: number): number {
  return OX + col * T + T / 2;
}
function cy(row: number): number {
  return OY + row * T + T / 2;
}

export class RestaurantScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Rectangle;
  private playerBody!: Phaser.Physics.Arcade.Body;
  private hat!: Phaser.GameObjects.Rectangle;
  private velX = 0;
  private velY = 0;
  private prompt!: Phaser.GameObjects.Text;
  private stations: Station[] = [];
  private nearest: Station | null = null;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd' | 'e' | 'esc', Phaser.Input.Keyboard.Key>;
  private hudTimer = 0;
  private closingAnnounced = false;

  constructor() {
    super('Restaurant');
  }

  create(): void {
    this.cameras.main.setBackgroundColor(color(theme.colors.ink));
    this.drawRoom();
    this.createWalls();
    this.createStations();
    this.createPlayer();
    this.bindKeys();
    this.drawDecorations();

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
    emit('hud', { reason: 'scene-ready' });

    // 序章第一幕：进门就有一封信（只播一次）
    const state = getState();
    if (!state.flags.prologue_shown) {
      state.flags.prologue_shown = true;
      this.time.delayedCall(420, () => {
        emit('dialogue', { lines: story.prologue, flag: 'prologue_shown' });
      });
    }
  }

  private drawRoom(): void {
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const isEdge = row === 0 || col === 0 || row === ROWS - 1 || col === COLS - 1;
        const isDoor = row === ROWS - 1 && col === 16;
        const base = (row + col) % 2 === 0 ? theme.colors.floorA : theme.colors.floorB;
        const fill = isDoor ? theme.colors.door : isEdge ? theme.colors.wall : base;
        this.add
          .rectangle(OX + col * T, OY + row * T, T, T, color(fill))
          .setOrigin(0, 0)
          .setStrokeStyle(1, 0x000000, isEdge ? 0.12 : 0.05);
      }
    }
    // 墙面顶部的亮边，制造厚度感
    this.add.rectangle(OX, OY, COLS * T, 6, color(theme.colors.wallTop)).setOrigin(0, 0).setDepth(2);
    this.add
      .rectangle(OX, OY + (ROWS - 1) * T, COLS * T, 6, color(theme.colors.wallTop))
      .setOrigin(0, 0)
      .setDepth(-1);
  }

  private createWalls(): void {
    const walls = this.physics.add.staticGroup();
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const isEdge = row === 0 || col === 0 || row === ROWS - 1 || col === COLS - 1;
        const isDoor = row === ROWS - 1 && col === 16;
        if (!isEdge || isDoor) continue;
        const rect = this.add.rectangle(OX + col * T, OY + row * T, T, T, color(theme.colors.wall), 0);
        walls.add(rect);
      }
    }
    walls.refresh();
    this.wallGroup = walls;
  }

  private wallGroup!: Phaser.Physics.Arcade.StaticGroup;

  private createStations(): void {
    this.stations = [
      this.addStation('stove', '灶台', '按 E 查看灶台', 4, 2, theme.colors.stove, 2, 1),
      this.addStation('prep', '备菜台', '按 E 查看备菜台', 7, 2, theme.colors.wood, 2, 1),
      this.addStation('board', '菜单板', '按 E 查看菜单', 11, 2, theme.colors.woodDark, 1, 1),
      this.addStation('counter', '柜台', '按 E 查看柜台', 17, 5, theme.colors.counter, 2, 1),
      this.addStation('table_a', '餐桌', '按 E 查看餐桌', 5, 7, theme.colors.table, 2, 2),
      this.addStation('table_b', '餐桌', '按 E 查看餐桌', 9, 7, theme.colors.table, 2, 2),
      this.addStation('door', '门口', '按 E 出门去小镇', 16, 11, theme.colors.door, 2, 1),
    ];
  }

  private addStation(
    id: string,
    label: string,
    hint: string,
    col: number,
    row: number,
    fill: string,
    wCells: number,
    hCells: number,
  ): Station {
    const width = wCells * T - 6;
    const height = hCells * T - 6;
    const x = cx(col + (wCells - 1) / 2);
    const y = cy(row + (hCells - 1) / 2);
    const rect = this.add
      .rectangle(x, y, width, height, color(fill))
      .setStrokeStyle(2, 0x000000, 0.25)
      .setDepth(y);
    this.physics.add.existing(rect, true);
    this.add
      .text(x, y - height / 2 - 10, label, {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '12px',
        color: '#4a3524',
      })
      .setOrigin(0.5)
      .setDepth(3);
    return { id, label, hint, x, y, rect };
  }

  private createPlayer(): void {
    const state = getState();
    this.player = this.add.rectangle(cx(8), cy(9), theme.player.size, theme.player.size, color(theme.colors.player));
    this.player.setStrokeStyle(2, color('#22405a'));
    this.physics.add.existing(this.player);

    const body = this.player.body;
    if (body instanceof Phaser.Physics.Arcade.Body) {
      body.setCollideWorldBounds(true);
      body.setSize(theme.player.size, theme.player.size * 0.7);
      this.playerBody = body;
    }

    this.hat = this.add.rectangle(cx(8), cy(9) - 12, 12, 6, color(theme.colors.accent)).setDepth(1);

    this.physics.add.collider(this.player, this.wallGroup);
    for (const station of this.stations) {
      this.physics.add.collider(this.player, station.rect);
    }

    this.add
      .text(OX + 12, OY + 8, `${state.profile.name || '小老板'} · ${skillLine(findSkill(state.profile.skillId))}`, {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '11px',
        color: '#6b5340',
      })
      .setDepth(3);
  }

  private bindKeys(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      up: kb.addKey(K.UP),
      down: kb.addKey(K.DOWN),
      left: kb.addKey(K.LEFT),
      right: kb.addKey(K.RIGHT),
      w: kb.addKey(K.W),
      a: kb.addKey(K.A),
      s: kb.addKey(K.S),
      d: kb.addKey(K.D),
      e: kb.addKey(K.E),
      esc: kb.addKey(K.ESC),
    };

    kb.on('keydown-E', () => this.interact());
    kb.on('keydown-ESC', () => emit('exit-to-title', { reason: 'esc' }));
  }

  private drawDecorations(): void {
    // 窗外的光、门口的地垫 —— 占位美术，后续换图不影响逻辑
    this.add.rectangle(OX + 2 * T + 20, OY + 2 * T + 18, 46, 34, color('#f7e6c4')).setDepth(1);
    this.add.rectangle(OX + 19 * T, OY + 2 * T + 18, 46, 34, color('#f7e6c4')).setDepth(1);
    this.add.rectangle(cx(16), cy(10) + 18, 56, 10, color('#c9a06a')).setDepth(1);
  }

  private interact(): void {
    if (isLocked()) return;
    const station = this.nearest;
    if (!station) return;
    const state = getState();
    state.interactions += 1;

    if (station.id === 'door') {
      this.cameras.main.fadeOut(180, 20, 14, 10);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Plaza'));
      return;
    }

    const messages: Record<string, string> = {
      stove: '灶台：V0.3 接做菜（切菜/火候/调味）',
      prep: '备菜台：V0.3 接食材处理',
      board: '菜单板：先攒够材料，再定今天卖什么',
      counter: `柜台：金币 ${state.gold}，库存 ${state.inventory.length} 种`,
      table_a: '餐桌：V0.3 接客人入座',
      table_b: '餐桌：V0.3 接客人入座',
    };
    emit('toast', { text: messages[station.id] ?? station.label, tone: 'info' });
    emit('interact', { station: station.id });

    this.tweens.add({
      targets: station.rect,
      scaleX: 1.06,
      scaleY: 1.06,
      duration: 90,
      yoyo: true,
    });
  }

  update(_time: number, delta: number): void {
    const locked = isLocked();
    const speed = theme.player.speed;
    let vx = 0;
    let vy = 0;
    if (!locked) {
      if (this.keys.left.isDown || this.keys.a.isDown) vx -= 1;
      if (this.keys.right.isDown || this.keys.d.isDown) vx += 1;
      if (this.keys.up.isDown || this.keys.w.isDown) vy -= 1;
      if (this.keys.down.isDown || this.keys.s.isDown) vy += 1;
    }
    const len = Math.hypot(vx, vy) || 1;

    // 手感：起步和停步各留 ~0.1 秒缓冲，避免"按键即满速/松键即刹死"的粘滞感
    const dt = Math.min(delta, 64) / 1000;
    const ease = 1 - Math.exp(-(theme.player.accel ?? 18) * dt);
    this.velX += ((vx / len) * speed - this.velX) * ease;
    this.velY += ((vy / len) * speed - this.velY) * ease;
    if (vx === 0 && vy === 0 && Math.hypot(this.velX, this.velY) < 4) {
      this.velX = 0;
      this.velY = 0;
    }
    this.playerBody.setVelocity(this.velX, this.velY);

    this.player.setDepth(this.player.y);
    this.hat.setPosition(this.player.x, this.player.y - 12).setDepth(this.player.y + 1);

    this.updatePrompt();

    const state = getState();
    if (locked) {
      this.hudTimer += delta;
      return;
    }
    const closing = advance(state, delta);
    this.hudTimer += delta;
    if (this.hudTimer > 400) {
      this.hudTimer = 0;
      emit('hud', { reason: 'time' });
    }
    if (closing && !this.closingAnnounced) {
      this.closingAnnounced = true;
      emit('toast', { text: '打烊时间到了（V0.2 接当日结算）', tone: 'warn' });
      nextDay(state);
      this.closingAnnounced = false;
      emit('hud', { reason: 'new-day' });
    }
  }

  private updatePrompt(): void {
    if (isLocked()) {
      this.prompt.setVisible(false);
      return;
    }
    let best: Station | null = null;
    let bestDist = theme.prompt.radius;
    for (const station of this.stations) {
      const dist = distanceToRect(this.player.x, this.player.y, station.rect);
      if (dist < bestDist) {
        bestDist = dist;
        best = station;
      }
    }

    if (best !== this.nearest) {
      this.nearest = best;
      if (best) {
        this.prompt.setText(best.hint).setVisible(true);
        emit('prompt', { text: best.label });
      } else {
        this.prompt.setVisible(false);
        emit('prompt', { text: null });
      }
    }
    if (best) this.prompt.setPosition(this.player.x, this.player.y + theme.prompt.offsetY);
  }
}

/** 供 HUD 显示：本场景里各站点的名字，避免 UI 层硬编码 */
export const STATION_LABELS = ['灶台', '备菜台', '菜单板', '柜台', '餐桌', '门口'];
export const DAY_SAMPLE = { clock: clockText(gameConfig.dayStartMinute), label: dayLabel(1) };
