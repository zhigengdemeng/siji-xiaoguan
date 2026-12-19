import Phaser from 'phaser';
import source from '../town/qimuV2WildlifeData.json';
import atlasUrl from '../../assets/native-town/wildlife/wildlife-atlas.png';
import type { Season } from '../core/seasons';

type Point=readonly [number,number];
type Species={
  id:string; name:string; frameStart:number; durations:number[]; displayScaleWorld:number; loop:boolean; anchor:Point;
};
type Placement={
  key:string; id:string; world:Point; depthWorld:number; season:Season; flipX:boolean; originX:number; originY:number;
  driftWorld:Point; driftPeriodMs:number|null; phaseMs:number; minMinute:number|null; startRadiusWorld?:number; collision:false;
};
const specs=source.specs as unknown as Record<string,Species>;
const originals=source.placements as unknown as Placement[];
const points=[...originals];
for(const [id,x,y] of [
  ['hare',2488,1702],['white',2882,1738],['white',2318,1984],
  ['hare',1568,2162],['white',1300,2360],['white',1828,2474],
  ['frog',2416,1968],['frog',1532,2150],['sparrow',2816,1754],
  ['tit',2376,1980],['tit',1324,2120],
] as const){
  const sample=originals.find(a=>a.id===id)!;
  points.push({...sample,key:'yard-'+id+x,world:[x,y],depthWorld:y,phaseMs:x%900,flipX:x%8===0});
}
const key='qimu:v5-1:native-wildlife';
if(source.frameCount!==64 || Object.keys(specs).length!==8||points.length<8)throw Error('原动物分镜资料不完整');
export function preloadQimuWildlife(scene:Phaser.Scene) {
  if(!scene.textures.exists(key))scene.load.spritesheet(key,atlasUrl,{frameWidth:source.width,
    frameHeight:source.height,startFrame:0,endFrame:source.frameCount-1});
}
export function mountQimuWildlife(scene:Phaser.Scene) {
  const exact=scene.textures.get(key);
  exact.setFilter(Phaser.Textures.FilterMode.NEAREST);
  const img=exact.getSourceImage();
  if(img.width!==source.width*source.cols||img.height!==source.height*source.rows)throw Error('原动物分镜图集未按原比例加载');
  const ids=new Set<string>();
  const animals=points.map(p=>{
    const s=specs[p.id], [x,y]=p.world;
    if(!s||ids.has(p.key)||!(p.originX>=0&&p.originX<=1&&p.originY>=0&&p.originY<=1)||x<0||y<0||x>=6340||y>=3968
       ||s.durations.length!==8||s.durations.some(a=>!Number.isFinite(a)||a<=0)||p.collision!==false)throw Error('原动物分镜或位置错误 '+p.key);
    ids.add(p.key);
    const date=s.durations.reduce((t,u)=>[...t,t.at(-1)!+u],[0]);
    const sprite=scene.add.sprite(x,y,key,s.frameStart)
      .setScale(s.displayScaleWorld).setOrigin(p.originX,p.originY).setDepth(p.depthWorld-.08)
      .setName('wildlife:'+p.key).setFlipX(p.flipX).setVisible(false);
    // No Arcade body. A rabbit, duck or bird never pushes a player or blocks a door.
    return {p,s,date,sprite,active:s.loop,start:s.loop?p.phaseMs:0};
  });
  return {
    update(delta:number,pX:number,pY:number,season:Season,minute:number) {
      const dt=Math.max(0,Math.min(delta,100));
      for(const a of animals) {
        const { sprite, p, s }=a, [x,y]=p.world;
        const show=p.season===season&&(p.minMinute===null||minute>=p.minMinute);
        if(sprite.visible!==show)sprite.setVisible(show);
        if(!show)continue;
        if(!a.active) {
          // Original one-shot squirrel / sparrow stories play once on approach; no loop or new inventory.
          a.active=Math.hypot(x-pX,y-pY)<Math.min(p.startRadiusWorld??128,160);
          if(!a.active)continue;
        }
        a.start+=dt;
        const total=a.date.at(-1)!;
        const progress=s.loop?a.start%total:Math.min(a.start,total-.001);
        let f=0;
        while(f<s.durations.length-1&&progress>=a.date[f+1])f++;
        const idx=s.frameStart+f;
        if(String(sprite.frame.name)!==String(idx))sprite.setFrame(idx);
        const u=p.driftPeriodMs===null?0:Math.sin(Math.PI*2*(a.start%p.driftPeriodMs)/p.driftPeriodMs);
        const dy=Math.round(p.driftWorld[1]*u);
        sprite.setPosition(x+Math.round(p.driftWorld[0]*u),y+dy);
        const d=p.depthWorld+dy-.08;
        if(sprite.depth!==d)sprite.setDepth(d);
      }
    },
    get species(){return Object.keys(specs).length},
    get count(){return animals.length}
  };
}
