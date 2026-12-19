import { sideStride } from './sideStride';
import Phaser from 'phaser';

export type MotionArt = { id: string; url: string; frameSize: number; scale: number };
export type Facing = 'down' | 'left' | 'right' | 'up';
export type Gait = 'idle' | 'walk' | 'run';

const rows: Record<Facing, number> = { down: 0, left: 1, right: 2, up: 3 };
const tracks: Record<Exclude<Gait, 'idle'>, { columns: number[]; stride: number }> = {
  walk: { columns: [1, 0, 2, 0], stride: 84 },
  run: { columns: [3, 0, 4, 0], stride: 98 },
};

export type Gesture = 'reach' | 'cook' | 'serve';
const gestures: Record<Gesture, { column: number; ms: number }[]> = {
  reach: [{ column: 5, ms: 250 }],
  cook: [{ column: 5, ms: 135 }, { column: 0, ms: 115 }, { column: 5, ms: 180 }],
  serve: [{ column: 5, ms: 400 }, { column: 0, ms: 110 }],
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
  holdingRod = false;
  facing: Facing = 'down';
  private gait: Gait = 'idle';
  private phase = 0;
  private lastFeetY: number;
  private idleElapsed = 0;
  private gesture: { kind: Gesture; elapsed: number } | null = null;
  private frame = 0;
  private readonly sideKey: string;

  constructor(scene: Phaser.Scene, private readonly art: MotionArt, x: number, feetY: number, name: string) {
    this.lastFeetY = feetY;
    const key = textureKey(art);
    this.sideKey = sideStride(scene,key,art.id==='female');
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
    this.playGesture('reach');
  }

  playGesture(kind: Gesture): void {
    this.idleElapsed = 0;
    this.gesture = { kind, elapsed: 0 };
    this.image.setScale(this.art.scale);
    this.show(5);
  }

  update(x: number, feetY: number, gait: Gait, delta: number, breathe = true): void {
    const distance = Math.hypot(x-this.image.x, feetY-this.lastFeetY);
    this.lastFeetY = feetY;
    this.image.setPosition(x, feetY).setDepth(feetY);
    if(this.holdingRod && gait==='idle'){
      this.gesture=null;
      this.gait='idle';
      this.show(5);
      return;
    }
    if (this.gesture && gait === 'idle') {
      let remaining = this.gesture.elapsed += delta;
      for (const pose of gestures[this.gesture.kind]) {
        if (remaining < pose.ms) {
          this.show(pose.column);
          return;
        }
        remaining -= pose.ms;
      }
    }
    this.gesture = null;

    if (gait === 'idle') {
      if (this.gait !== 'idle' || !breathe) this.idleElapsed = 0;
      this.gait = 'idle';
      if (breathe) this.idleElapsed = (this.idleElapsed + delta) % 3400;
      const breath = (1 - Math.cos(this.idleElapsed / 3400 * Math.PI * 2)) / 2;
      this.image.setScale(this.art.scale, this.art.scale * (1 - breath * 0.008));
      this.show(0);
      return;
    }

    this.image.setScale(this.art.scale);
    const { columns, stride } = tracks[gait];
    // 按碰撞修正后的路程推进，走跑切换保留左右脚的相位。
    this.phase = this.gait === 'idle' ? 0 : (this.phase + distance / stride) % 1;
    this.gait = gait;
    if (this.facing === 'left' || this.facing === 'right') {
      const frame = (gait === 'run' ? 8 : 0) + Math.floor(this.phase * 8);
      this.image.setFlipX(this.facing === 'left');
      if(this.frame >= 0)this.image.setTexture(this.sideKey, String(frame));
      else this.image.setFrame(String(frame));
      this.frame = -1;
      return;
    }
    const halfStep = (this.phase * 2) % 1;
    // 冲刺时跨步占主要时间，收脚只作短暂过渡，落脚时回到原高度。
    const passing = halfStep >= (gait === 'run' ? .68 : .5);
    const index = (this.phase < .5 ? 0 : 2) + Number(passing);
    if (gait === 'run') this.image.y -= Math.round(2 * Math.sin(Math.PI * halfStep));
    this.show(columns[index]);
  }

  private show(column: number): void {
    const frame = rows[this.facing] * 6 + column;
    if (this.frame === frame) return;
    if(this.frame < 0)this.image.setFlipX(false).setTexture(textureKey(this.art),frame);
    else this.image.setFrame(frame);
    this.frame = frame;
  }
}
