import Phaser from 'phaser';
import {ActionClock} from './clock';
import type {MotionLibrary,MotionClip,MotionCharacter} from './catalog';
export * from './catalog';
export {ActionClock} from './clock';

/** Call once in the scene's preload(), after fetching the manifest. Reuses shared textures. */
export function preloadTownMotions(scene:Phaser.Scene,library:MotionLibrary){
 for(const character of library.characters)for(const clip of character.clips){
    if(scene.textures.exists(clip.textureKey))continue;
    scene.load.spritesheet(clip.textureKey,clip.src,{frameWidth:character.frameWidth,frameHeight:character.frameHeight,endFrame:clip.frames-1});
 }
}

/** Validates the horizontal strips and registers native Phaser animation keys for scene authors. */
export function registerTownMotions(scene:Phaser.Scene,library:MotionLibrary){
 for(const character of library.characters)for(const clip of character.clips){
    if(!scene.textures.exists(clip.textureKey))throw new Error('未载入画格：'+clip.file);
    const texture=scene.textures.get(clip.textureKey);
    const source=texture.getSourceImage();
    if(source.width!==character.frameWidth*clip.frames || source.height!==character.frameHeight ||
      !texture.has(String(clip.frames-1)))throw new Error('画格宽高与清单不符：'+clip.file);
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    if(scene.anims.exists(clip.animationKey))continue;
    // Phaser adds an optional frame duration on top of the nominal time per frame.
    const base=clip.durationsMs ? Math.min(...clip.durationsMs) : 1000/clip.fps;
    const frames=Array.from({length:clip.frames},(_,i)=>({
       key:clip.textureKey,frame:i,duration:clip.durationsMs?clip.durationsMs[i]-base:0
    }));
    scene.anims.create({key:clip.animationKey,frames,frameRate:1000/base,repeat:-1,skipMissedFrames:false});
 }
}

export interface ActorOptions {
  action?:string; scale?:number; speed?:number; loop?:boolean; autoplay?:boolean; autoUpdate?:boolean; 
  /** 默认为逐格保留，机器卡顿时延长实际播放时间，而不丢失手部关键帧。 */
  keepFrames?:boolean;
  onFinish?:(clip:MotionClip)=>void;
}

/** Visual-only: no movement, story triggers, collision or save writes.
 *  With autoUpdate=false, feed scene.update() delta manually. Do not drive both clocks.
 */
export class TownActor {
 readonly image:Phaser.GameObjects.Image;
 readonly character:MotionCharacter;
 private scene:Phaser.Scene;
 private current:MotionClip;
 private clock:ActionClock;
 private stopped=false;
 private options:ActorOptions;
 private lastFrame=-1;
 constructor(scene:Phaser.Scene,character:MotionCharacter,x:number,footY:number,options:ActorOptions={}){
   this.scene=scene;this.character=character;this.options=options;
   this.current=this.clipById(options.action??character.clips[0].id);
   this.clock=new ActionClock(this.current,options.loop??true);
   this.clock.speed=options.speed??1;
   if(options.autoplay===false)this.clock.pause();
   if(!Number.isFinite(options.scale??1)||(options.scale??1)<=0)throw new RangeError("缩放必须为正数");
   this.image=scene.add.image(x,footY,this.current.textureKey,0)
    .setOrigin(character.footX/character.frameWidth,character.footY/character.frameHeight)
    .setScale(options.scale??1).setDepth(footY).setName('qimu-motion:'+character.id);
   if(options.autoUpdate!==false)scene.events.on(Phaser.Scenes.Events.UPDATE,this.tick,this);
   scene.events.once(Phaser.Scenes.Events.SHUTDOWN,this.destroy,this);
   this.image.once(Phaser.GameObjects.Events.DESTROY,this.detach,this);
   this.display();
 }
 private clipById(id:string){
    const clip=this.character.clips.find(item=>item.id===id);
    if(!clip)throw new Error(this.character.name+'没有动作 '+id);
    return clip;
 }
 private tick(_time:number,delta:number){this.update(delta)}
 private display(){
   const next=this.clock.frame;
   if(!this.stopped&&next!==this.lastFrame){this.image.setFrame(next);this.lastFrame=next}
 }
 private detach(){
   if(this.stopped)return;
   this.stopped=true;this.clock.pause();
   this.scene.events.off(Phaser.Scenes.Events.UPDATE,this.tick,this);
   this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN,this.destroy,this);
 }
 get clip(){return this.current}
 get frame(){return this.clock.frame}
 get playing(){return this.clock.playing}
 get speed(){return this.clock.speed}
 set speed(value:number){this.clock.speed=value}
 get loop(){return this.clock.loop}
 set loop(value:boolean){this.clock.loop=value}
 play(action?:string,loop=this.loop){
    if(this.stopped)return;
    if(action!==undefined){
      const next=this.clipById(action);
      const speed=this.speed;
      this.current=next;
      this.clock=new ActionClock(next,loop);this.speed=speed;
      this.image.setTexture(next.textureKey,0).setOrigin(this.character.footX/this.character.frameWidth,this.character.footY/this.character.frameHeight);
      this.lastFrame=-1;
    }
    this.clock.loop=loop;this.clock.play();this.display();
 }
 pause(){this.clock.pause()}
 resume(){this.play()}
 /** 停在当前动作首格，不销毁对象；resume() 从首格开始。 */
 stop(){this.pause();this.seek(0)}
 seek(frame:number){this.clock.seek(frame);this.display()}
 step(by=1){this.clock.step(by);this.display()}
 position(x:number,feet:number){this.image.setPosition(x,feet).setDepth(feet)}
 update(delta:number){
   if(this.stopped)return;
   const ended=this.clock.advance(delta,this.options.keepFrames!==false)>0&&!this.clock.loop;
   this.display();
   if(ended)this.options.onFinish?.(this.current);
 }
 destroy(){
   if(this.stopped)return;
   this.detach();
   this.image.destroy();
 }
}

export function createTownActor(scene:Phaser.Scene,library:MotionLibrary,id:string,x:number,feet:number,options?:ActorOptions){
 const actor=library.characters.find(c=>c.id===id);
 if(!actor)throw new Error('找不到人物 '+id);
 return new TownActor(scene,actor,x,feet,options);
}