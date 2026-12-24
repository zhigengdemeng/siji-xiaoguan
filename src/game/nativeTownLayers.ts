import {addEastHarbor} from './eastHarbor';
import {addSouthHarbor} from './southHarbor';
import { addStreetGardens } from './streetGardens';
import { addBeachVerge } from './beachVerge';
import { addFarmWater } from './farmWater';
import { addMarketVerge } from './marketVerge';
import { addHouseShadows } from './houseShadows';
import { addWestCourtyards } from './westCourtyards';
import Phaser from 'phaser';
import { displayBox,NATIVE_TILES,NATIVE_LAYERS, PIXEL_WORLD,type NativeTownImage } from '../town/nativeTownArt';
import { ForegroundOcclusion } from './foregroundOcclusion';
import type { PlayerMotion } from './playerMotion';
import {treads} from '../town/tiledGround';
import {addWestSlopeFence} from './westSlopeFence';
const KEY_PREFIX='native-town:v6:';
const sources=[...NATIVE_TILES,...NATIVE_LAYERS];
const textureKey=(x:NativeTownImage)=>KEY_PREFIX+x.id;
export function preloadNativeTown(scene:Phaser.Scene) {
  for(const part of sources) {
    const k=textureKey(part);
    if(!scene.textures.exists(k))scene.load.image(k,part.url);
  }
}
export function mountNativeTown(scene:Phaser.Scene) {
  addMarketVerge(scene);
  addBeachVerge(scene);
  addEastHarbor(scene);
  addSouthHarbor(scene);
  addFarmWater(scene);
  addWestCourtyards(scene);
  addStreetGardens(scene);
  addHouseShadows(scene);
  const rails=new ForegroundOcclusion();
  const covers:Phaser.GameObjects.Image[]=[];
  let harborSteps: { sprite: Phaser.GameObjects.Image; depth: number } | undefined;
  const teaDoorFront: { sprite: Phaser.GameObjects.Image; depth: number }[]=[];
  for(const art of sources) {
    const k=textureKey(art);
    if(!scene.textures.exists(k))throw Error('原生贴图未加载：'+art.id);
    const texture=scene.textures.get(k);
    const img=texture.getSourceImage();
    if(img.width!==art.w||img.height!==art.h)throw Error('原生贴图尺寸与清单不符：'+art.id);
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    if(addWestSlopeFence(scene,art,k,PIXEL_WORLD))continue;
    const box=displayBox(art);
    const x=box.x*PIXEL_WORLD,y=box.y*PIXEL_WORLD,depth=art.depth*PIXEL_WORLD;
    const sprite=scene.add.image(x,y,k).setOrigin(0).setScale(PIXEL_WORLD*box.scale).setDepth(depth).setName(art.kind+':'+art.id);
    // 门阶深度包含台阶和装饰。脚底已在墙外时，让人物先从立面前经过。
    if(art.kind==='tree')covers.push(sprite);
    else if(art.id==='foreground:shop')covers.push(sprite.setDepth(depth-16));
    else if(art.kind==='house'||art.id.startsWith('foreground:')){
      const front=depth-16;
      rails.add(sprite,front,{left:x+16,right:x+art.w*PIXEL_WORLD-16,top:y+14,bottom:depth},.36,(px,py)=>{
        // Test actual roof pixels, not the transparent corners of the sprite.
        for(const h of [38,18,5]){
          const u=Math.floor((px-x)/PIXEL_WORLD),v=Math.floor((py-h-y)/PIXEL_WORLD);
          if(v>=0&&v<art.h&&scene.textures.getPixelAlpha(u,v,k)>95)return true;
        }
        return false;
      });
    }
    if(art.id==='port_03')harborSteps={sprite,depth:sprite.depth};
    if(art.id==='foreground:square_02'||art.id==='catalog-centralBush')teaDoorFront.push({sprite,depth:sprite.depth});
    if(art.kind==='bridge-foreground'||art.kind==='cave-foreground'||art.id.startsWith('qimu-ring-')){
      const pillar=art.id.startsWith('qimu-ring-');
      const inset=pillar?Math.min(18,art.w*PIXEL_WORLD*.16):0;
      rails.add(sprite,depth,{left:x+inset,right:x+art.w*PIXEL_WORLD-inset,top:y,bottom:y+art.h*PIXEL_WORLD},
        art.kind==='cave-foreground'?.40:pillar?.42:.19);

    }
  }
  return {
    // 底图保留了部分树像素，淡化整树会露出切边。只把人物自身的像素透到树前。
    bindTreeCover(idle?:Phaser.GameObjects.Image) {
      const hero=scene.children.getByName('player-motion') as Phaser.GameObjects.Image;
      const echo=scene.add.image(0,0,hero.texture.key).setName('tree-cover').setVisible(false);
      const sync=()=>{
        const actor=idle?.visible?idle:hero;
        let front=-Infinity;
        for(const tree of covers){
          if(tree.depth<=actor.depth||tree.depth<=front||actor.x+18<tree.x||
            actor.x-18>tree.x+tree.displayWidth||actor.y<tree.y-12||
            actor.y-62>tree.y+tree.displayHeight)continue;
          front=tree.depth;
        }
        echo.setVisible(actor.visible&&Number.isFinite(front));
        if(!echo.visible)return;
        if(echo.texture!==actor.texture||echo.frame!==actor.frame)echo.setTexture(actor.texture.key,actor.frame.name);
        echo.setPosition(actor.x,actor.y).setOrigin(actor.originX,actor.originY)
          .setScale(actor.scaleX,actor.scaleY).setFlip(actor.flipX,actor.flipY)
          .setRotation(actor.rotation).setAlpha(.68*actor.alpha).setDepth(front+.2);
      };
      scene.events.on(Phaser.Scenes.Events.POST_UPDATE,sync);
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>scene.events.off(Phaser.Scenes.Events.POST_UPDATE,sync));
    },
    update(player:PlayerMotion,delta:number) {
      rails.update(player,delta);
      const x=player.target.x/4,y=player.feetY/4;
      // Leave the character visible on the tea-shop pavement in front of the actual entry;
      // keep the normal depth everywhere else, for its wall and vine to remain foreground.
      const inTeaDoor=x>=824&&x<=831&&y>=540&&y<=545.25;
      for(const part of teaDoorFront) {
        const depth=inTeaDoor?Math.min(part.depth,player.feetY-1):part.depth;
        if(part.sprite.depth!==depth)part.sprite.setDepth(depth);
      }
      if(harborSteps) {
        // We step in front of the wall on the actual carved threshold, not behind the opaque house.
        // This changes only z-order while the same verified alpha and foot slices block the posts.
        const walksOntoPorch=treads.some(p=>p.contains(x,y));
        const depth=walksOntoPorch?Math.min(harborSteps.depth,player.feetY-1):harborSteps.depth;
        if(harborSteps.sprite.depth!==depth)harborSteps.sprite.setDepth(depth);
      }
    }
  };
}

