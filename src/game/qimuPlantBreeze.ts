import {displacement} from '../town/tiledWorld';
import Phaser from 'phaser';
import data from '../town/qimuPlantBreezeData.json';
import plantsUrl from '../../assets/native-breeze/plants.png';

const KEY='qimu:v5.1:local-plant-breeze';
const CAMERA_MARGIN_WORLD=96;
const UPDATE_STEP_MS=42;
interface WindActor {
  artId:string;sceneName:string;clipId:string;
  x:number;y:number;width:number;height:number;depth:number;
  originAddition:number[];frameBoundariesMs:number[];startDelayMs:number;gapMs:number;
}
interface FrameGeometry { x:number;y:number;w:number;h:number }
interface WindClip { frames:string[] }
export interface PlantBreezeOptions {
  /** Normally supplied by the game's ambient-motion option. The original map remains static when off. */
  enabled?: () => boolean;
}
export interface PlantBreezeHandle {
  update(deltaMs:number):void;
  setEnabled(enabled:boolean):void;
  destroy():void;
  getStatus(): { enabled:boolean;active:number;records:{artId:string;frame:number}[];unavailable:string[] };
}
const groups=data.clips as unknown as Record<string,WindClip>;
const blocks=data.atlas.blockFormat as unknown as Record<string,FrameGeometry>;
const actors=(data.actors as WindActor[]).map(a=>{
  const d=displacement(a.artId);
  return d?{...a,x:a.x+d.dx/2,y:a.y+d.dy/2,depth:a.depth+(a.depth>=0?d.dy/2:0)}:a;
});
const worldPerPixel=data.unitNative;

export function preloadQimuPlantBreeze(scene:Phaser.Scene):void {
  if(!scene.textures.exists(KEY))scene.load.image(KEY,plantsUrl);
}

/** Preserves the original Phaser scene object, visibility, depth, world position and scale. */
export function mountQimuPlantBreeze(scene:Phaser.Scene, options:PlantBreezeOptions={}):PlantBreezeHandle {
  const ready=scene.textures.exists(KEY);
  let atlas=ready?scene.textures.get(KEY):undefined;
  const unavailable:string[]=[];
  if(atlas) {
    const image=atlas.getSourceImage();
    if(image.width!==data.atlas.width||image.height!==data.atlas.height)atlas=undefined;
  }
  if(atlas) {
    atlas.setFilter(Phaser.Textures.FilterMode.NEAREST);
    for(const [name,{x,y,w,h}] of Object.entries(blocks))
      if(!atlas.has(name))atlas.add(name,0,x,y,w,h);
  }
  const tracks=actors.flatMap(a=>{
    const sprite=scene.children.getByName(a.sceneName);
    const clip=groups[a.clipId];
    if(!atlas||!(sprite instanceof Phaser.GameObjects.Image)||!clip
      ||!clip.frames.every(name=>atlas?.has(name))
      ||a.x*worldPerPixel!==sprite.x||a.y*worldPerPixel!==sprite.y
      ||sprite.depth!==a.depth*worldPerPixel
      ||sprite.width!==a.width||sprite.height!==a.height||sprite.scaleX!==worldPerPixel||sprite.scaleY!==worldPerPixel){
      unavailable.push(a.artId); return [];
    }
    return [{a,sprite,clip,oldTexture:sprite.texture.key,oldFrame:sprite.frame.name,
      originX:sprite.displayOriginX,originY:sprite.displayOriginY,
      frame:0,usingBreeze:false,atlasFrame:'',
    }];
  });
  let allowed=true,elapsed=0,pending=0,active=false,done=false;
  const reduction=typeof window!=='undefined'?window.matchMedia?.('(prefers-reduced-motion: reduce)'):undefined;
  const uri=typeof window!=='undefined'?new URLSearchParams(window.location.search):undefined;
  const queryOff=uri?.get('motion')==='off'||uri?.get('wind')==='off';
  const restore=(t:typeof tracks[number])=>{
    if(!t.usingBreeze)return;
    if(t.sprite.scene)t.sprite.setTexture(t.oldTexture,t.oldFrame).setDisplayOrigin(t.originX,t.originY);
    t.frame=0;t.usingBreeze=false;t.atlasFrame='';
  };
  const isEnabled=()=>Boolean(atlas&&allowed&&!queryOff&&!reduction?.matches&&(options.enabled?.()??true));
  const destroy=()=>{
    if(done)return;
    for(const t of tracks)restore(t);
    done=true;active=false;
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN,destroy);
  };
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN,destroy);
  return {
    update(deltaMs:number) {
      if(done)return;
      const on=isEnabled();
      if(!on){if(active){for(const t of tracks)restore(t);elapsed=0;pending=0;active=false;}return;}
      active=true;
      const delta=Number.isFinite(deltaMs)?Math.min(80,Math.max(0,deltaMs)):0;
      elapsed+=delta;pending+=delta;
      if(pending<UPDATE_STEP_MS)return;
      pending%=UPDATE_STEP_MS;
      const view=scene.cameras.main.worldView;
      if(view.width<=0||view.height<=0)return;
      for(const t of tracks) {
        if(!t.sprite.scene||!t.sprite.visible){restore(t);continue;}
        const x=t.a.x*worldPerPixel,y=t.a.y*worldPerPixel;
        if(x+t.a.width*worldPerPixel<view.left-CAMERA_MARGIN_WORLD||x>view.right+CAMERA_MARGIN_WORLD
           ||y+t.a.height*worldPerPixel<view.top-CAMERA_MARGIN_WORLD||y>view.bottom+CAMERA_MARGIN_WORLD) {
          restore(t);continue;
        }
        const target=elapsed-t.a.startDelayMs;
        const boundaries=t.a.frameBoundariesMs; const waveMs=boundaries.at(-1)!;
        const local=target<0?0:target%(waveMs+t.a.gapMs);
        const frame=local>=waveMs?0:boundaries.findIndex(ms=>local<ms);
        if(frame===0){restore(t);continue;}
        const name=t.clip.frames[frame];
        if(name===t.clip.frames[0]){restore(t);continue;}
        if(t.atlasFrame!==name) {
          t.sprite.setTexture(KEY,name)
            .setDisplayOrigin(t.originX+t.a.originAddition[0],t.originY+t.a.originAddition[1]);
          t.atlasFrame=name;t.usingBreeze=true;
        }
        t.frame=frame;
      }
    },
    setEnabled(enabled:boolean) {
      allowed=enabled;
      if(!enabled){for(const t of tracks)restore(t);elapsed=0;pending=0;active=false;}
    },
    getStatus() {
      return { enabled:!done&&isEnabled(),active:tracks.filter(t=>t.usingBreeze).length,
        records:tracks.map(t=>({artId:t.a.artId,frame:t.frame})),unavailable:[...unavailable] };
    },
    destroy,
  };
}
