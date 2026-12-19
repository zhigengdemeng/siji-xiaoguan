import type {Timing} from './catalog';

/** Delta is in milliseconds. The timeline preserves fractional deltas and per-pose holds. */
export class ActionClock {
  readonly starts:number[]=[];
  readonly totalMs:number;
  readonly frames:number;
  playing=true;
  loop:boolean;
  private elapsed=0;
  private rate=1;
  private ended=false;
  constructor(timing:Timing,loop=true){
    if(!Number.isInteger(timing.frames)||timing.frames<1||!Number.isFinite(timing.fps)||timing.fps<=0) throw new Error('无法播放空动作');
    this.frames=timing.frames;this.loop=loop;
    let ms=0;
    for(let n=0;n<timing.frames;n++){
       this.starts.push(ms);
       const span=timing.durationsMs?.[n]??1000/timing.fps;
       if(!Number.isFinite(span)||span<=0)throw new Error('无效的停留时间');
       ms+=span;
    }
    this.totalMs=ms;
  }
  get speed(){return this.rate}
  set speed(v:number){if(!Number.isFinite(v)||v<=0||v>16)throw new Error('播放速度必须在 0 到 16 倍之间');this.rate=v}
  get frame(){
    let low=0,high=this.frames;
    while(low+1<high){
      const mid=(low+high)>>>1;
      if(this.starts[mid]<=this.elapsed+1e-7)low=mid;else high=mid;
    }
    return low;
  }
  play(){if(this.ended)this.seek(0);this.playing=true}
  pause(){this.playing=false}
  seek(frame:number){
    if(!Number.isFinite(frame))return;
    this.ended=false;
    this.elapsed=this.starts[Math.min(this.frames-1,Math.max(0,Math.floor(frame)))];
  }
  step(by=1){
    if(!Number.isFinite(by))return;
    this.pause();
    const frame=this.frame+Math.trunc(by);
    this.seek(((frame%this.frames)+this.frames)%this.frames);
  }
  /** Number of cycles completed. For non-looping clips, 1 is emitted exactly once. */
  advance(delta:number,keepFrames=false){
    if(!this.playing||!Number.isFinite(delta)||delta<=0)return 0;
    // 严格模式限定一次只进入相邻帧。即使 delta 跨过整段，最后一格也先显示再回调。
    const n=this.frame;
    const next=this.starts[n+1]??this.totalMs;
    const following=this.starts[n+2]??(n===this.frames-1?this.totalMs+(this.starts[1]??this.totalMs):this.totalMs);
    const due=this.elapsed+delta*this.rate;
    this.elapsed=keepFrames&&due+1e-7>=following?next:due;
    if(this.elapsed+1e-7<this.totalMs)return 0;
    if(!this.loop){
      this.elapsed=this.starts[this.frames-1];this.ended=true;this.pause();return 1;
    }
    const cycles=Math.floor((this.elapsed+1e-7)/this.totalMs);
    this.elapsed=Math.max(0,this.elapsed-cycles*this.totalMs);
    return cycles;
  }
}