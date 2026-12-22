import type Phaser from 'phaser';
import type { PlayerMotion } from './playerMotion';

type Foreground = Phaser.GameObjects.Image | Phaser.GameObjects.Container;
type Bounds = { left: number; right: number; top: number; bottom: number };

/** 各场景注册前景图像，角色和前景使用同一套脚底深度。 */
export class ForegroundOcclusion {
  private readonly layers: { art: Foreground; bounds: Bounds; fadedAlpha: number; overlaps?:(x:number,y:number)=>boolean }[] = [];

  add(art: Foreground, depthY: number, bounds: Bounds, fadedAlpha = 0.76,overlaps?:(x:number,y:number)=>boolean): void {
    art.setDepth(depthY);
    this.layers.push({ art, bounds, fadedAlpha, overlaps });
  }

  update(player: PlayerMotion, delta: number): void {
    const { x } = player.target;
    const feet = player.feetY;
    const top = player.headY;

    for (const { art, bounds, fadedAlpha, overlaps } of this.layers) {
      const covered = feet <= art.depth && feet > bounds.top && top < bounds.bottom
        && x + player.visualHalfWidth > bounds.left && x - player.visualHalfWidth < bounds.right
        && (!overlaps||overlaps(x,feet));
      const target = covered ? fadedAlpha : 1;
      const blend = 1 - Math.exp(-delta / (covered ? 35 : 90));
      const alpha = art.alpha + (target - art.alpha) * blend;
      art.setAlpha(Math.abs(target - alpha) < 0.002 ? target : alpha);
    }
  }
}
