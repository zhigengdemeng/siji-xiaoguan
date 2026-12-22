import type {CollisionEntry} from '../town/preciseCatalogMask';
import Phaser from 'phaser';
import {emit} from '../bridge';
import {act,farm,ready,fieldPlan,care,careHint} from '../core/farm';
import {openFarmBench} from '../ui/farmBench';
import {getState} from '../core/state';
import {plots,tree,bush,bench,nearby,farmBases,STEP} from '../town/farmLayout';
import {drawPlot,drawTree,drawBush,drawBench} from './farmArt';

export function mountFarm(scene:Phaser.Scene,feet:()=>{x:number,y:number},enabled:()=>boolean,obstacles:readonly CollisionEntry[]){
  drawBench(scene.add.graphics().setDepth(bench.y),bench.x,bench.y);
  scene.add.text(bench.x,bench.y-60,'农具台',{fontFamily:'Microsoft YaHei, sans-serif',fontSize:'12px',backgroundColor:'#58331ddd',color:'#ffedbb',padding:{x:5,y:2}}).setOrigin(.5,1).setDepth(bench.y+1);
  // Reuse a small texture for each growth stage instead of drawing every furrow every frame.
  const brush=scene.make.graphics({x:0,y:0},false);
  const soil=plots.map(p=>scene.add.image(p.x,p.y+18,'__WHITE').setOrigin(.5,1).setDepth(-6+p.y/10000));
  const edges=scene.add.graphics().setDepth(-7);
  for(const bed of new Set(plots.map(p=>p.bed))){
    const group=plots.filter(p=>p.bed===bed),first=group[0],last=group[group.length-1];
    const w=last.x-first.x+STEP,h=last.y-first.y+STEP;
    const x=first.x-18,y=first.y-18;
    edges.fillStyle(0x543524,.4).fillRoundedRect(x-5,y-4,w+12,h+13,8);
    edges.fillStyle(0x684022).fillRoundedRect(x-3,y-3,w+6,h+7,5);
    edges.fillStyle(0xe6a750).fillRect(x,y-3,w,2);
    for(const u of [x-4,x+w-4])for(const v of [y-4,y+h-4]){
      edges.fillStyle(0x58341e).fillRect(u,v,8,9).fillStyle(0xd79952).fillRect(u+1,v,6,5);
      edges.fillStyle(0xffdc8a).fillRect(u+2,v,4,2);
    }
  }
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>brush.destroy());
  const canopy=scene.add.graphics().setDepth(tree.y);
  const leaves=scene.add.graphics().setDepth(bush.y);
  const mark=scene.add.graphics().setDepth(-2);
  const debug=scene.add.graphics().setDepth(99998);
  let day=-1,selected='',mode=0;
  function paint(){
    const f=farm();
    day=getState().day;
    selected='refresh';
    plots.forEach((p,i)=>{
      const plant=f.plots[p.id],flip=(p.row+p.col)%2?1:-1;
      const key=['plot',flip,plant?.crop,plant?.age,plant?.wet,plant?.tended,plant?.giant].join('/');
      if(soil[i].texture.key===key)return;
      if(!scene.textures.exists(key)){
        drawPlot(brush.clear(),22,26,plant,ready(p.id),flip);
        brush.generateTexture(key,44,44);
        scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
      soil[i].setTexture(key);
    });
    drawTree(canopy.clear(),tree.x,tree.y,f.hits);
    drawBush(leaves.clear(),bush.x,bush.y,f.picked);
  }
  paint();
  function target(){
    const {x,y}=feet();
    return enabled()?nearby(x,y):undefined;
  }
  function prompt(){
    if(day!==getState().day)paint();
    const p=target();
    if(selected!==(p?.id??'')){
      selected=p?.id??'';
      mark.clear();
      if(p)for(const cell of fieldPlan(p.id)?.cells??[])
        mark.lineStyle(2,0xffef89).strokeRect(cell.x-17,cell.y-17,34,34);
    }
    if(!p)return null;
    const f=farm();
    if(p.id==='bench')return 'E 制作农具 · 木材 '+f.wood;
    if(p.id==='tree')return f.hits>=3?'树桩 · 明日恢复':`E 砍树 ${f.hits}/3 · 木材 ${f.wood}`;
    if(p.id==='gather')return f.picked?'已采摘 · 明日再来':'E 采集当季野味';
    if(p.id==='well')return f.upgraded?'E 装水 · 已装副桶':'E 装水 · 左侧农具台可制作副桶';
    const label=fieldPlan(p.id)?.label,hint=careHint(p.id);
    return label?(hint?label+'  ·  '+hint:label):null;
  }
  function perform(id:string){
    if(id==='bench'){openFarmBench();return;}
    selected='refresh';
    emit('toast',{text:act(id),tone:'info'});
    paint();
    if(id==='tree')scene.tweens.add({targets:canopy,x:3,yoyo:true,duration:60});
  }
  function key(e:KeyboardEvent){
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
    const p=target();
    if(p?.id.includes(',')){
      if(e.code==='KeyQ')perform('seed');
      if(e.code==='KeyF'){
        emit('toast',{text:care(p.id),tone:'info'});
        paint();
      }
    }
    if((import.meta as ImportMeta & {env:{DEV:boolean}}).env.DEV&&enabled()&&/^F[2346]$/.test(e.code)){
      e.preventDefault();
      const next=Number(e.code[1]);
      mode=mode===next?0:next;
      debug.clear().lineStyle(2,0xff5757);
      if(mode===2){
        for(const entry of obstacles)if(!entry.entity.id.startsWith("feet-"))for(const r of entry.rects)debug.strokeRect(r.x,r.y,r.w,r.h);
      }
      for(const b of farmBases){
        if(mode===4)debug.lineBetween(b.x-32,b.y,b.x+32,b.y);
        if(mode===4)debug.strokeCircle(b.x,b.y-b.h/2,39);
      }
      for(const t of plots){
        if(mode===3)debug.strokeRect(t.x-STEP/2,t.y-STEP/2,STEP,STEP);
        if(mode===6)debug.fillStyle(0x72ff72,.35).fillRect(t.x-17,t.y-17,34,34);
      }
    }
  }
  const moving=obstacles.filter(e=>e.entity.id.startsWith('feet-'));
  const feetGraphics=scene.add.graphics().setDepth(99998);
  const showFeet=()=>{
    feetGraphics.clear();
    if(mode!==2)return;
    feetGraphics.lineStyle(2,0xff5757);
    for(const {bounds:r} of moving)feetGraphics.strokeRect(r.x,r.y,r.w,r.h);
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE,showFeet);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>scene.events.off(Phaser.Scenes.Events.POST_UPDATE,showFeet));
  scene.input.keyboard?.on('keydown',key);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>scene.input.keyboard?.off('keydown',key));
  return {prompt,interact(){
    const p=target();
    if(!p)return false;
    perform(p.id);
    return true;
  }};
}
