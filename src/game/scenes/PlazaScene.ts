import Phaser from 'phaser';
import theme from '../../config/theme.json';
import miyaArt from '../../data/characters/miya.json';
import { distanceToRect } from '../nearby';
import { addCharacterArt, preloadCharacterArt } from '../characterSprite';
import { emit } from '../../bridge';
import { getState } from '../../core/state';
import { advance } from '../../core/time';
import { closeShift } from '../../core/business';
import { isLocked } from '../../core/runtime';
import { findIngredient } from '../../core/inventory';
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

function cx(col: number): number {
  return OX + col * T + T / 2;
}
function cy(row: number): number {
  return OY + row * T + T / 2;
}

/** 栖木镇广场：只有杂货铺和回店的门，先够用就行。 */
export class PlazaScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Rectangle;
  private playerBody!: Phaser.Physics.Arcade.Body;
  private hat!: Phaser.GameObjects.Rectangle;
  private velX = 0;
  private velY = 0;
  private prompt!: Phaser.GameObjects.Text;
  private stations: Station[] = [];
  private nearest: Station | null = null;
  private mapAt = 0;
  private hudTimer = 0;
  private keys!: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;

  constructor() {
    super('Plaza');
  }

  preload(): void {
    preloadCharacterArt(this, miyaArt);
  }

  create(): void {
    this.nearest = null;
    this.cameras.main.setBackgroundColor(color(theme.colors.ink));
    this.drawGround();
    this.createStations();
    this.createMiya();
    this.createPlayer();
    this.bindKeys();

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
    emit('scene-map', { area: 'plaza', landmarks: this.stations });
    emit('hud', { reason: 'scene-ready' });
  }

  private drawGround(): void {
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const isPathRow = row === 8 || row === 9;
        const isPathCol = col >= 16;
        const path = isPathRow || isPathCol;
        const base = path
          ? (row + col) % 2 === 0
            ? theme.colors.pathA
            : theme.colors.pathB
          : (row + col) % 2 === 0
            ? theme.colors.grassA
            : theme.colors.grassB;
        this.add
          .rectangle(OX + col * T, OY + row * T, T, T, color(base))
          .setOrigin(0, 0)
          .setStrokeStyle(1, 0x000000, 0.04);
      }
    }
    // 树：几棵占位圆，让广场不像一块空地毯
    const trees: Array<[number, number]> = [
      [1, 1],
      [2, 1],
      [19, 2],
      [20, 3],
      [1, 10],
      [3, 11],
      [20, 9],
    ];
    for (const [col, row] of trees) {
      this.add.circle(cx(col), cy(row), T * 0.42, color(theme.colors.leaf)).setDepth(cy(row));
      this.add.rectangle(cx(col), cy(row) + T * 0.34, 6, T * 0.28, color(theme.colors.wood)).setDepth(cy(row));
    }
    this.add
      .text(OX + 12, OY + 56, '栖木镇 · 广场', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '12px',
        color: '#4a3524',
      })
      .setDepth(3);
  }

  private createStations(): void {
    this.stations = [
      this.addStation('shop', '米娅的杂货铺', '按 E 打开货架', 5, 2, theme.colors.counter, 3, 1),
      this.addStation('door', '回小馆', '按 E 回店里', 18, 11, theme.colors.door, 2, 1),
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

  private createMiya(): void {
    const x = cx(3);
    const feetY = cy(3) + 22;
    addCharacterArt(this, miyaArt, x, feetY);
    const rect = this.add.rectangle(x, feetY - 13, 23, 26, 0, 0);
    this.physics.add.existing(rect, true);
    this.stations.push({ id: 'miya', label: '米娅', hint: '按 E 和米娅说话', x, y: feetY, rect });
    this.add
      .text(x, feetY + 8, '米娅', {
        fontFamily: 'system-ui, "Microsoft YaHei", sans-serif',
        fontSize: '11px',
        color: '#4a3524',
      })
      .setOrigin(0.5)
      .setDepth(3);
  }

  private createPlayer(): void {
    this.player = this.add.rectangle(cx(17), cy(9), theme.player.size, theme.player.size, color(theme.colors.player));
    this.player.setStrokeStyle(2, color('#22405a'));
    this.physics.add.existing(this.player);

    const body = this.player.body;
    if (body instanceof Phaser.Physics.Arcade.Body) {
      body.setCollideWorldBounds(true);
      body.setSize(theme.player.size, theme.player.size * 0.7);
      this.playerBody = body;
    }

    this.hat = this.add.rectangle(cx(17), cy(9) - 12, 12, 6, color(theme.colors.accent)).setDepth(1);

    for (const station of this.stations) {
      this.physics.add.collider(this.player, station.rect);
    }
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
    };

    kb.on('keydown-E', (event: KeyboardEvent) => { if (!event.repeat) this.interact(); });
  }

  private interact(): void {
    if (isLocked()) return;
    const station = this.nearest;
    if (!station) return;
    this.velX = this.velY = 0;
    this.playerBody.stop();

    const state = getState();

    if (station.id === 'door') {
      this.cameras.main.fadeOut(180, 20, 14, 10);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Restaurant'));
      return;
    }

    if (station.id === 'miya') {
      emit('dialogue', { lines: state.flags.met_miya ? story.miya_again : story.miya_first });
      state.flags.met_miya = true;
      return;
    }

    if (station.id === 'shop') {
      emit('shop', { id: 'miya' });
      this.tweens.add({ targets: station.rect, scaleX: 1.04, duration: 90, yoyo: true });
    }
  }

  update(time: number, delta: number): void {
    if (time >= this.mapAt) {
      this.mapAt = time + 100;
      emit('position', { area: 'plaza', x: this.player.x / theme.viewport.width, y: this.player.y / theme.viewport.height });
    }
    if (isLocked()) {
      this.velX = this.velY = 0;
      this.playerBody.setVelocity(0, 0);
      this.prompt.setVisible(false);
      return;
    }
    const speed = theme.player.speed;
    let vx = 0;
    let vy = 0;
    if (this.keys.left.isDown || this.keys.a.isDown) vx -= 1;
    if (this.keys.right.isDown || this.keys.d.isDown) vx += 1;
    if (this.keys.up.isDown || this.keys.w.isDown) vy -= 1;
    if (this.keys.down.isDown || this.keys.s.isDown) vy += 1;
    const len = Math.hypot(vx, vy) || 1;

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
    this.hudTimer += delta;
    if (this.hudTimer >= 400) {
      this.hudTimer = 0;
      emit('hud', { reason: 'time' });
    }
    if (state.business.phase !== 'closed' && advance(state, delta)) {
      closeShift();
      emit('toast', { text: '天黑了，回小馆结算。', tone: 'info' });
      this.scene.start('Restaurant');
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
    if (best) this.prompt.setVisible(true).setPosition(this.player.x, this.player.y + theme.prompt.offsetY);
  }
}

/** 给杂货铺面板用的展示字段，避免 UI 里再算一遍 */
export const SHOP_ITEMS = ['carrot', 'potato', 'apple', 'flour', 'egg', 'milk']
  .map((id) => findIngredient(id))
  .filter(Boolean);
