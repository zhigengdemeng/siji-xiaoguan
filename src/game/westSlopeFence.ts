import {prefab} from '../town/tiledWorld';
import {anchors,footAt} from '../town/fenceLines';
import type Phaser from "phaser";
type WestFence = {id: string; x: number; y: number; w: number; h: number; kind: string};
/** 西坡两道折线栏的脚线不是单个深度。只拆 Phaser 子帧，不改底图和 M 画面。 */
export function addWestSlopeFence(scene:Phaser.Scene,art:WestFence,key:string,scale:number):boolean {
  const foot=anchors[prefab(art.id)];
  if(!foot || art.w!==foot[foot.length-1][0]+1)return false;
  const texture=scene.textures.get(key);
  let a=0;
  while(a<art.w) {
    // Align split with the one vertical post, then share one frame on each flat length.
    let w=Math.min(4,art.w-a);
    const y=footAt(foot,a+(w-1)*.5);
    while(a+w<art.w&&footAt(foot,a+w)===y)w++;
    const name='west-run:'+a+'-'+w;
    if(!texture.has(name)) texture.add(name,0,a,0,w,art.h);
    scene.add.image((art.x+a)*scale,art.y*scale,key,name)
      .setOrigin(0).setScale(scale).setDepth((art.y+y)*scale)
      .setName(art.kind+':'+art.id+(a===0?'':':'+a));
    a+=w;
  }
  return true;
}

