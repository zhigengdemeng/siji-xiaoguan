import Phaser from 'phaser';

export type MotionArt = { id: string; url: string; frameSize: number; scale: number };
export type Facing = 'down' | 'left' | 'right' | 'up';
export type Gait = 'idle' | 'walk' | 'run';

const rows: Record<Facing, number> = { down: 0, left: 1, right: 2, up: 3 };
const tracks: Record<Gait, { columns: number[]; frameMs: number }> = {
  idle: { columns: [0], frameMs: 1 },
  walk: { columns: [1, 0, 2, 0], frameMs: 145 },
  run: { columns: [3, 1, 4, 2], frameMs: 108 },
};

const textureKey = (art: MotionArt) => `motion:${art.id}`;

export function preloadMotionArt(scene: Phaser.Scene, art: MotionArt): void {
  const key = textureKey(art);
  if (scene.textures.exists(key)) return;
  scene.load.spritesheet(key, art.url, { frameWidth: art.frameSize, frameHeight: art.frameSize });
}

/** 角色仅依赖朝向、步态和脚底位置；玩家和 NPC 都能使用。 */
export class ActorMotion {
  private readonly image: Phaser.GameObjects.Image;
  private facing: Facing = 'down';
  private gait: Gait = 'idle';
  private elapsed = 0;
  private gestureMs = 0;
  private frame = 0;

  constructor(scene: Phaser.Scene, art: MotionArt, x: number, feetY: number, name: string) {
    const key = textureKey(art);
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.image = scene.add.image(x, feetY, key, 0).setOrigin(0.5, 63 / 64)
      .setScale(art.scale).setDepth(feetY).setName(name);
  }

  face(dx: number, dy: number): void {
    const horizontal = Math.abs(dx);
    const vertical = Math.abs(dy);
    if (horizontal === 0 && vertical === 0) return;
    const useHorizontal = horizontal > vertical ||
      (horizontal === vertical && (this.facing === 'left' || this.facing === 'right'));
    this.facing = useHorizontal ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  }

  interact(dx: number, dy: number): void {
    this.face(dx, dy);
    this.gestureMs = 250;
    this.show(5);
  }

  update(x: number, feetY: number, gait: Gait, delta: number): void {
    this.image.setPosition(x, feetY).setDepth(feetY);
    this.gestureMs = Math.max(0, this.gestureMs - delta);
    if (this.gestureMs > 0) return;

    const { columns, frameMs } = tracks[gait];
    if (this.gait === gait) {
      this.elapsed += delta;
    } else if (this.gait !== 'idle' && gait !== 'idle') {
      // 走跑切换时延续当前步子，再用新节奏迈下一步。
      this.elapsed *= frameMs / tracks[this.gait].frameMs;
    } else {
      this.elapsed = 0;
    }
    this.gait = gait;
    const cycleMs = columns.length * frameMs;
    this.elapsed %= cycleMs;
    this.show(columns[Math.floor(this.elapsed / frameMs)]);
  }

  private show(column: number): void {
    const frame = rows[this.facing] * 6 + column;
    if (this.frame === frame) return;
    this.frame = frame;
    this.image.setFrame(frame);
  }
}
