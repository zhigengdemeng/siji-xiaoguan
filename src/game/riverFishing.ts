import type Phaser from 'phaser';
import { emit } from '../bridge';
import { getState, persist } from '../core/state';
import { isLocked } from '../core/runtime';
import { BANKS, RODS, BAITS, FLOATS, zoneWidth, chooseFish, landFish, newFight, reel, totalCaught, type Fish, type Angling } from '../core/fishing';
import { handPoint } from './handTools';
import { castFrom,castMask,type Cast } from './castWater';
import type { PlayerMotion } from './playerMotion';

import { FISHING_SPOTS as spots } from '../town/tiledPlaces';

export function mountRiverFishing(scene:Phaser.Scene, player:PlayerMotion) {
  const gear=scene.add.graphics().setDepth(9000).setName('fishing-gear');
  const style={fontFamily:'system-ui',fontSize:'14px',color:'#fff4cb',
    backgroundColor:'#4c3825',padding:{x:6,y:3}};
  const signs=spots.map(s=>scene.add.text(s.x,s.y-10,'钓点',style).setOrigin(.5,1).setDepth(8800));
  const label=scene.add.text(0,0,'',style).setOrigin(.5,1).setResolution(2).setDepth(9001).setVisible(false);
  const state=getState();
  const steady=state.profile.skillId==='angler';
  const log:Angling=state.angling??={rod:0,records:{}};
  let kit={rod:0,bait:0,float:0};
  const hero=scene.children.getByName('player-motion') as Phaser.GameObjects.Image;
  const wet=castMask(scene);
  let active:Cast|undefined,preview:Cast|undefined;
  scene.events.once('shutdown',()=>{if(active)emit('casting',{active:false});});
  let lastX=NaN,lastY=NaN,lastFacing='';
  let timer=0,bite=0,fish:Fish|undefined,run=newFight();
  function nearby(){
    if(active)return active;
    const x=Math.round(player.target.x),y=Math.round(player.feetY);
    if(x!==lastX||y!==lastY||lastFacing!==player.facing){
      lastX=x;lastY=y;lastFacing=player.facing;
      preview=castFrom(x,y,player.facing,wet);
    }
    return preview;
  }
  const keyboard=scene.input.keyboard;
  const button=keyboard?.addKey('E',false);
  function changeRod(event:KeyboardEvent){
    if(active||isLocked()||!nearby()||event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.isComposing)return;
    const available=RODS.filter(r=>r.need<=totalCaught(log));
    state.heldTool='rod';
    log.rod=(log.rod+1)%available.length;
    const rod=RODS[log.rod];
    emit('toast',{text:rod.name+' · '+rod.description+(persist()?'':'（存档失败）'),tone:'info'});
  }
  keyboard?.on('keydown-R',changeRod);
  scene.events.once('shutdown',()=>keyboard?.off('keydown-R',changeRod));
  function finish(text:string,success=false){
    player.holdingRod=false;
    active=undefined;
    emit('casting',{active:false});
    fish=undefined;
    gear.clear();
    label.setVisible(false);
    emit('toast',{text,tone:success?'good':'info'});
  }
  function interact(){
    const spot=nearby();
    if(!spot)return false;
    if(!active){
      player.interact(spot.water,spot.waterY);
      player.holdingRod=true;
      active=spot;
      emit('casting',{active:true});
      timer=0;
      kit={rod:log.rod,bait:log.bait??0,float:log.float??0};
      bite=(1500+Math.random()*1400)*(kit.float===0?.75:1);
    }else if(!fish){
      if(timer<bite)finish('提早了，等浮漂下沉再试。');
      else {
        fish=chooseFish(spot.bank,state.season,kit.rod,Math.random(),kit.bait);
        run=newFight();
        label.setText(RODS[kit.rod].name+'   ·   '+['轻轻试探','稀有鱼在冲刺','传说鱼在挣扎'][fish.rarity]);
      }
    }
    return true;
  }
  function fight(target:Fish,dt:number){
    const aligned=reel(run,target,kit.rod,!!button?.isDown,dt,kit.float,steady);
    if(run.progress<=0||run.time>24)return finish('鱼挣脱了！让绿色区域跟着鱼走。');
    if(run.progress>=1){
      const {size,price,record,unlocked}=landFish(state,target);
      const saved=persist();
      emit('hud',{reason:'fishing'});
      return finish([record,target.name+' '+size+' 厘米',price?'+'+price+' 金币':'已放流',
        unlocked?'解锁'+unlocked.name:'',saved?'':'存档失败'].filter(Boolean).join(' · '),true);
    }
    const view=scene.cameras.main.worldView;
    const x=Math.round(Math.max(view.left+10,Math.min(view.right-266,player.target.x-128)));
    const y=Math.round(player.feetY)-155;
    label.setVisible(true).setPosition(x+128,y-4);
    const zone=256*zoneWidth(kit.rod,kit.float,steady),fx=x+Math.round(run.fish*256);
    gear.fillStyle(0x41271c).fillRoundedRect(x-9,y-9,274,57,7);
    gear.lineStyle(2,0xf6c989).strokeRoundedRect(x-7,y-7,270,53,6);
    gear.fillStyle(0x214458).fillRect(x,y,256,26);
    gear.fillStyle(aligned?0x91c754:0x568861).fillRect(x+run.zone*256-zone/2,y,zone,26);
    gear.fillStyle(0xffefbc).fillRect(fx-7,y+8,14,10).fillRect(fx-12,y+9,5,8);
    gear.fillStyle(aligned?0xffbf47:0xee8151).fillRect(fx-6,y+9,12,8);
    gear.fillStyle(0x41271c).fillRect(fx+2,y+10,3,3);
    gear.fillStyle(0x785034).fillRect(x,y+31,256,7);
    gear.fillStyle(0xffce54).fillRect(x,y+31,256*run.progress,7);
    gear.fillStyle(0xffebac).fillRect(x,y+31,256*run.progress,2);
  }
  function update(delta:number){
    signs.forEach((label,i)=>label.setVisible(Math.hypot(player.target.x-spots[i].x,player.feetY-spots[i].y)>38));
    if(!active)return;
    const spot=active;
    if(player.hasMoveIntent||Math.hypot(player.target.x-spot.x,player.feetY-spot.y)>8)return finish('离开钓点，已收起鱼竿。');
    timer+=delta;
    if(!fish&&timer>bite+(kit.float===1?2800:1800))return finish('鱼脱钩了，再试一次吧。');
    const hit=timer>=bite;
    const rod=RODS[kit.rod];
    const {x,y,dir}=handPoint(hero);
    const dx=spot.water-spot.x,dy=spot.waterY-spot.y;
    const distance=Math.hypot(dx,dy);
    const side=dx/distance;
    // 正背面竿尖偏向持竿手，让鱼线从人物身侧经过。
    const tx=x+Math.round(rod.length*(Math.abs(dx)<=Math.abs(dy)?dir*.72:side));
    const ty=y+Math.round(rod.length*(dy/distance*.72-.55)+(fish?run.fish*9:0));
    const drift=fish?Math.round((run.fish-.5)*22):0;
    const wx=spot.water-Math.round(dy/distance*drift);
    const wy=spot.waterY+(fish?Math.round(dx/distance*drift):hit?6:Math.round(Math.sin(timer/180)*2));
    gear.clear().lineStyle(5,0x432520).lineBetween(x,y,tx,ty);
    gear.lineStyle(3,rod.tint).lineBetween(x,y,tx,ty);
    gear.fillStyle(0xffcc74).fillCircle(x+(tx-x)*.2,y+(ty-y)*.2,3);
    gear.fillStyle(0x402421).fillCircle(tx,ty,2);
    gear.lineStyle(1,0xfff9d8,.9).lineBetween(tx,ty,wx,wy);
    gear.lineStyle(2,0xffffff,.7).strokeEllipse(wx,wy+2,hit?30:18,hit?10:6);
    gear.fillStyle(0xfef8ce).fillRect(wx-3,wy-5,6,6);
    gear.fillStyle(FLOATS[kit.float].tint);
    if(kit.float===2)gear.fillCircle(wx,wy-6,5);
    else gear.fillRect(wx-3,wy-8,6,5);
    if(kit.float===1)gear.fillRect(wx-1,wy-14,2,7);
    if(fish)fight(fish,Math.min(delta,80)/1000);
    else if(hit)gear.fillStyle(0xffdd57).fillRect(wx-3,wy-38,6,15).fillRect(wx-3,wy-20,6,5);
  }
  function prompt(){
    if(fish&&run.time>=18)return '还剩 '+Math.ceil(24-run.time)+' 秒 · 按住 E 向右，松开向左';
    if(fish)return '按住 E 向右，松开向左 · 让鱼留在绿区';
    if(active)return timer>=bite?'上钩了！按 E 提竿':'等浮漂下沉 · 走开取消';
    const spot=nearby();
    return spot?BANKS[spot.bank]+' · '+RODS[log.rod].name+' / '+BAITS[log.bait??0].name+' / '+FLOATS[log.float??0].name+' · E 抛竿  R 换竿':null;
  }
  return {interact,update,prompt,get active(){return !!active;}};
}
