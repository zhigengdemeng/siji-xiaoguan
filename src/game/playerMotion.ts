import Phaser from 'phaser';
import theme from '../config/theme.json';
import { getPreferences } from '../core/preferences';
import { ActorMotion, type Gait, type Gesture, type MotionArt } from './actorMotion';

const RUN_MULTIPLIER = 1.55;
const FEET_OFFSET = 5;

/** 两张地图共用键盘和移动手感，碰撞仍由各地图定义。 */
export class PlayerMotion {
  readonly target: Phaser.GameObjects.Rectangle;
  private readonly body: Phaser.Physics.Arcade.Body;
  private readonly actor: ActorMotion;
  private readonly promptOffsetY: number;
  readonly visualHalfWidth: number;
  groundLift?: (x:number,feetY:number)=>number;
  get drawnFeetY():number {
    return this.feetY-(this.groundLift?.(this.target.x,this.feetY)??0);
  }
  private readonly keys;
  private vx = 0;
  private vy = 0;
  private dx = 0;
  private dy = 0;
  private running = false;
  private locked = false;
  private lastX: number;
  private lastY: number;
  private steppedSeconds = 0;
  private speed = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, size: number, hitWidth: number, hitHeight: number, art: MotionArt) {
    this.target = scene.add.rectangle(x, y, size, size).setVisible(false);
    scene.physics.add.existing(this.target);
    this.body = this.target.body as Phaser.Physics.Arcade.Body;
    this.body.setSize(hitWidth, hitHeight).setCollideWorldBounds(true);
    this.actor = new ActorMotion(scene, art, x, y + FEET_OFFSET, 'player-motion');
    this.visualHalfWidth = art.frameSize * art.scale / 2;
    this.promptOffsetY = FEET_OFFSET - art.frameSize * art.scale - theme.prompt.headGap;
    this.lastX = x;
    this.lastY = y;

    this.keys = scene.input.keyboard?.addKeys({
      up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT',
      w: 'W', a: 'A', s: 'S', d: 'D', shift: 'SHIFT',
    }) as Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd' | 'shift', Phaser.Input.Keyboard.Key> | undefined;
    // 等 Arcade 把碰撞后的坐标同步回对象，再更新画面。
    const world = scene.physics.world;
    const countStep = (seconds: number) => { this.steppedSeconds += seconds; };
    world.on(Phaser.Physics.Arcade.Events.WORLD_STEP, countStep);
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.updateVisual, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      world.off(Phaser.Physics.Arcade.Events.WORLD_STEP, countStep);
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.updateVisual, this);
    });
  }

  set holdingRod(value:boolean){this.actor.holdingRod=value;}

  get hasMoveIntent(): boolean { return this.dx !== 0 || this.dy !== 0; }

  get promptY(): number {
    return this.target.y + this.promptOffsetY;
  }

  get feetY(): number {
    return this.target.y + FEET_OFFSET;
  }

  get facing() {
    return this.actor.facing;
  }

  get headY(): number {
    return this.promptY + theme.prompt.headGap;
  }

  move(delta: number, locked: boolean): void {
    this.locked = locked;
    const k = this.keys;
    if (locked || !k) {
      this.vx = this.vy = this.dx = this.dy = 0;
      this.running = false;
      this.body.stop();
      return;
    }

    this.dx = Number(k.right.isDown || k.d.isDown) - Number(k.left.isDown || k.a.isDown);
    this.dy = Number(k.down.isDown || k.s.isDown) - Number(k.up.isDown || k.w.isDown);
    this.running = getPreferences().sprint && k.shift.isDown && (this.dx !== 0 || this.dy !== 0);
    const speed = theme.player.speed * (this.running ? RUN_MULTIPLIER : 1);
    const length = Math.hypot(this.dx, this.dy) || 1;
    const ease = 1 - Math.exp(-theme.player.accel * Math.min(delta, 64) / 1000);
    // 松键立即停住该轴，反向时不继承上一方向的惯性。
    const approach=(v:number,dir:number)=>{
      if(!dir)return 0;
      const from=v*dir>0?v:0;
      return from+(dir/length*speed-from)*ease;
    };
    this.vx=approach(this.vx,this.dx);
    this.vy=approach(this.vy,this.dy);
    this.body.setVelocity(this.vx, this.vy);
  }

  interact(x: number, y: number): void {
    this.move(0, true);
    this.actor.interact(x - this.target.x, y - this.target.y - FEET_OFFSET);
  }

  playGesture(kind: Gesture): void {
    this.actor.playGesture(kind);
  }

  private updateVisual(_time: number, delta: number): void {
    const { x, y } = this.target;
    const dx = x - this.lastX;
    const dy = y - this.lastY;
    this.lastX = x;
    this.lastY = y;
    if (this.steppedSeconds > 0) this.speed = Math.hypot(dx, dy) / this.steppedSeconds;
    this.steppedSeconds = 0;
    let gait: Gait = 'idle';
    if (!this.locked) {
      // 沿墙滑动时朝实际前进方向，斜向输入保持原来的主朝向。
      if (this.hasMoveIntent && this.speed > 12 && (Math.abs(dx) < .1 || Math.abs(dy) < .1)) {
        this.actor.face(dx,dy);
      } else this.actor.face(this.dx, this.dy);
      if (this.speed > 12) gait = this.running && this.speed > theme.player.speed * 1.08 ? 'run' : 'walk';
    }
    this.actor.update(x, this.drawnFeetY, gait, delta, !this.locked && this.dx === 0 && this.dy === 0);
  }
}
