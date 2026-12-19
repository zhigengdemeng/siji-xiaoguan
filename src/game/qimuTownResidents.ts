import Phaser from 'phaser';
import roster from '../town/qimuResidentRoster.json';
import { createTownActor, preloadTownMotions, type MotionLibrary } from '../qimu-motion';

const assets = import.meta.glob<string>('../../assets/town-roster/*.png', { eager:true, import:'default', query:'?url' });
const library:MotionLibrary = {characters:roster.characters.map(c=>({...c,clips:c.clips.map(clip=>{
  const src=assets['../../assets/town-roster/'+clip.file];
  if(!src)throw Error('缺少栖木镇原角色画格：'+clip.id);
  return {...clip,src,textureKey:'qimu-resident-sheet:'+c.id+':'+clip.id,animationKey:'qimu-resident:'+clip.id};
})}))};

export function preloadQimuTownResidents(scene:Phaser.Scene) {
  preloadTownMotions(scene,library);
}

// 身高用站姿的有效像素计算，手持物和动作帧的透明留白不参与缩放。
const height: Record<string,number> = { leah:60, erin:60, mayor:59, thomas:64, ed:64 };

export function mountQimuTownResidents(scene:Phaser.Scene) {
  const townsfolk=roster.characters.map((p,i)=>{
    const character=library.characters[i];
    for(const clip of character.clips){
      const sheet=scene.textures.get(clip.textureKey);
      const source=sheet.getSourceImage();
      if(source.width!==p.frameWidth*clip.frames||source.height!==p.frameHeight||!sheet.has(String(clip.frames-1)))
        throw Error('栖木镇人物帧大小与原册不一致：'+clip.id);
      sheet.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    const actor=createTownActor(scene,library,p.id,p.x,p.y,{autoplay:false,autoUpdate:false,loop:false,scale:1});
    const [,top,,bottom]=p.clips[0].standingBox;
    const scale=(height[p.id]??62)/(bottom-top);
    // 两套画册的头身比不同，窄版角色单独补足肩宽。
    const width=p.frameWidth<80 ? 1.22 : 1;
    actor.image.setScale(scale*width,scale);
    actor.image.setName('town-resident:'+p.id).setData({resident:p.name,location:p.spot,cameo:p.cameo});
    scene.add.ellipse(p.x,p.y-1,20,5,0x243223,.19).setDepth(p.y-.5).setName('town-resident-shadow:'+p.id);
    return {actor,clip:0,gap:950+(i%4)*430,active:false};
  });
  let enabled=true;
  return {
    setEnabled(on:boolean){
      if(enabled===on)return;
      enabled=on;
      if(!on)for(const r of townsfolk){r.actor.stop();r.active=false;r.gap=950;}
    },
    update(delta:number){
      if(!enabled)return;
      const view=scene.cameras.main.worldView;
      for(const r of townsfolk){
        const a=r.actor,p=a.image;
        if(p.x<view.left-60||p.x>view.right+60||p.y<view.top-60||p.y>view.bottom+85)continue;
        if(r.active){
          a.update(delta);
          if(!a.playing){a.stop();r.active=false;r.clip=(r.clip+1)%a.character.clips.length;r.gap=3700;}
        }else if((r.gap-=Math.min(delta,100))<=0){
          a.play(a.character.clips[r.clip].id,false);
          r.active=true;
        }
      }
    },
  };
}
