import Phaser from 'phaser';
import stretch from '../../assets/protagonists/qimu-idle/hero-stretch.png';
import ponder from '../../assets/protagonists/qimu-idle/hero-ponder.png';
import apple from '../../assets/protagonists/qimu-idle/hero-apple.png';

// 只复用已归档的原阿柚像素动作。室外展示，原 ActorMotion / 玩家脚碰撞 / UI / 保存不动。
const SIZE=64, footY=63, firstDelay=1600, restGap=2300;
const clips = [
  { id:'stretch', url:stretch, frames:16, ms:125 },
  { id:'ponder', url:ponder, frames:16, ms:125 },
  { id:'apple', url:apple, frames:20, ms:100 },
] as const;
const texKey=(clip:(typeof clips)[number])=>'original-idle:ayou:'+clip.id;
const binds=new WeakMap<Phaser.GameObjects.Image,IdleBinding>();
interface IdleBinding { readonly image:Phaser.GameObjects.Image; setEnabled(enabled:boolean):void; cancel():void; destroy():void }

export function preloadQimuHeroIdle(scene:Phaser.Scene):void {
  for(const clip of clips){
    const k=texKey(clip);
    if(!scene.textures.exists(k))scene.load.spritesheet(k,clip.url,{
      frameWidth:SIZE,frameHeight:SIZE,startFrame:0,endFrame:clip.frames-1,
    });
  }
}
export function bindQimuHeroIdle(scene:Phaser.Scene,isBusy:()=>boolean):IdleBinding|null {
  const found=scene.children.getByName('player-motion');
  if(!(found instanceof Phaser.GameObjects.Image)||found.texture.key!=='motion:female')return null;
  const original:Phaser.GameObjects.Image=found;
  const existing=binds.get(original);
  if(existing)return existing;
  for(const clip of clips){
    const key=texKey(clip);
    if(!scene.textures.exists(key))return null;
    const tex=scene.textures.get(key);
    let valid=true;
    for(let f=0;f<clip.frames;f++)if(!tex.has(String(f)))valid=false;
    if(!valid)return null;
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }

  const child=scene.add.image(original.x,original.y,texKey(clips[0]),0)
    .setOrigin(.5,footY/SIZE).setName('qimu-idle:hero').setVisible(false);
  const keys=scene.input.keyboard;
  const post=Phaser.Scenes.Events.POST_UPDATE,shutdown=Phaser.Scenes.Events.SHUTDOWN;
  const disposed=Phaser.GameObjects.Events.DESTROY;
  let previousX=original.x,previousY=original.y,changed=false,done=false,enabled=true;
  let until=firstDelay,clipIndex=0,time=0,frame=0;

  function sync(){
    child.setPosition(original.x,original.y).setDepth(original.depth)
      .setScale(original.scaleX,original.scaleY).setAlpha(original.alpha);
  }
  function reset(){
    if(changed&&original.scene)original.setVisible(true);
    changed=false;
    if(child.scene)child.setVisible(false);
    time=0;frame=0;
  }
  function cancel(){
    if(done)return;
    reset();
    until=firstDelay;
  }
  function eDown(event:KeyboardEvent){
    if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.isComposing)return;
    cancel();
  }
  function tick(_now:number,delta:number){
    if(done||!enabled)return;
    const moved=original.x!==previousX||original.y!==previousY;
    previousX=original.x;previousY=original.y;
    const waiting=!original.active||
      (!changed&&!original.visible)||original.texture.key!=='motion:female'||
      String(original.frame.name)!=='0'||moved||isBusy();
    if(waiting){cancel();return}
    const dt=Number.isFinite(delta)?Math.max(0,Math.min(delta,100)):0;
    const c=clips[clipIndex];
    if(!changed){
      until-=dt;
      if(until>0)return;
      child.setTexture(texKey(c),0);
      sync();
      original.setVisible(false);child.setVisible(true);changed=true;
      return; // 确保第一格先渲染；不会将过场的长间隔带进人物动作。
    }
    time+=dt;
    if(time>=c.frames*c.ms){
      reset();
      clipIndex=(clipIndex+1)%clips.length;
      until=restGap;
      return;
    }
    sync();
    const n=Math.floor(time/c.ms);
    if(n!==frame){child.setFrame(n);frame=n;}
  }
  function dispose(destroyChild:boolean){
    if(done)return;
    reset();done=true;
    scene.events.off(post,tick);
    scene.events.off(shutdown,onShutdown);
    keys?.off('keydown-E',eDown);
    original.off(disposed,onOriginalDestroyed);
    child.off(disposed,onChildDestroyed);
    binds.delete(original);
    if(destroyChild&&child.scene)child.destroy();
  }
  const onOriginalDestroyed=()=>dispose(true);
  const onChildDestroyed=()=>dispose(false);
  const onShutdown=()=>dispose(true);
  scene.events.on(post,tick);
  scene.events.once(shutdown,onShutdown);
  original.once(disposed,onOriginalDestroyed);
  child.once(disposed,onChildDestroyed);
  keys?.on('keydown-E',eDown);
  const binding:IdleBinding={image:child,cancel,setEnabled(next){enabled=next;if(!next)cancel();},destroy:()=>dispose(true)};
  binds.set(original,binding);
  return binding;
}

