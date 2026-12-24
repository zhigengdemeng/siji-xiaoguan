import {mountHandTools} from '../handTools';
import {greeting} from '../../town/townLife';
import {mountFarm} from '../westFarm';
import {deckLift} from '../../town/bridgeDeck';
import { mountRiverFishing } from '../riverFishing';
import Phaser from 'phaser';
import story from '../../data/story.json';
import { TOWN_MERCHANT, TOWN_SUPPLIES } from '../../town/qimuTownServices';
import theme from '../../config/theme.json';
import { protagonistArt } from '../../config/protagonists';
import { emit } from '../../bridge';
import { getState, persist } from '../../core/state';
import { advance } from '../../core/time';
import { closeShift } from '../../core/business';
import { isLocked } from '../../core/runtime';
import { findIngredient } from '../../core/inventory';
import { SPAWN, DOOR, FOOT, inEntryReach } from '../../town/catalogGeometry';
import { ORIGIN, MAP_SCALE, resolve, canStand } from '../../town/catalogTownRoutes';
import { WORLD_W as W, WORLD_H as H, NATIVE_LANDMARKS } from '../../town/nativeTownArt';
import { makeNativeTownCollision } from '../../town/nativeTownCollision';
import { mountNativeTown, preloadNativeTown } from '../nativeTownLayers';
import { preloadMotionArt } from '../actorMotion';
import { PlayerMotion } from '../playerMotion';
import { bindQimuHeroIdle, preloadQimuHeroIdle } from '../qimuHeroIdle';
import { mountQimuPlantBreeze, preloadQimuPlantBreeze } from '../qimuPlantBreeze';
import { configureOutdoorAmbient } from '../qimuAmbientPolicy';
import { mountQimuWaterMotion } from '../qimuWaterMotion';
import { BEACON_VIEW, atBeaconView } from '../../town/qimuBeacon';
import { mountQimuWildlife, preloadQimuWildlife } from '../qimuWildlife';
import { mountQimuTownResidents, preloadQimuTownResidents } from '../qimuTownResidents';

const [door]=NATIVE_LANDMARKS;
const ox=ORIGIN.x*MAP_SCALE,oy=ORIGIN.y*MAP_SCALE;

/** 图册原像素试玩区。静态布景只引用原图；可动人物、脚部碰撞与门点独立。 */
export class PlazaScene extends Phaser.Scene {
  private field!:ReturnType<typeof mountFarm>;
  private fishing!:ReturnType<typeof mountRiverFishing>;
  private service:'shop'|'resident'|null=null;
  private waterMotion!:ReturnType<typeof mountQimuWaterMotion>;
  private plantBreeze!:ReturnType<typeof mountQimuPlantBreeze>;
  private playerIdleMotion!:ReturnType<typeof bindQimuHeroIdle>;
  private wildlife!:ReturnType<typeof mountQimuWildlife>;
  private residents!:ReturnType<typeof mountQimuTownResidents>;
  private worldObstacles!:ReturnType<typeof makeNativeTownCollision>;
  private bridgeRails!:ReturnType<typeof mountNativeTown>;
  private player!: Phaser.GameObjects.Rectangle;
  private motion!: PlayerMotion;
  private shadow!: Phaser.GameObjects.Ellipse;
  private prompt!: Phaser.GameObjects.Text;
  private atDoor = false;
  private atLookout = false;
  private lookoutActive = false;
  private shownPrompt:string|null=null;
  private lastMapX = NaN;
  private lastMapY = NaN;
  private hudTimer = 0;
  private leaving = false;

  constructor() { super('Plaza'); }

  preload(): void {
    preloadNativeTown(this);
    preloadQimuWildlife(this);
    preloadQimuTownResidents(this);
    preloadQimuPlantBreeze(this);
    preloadMotionArt(this,protagonistArt(getState().profile.gender));
    if(getState().profile.gender!=='male')preloadQimuHeroIdle(this);
  }

  create(): void {
    this.atDoor = this.atLookout = this.lookoutActive = this.leaving = false;
    this.shownPrompt=null;
    this.service=null;
    this.hudTimer = 0;
    this.lastMapX = this.lastMapY = NaN;
    const world = this.physics.world;
    world.setBounds(0,0,W,H);
    const camera=this.cameras.main;
    camera.setBounds(0,0,W,H).setZoom(1).setBackgroundColor(theme.colors.grassA);
    this.bridgeRails=mountNativeTown(this);
    this.waterMotion=mountQimuWaterMotion(this);
    this.plantBreeze=mountQimuPlantBreeze(this);
    this.wildlife=mountQimuWildlife(this);
    this.worldObstacles=makeNativeTownCollision();
    this.residents=mountQimuTownResidents(this,this.worldObstacles);
    if(!canStand(ox+SPAWN.x,oy+SPAWN.y)||!this.worldObstacles.canStandWorld(ox+SPAWN.x,oy+SPAWN.y))throw Error('小馆站点不在可走地表');
    this.motion=new PlayerMotion(this,ox+SPAWN.x,oy+SPAWN.y-FOOT.offset,theme.player.size,FOOT.width,FOOT.height,
      protagonistArt(getState().profile.gender));
    this.motion.groundLift=deckLift;
    this.player=this.motion.target;
    this.fishing=mountRiverFishing(this,this.motion);
    const work=mountHandTools(this,this.motion,()=>this.fishing.active);
    this.field=mountFarm(this,()=>({x:this.player.x,y:this.motion.feetY}),()=>!isLocked()&&!this.leaving&&!this.fishing.active,this.worldObstacles.entries,work);
    this.playerIdleMotion=bindQimuHeroIdle(this,()=>isLocked()||this.leaving||this.lookoutActive||this.fishing.active||!!getState().heldTool||this.motion.hasMoveIntent);
    this.bridgeRails.bindTreeCover(this.playerIdleMotion?.image);
    configureOutdoorAmbient(this,{water:this.waterMotion,plants:this.plantBreeze,idle:{setEnabled:on=>{
      this.playerIdleMotion?.setEnabled(on);this.residents.setEnabled(on);
    }}});
    this.shadow=this.add.ellipse(ox+SPAWN.x,oy+SPAWN.y,22,5,0x243223,.20).setName('catalog-player-shadow');
    camera.startFollow(this.player,false).fadeIn(150,20,14,10);
    this.prompt=this.add.text(0,0,'按 E 回四季小馆',{
      fontFamily:'system-ui, "Microsoft YaHei", sans-serif',fontSize:theme.prompt.fontSize+'px',
      color:'#fff4e0',backgroundColor:'#3a2a1ee6',padding:{x:8,y:4},
    }).setResolution(2).setOrigin(.5,0).setDepth(99999).setVisible(false).setName('catalog-door-prompt');
    const keyboard=this.input.keyboard;
    world.on(Phaser.Physics.Arcade.Events.WORLD_STEP,this.constrainFeet,this);
    this.events.on(Phaser.Scenes.Events.POST_UPDATE,this.syncPosition,this);
    keyboard?.on('keydown-E',this.interact,this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=> {
      world.off(Phaser.Physics.Arcade.Events.WORLD_STEP,this.constrainFeet,this);
      this.events.off(Phaser.Scenes.Events.POST_UPDATE,this.syncPosition,this);
      keyboard?.off('keydown-E',this.interact,this);
    });
    emit('prompt',{text:null});
    emit('scene-map',{
      area:'plaza',
      landmarks:NATIVE_LANDMARKS.map(({id,name,x,y})=>({id,label:name,rect:{x,y,width:24,height:18}})),
      bounds:{x:W/2,y:H/2,width:W,height:H},
    });
    this.syncPosition();
    emit('hud',{reason:'scene-ready'});
  }

  private constrainFeet(): void {
    const body=this.player.body as Phaser.Physics.Arcade.Body;
    const dx=body.position.x-body.prev.x,dy=body.position.y-body.prev.y;
    if(!dx&&!dy)return;
    const next=resolve(body.prev.x+body.halfWidth,body.prev.y+body.height,dx,dy,this.worldObstacles);
    body.position.set(next.x-body.halfWidth,next.y-body.height);
    body.updateCenter();
  }

  private syncPosition(): void {
    const x=this.player.x,y=this.motion.feetY;
    if(x!==this.lastMapX||y!==this.lastMapY){
      this.lastMapX=x;this.lastMapY=y;
      this.shadow.setPosition(Math.round(x),Math.round(this.motion.drawnFeetY-1)).setDepth(y-.5);
      emit('position',{area:'plaza',x:x/W,y:y/H});
    }
    if(this.lookoutActive&&!atBeaconView(x,y,BEACON_VIEW.exitRadius))this.setLookout(false);
    const enabled=!isLocked()&&!this.leaving&&this.worldObstacles.canStandWorld(x,y);
    const near=enabled&&inEntryReach(x-ox,y-oy), lookout=enabled&&atBeaconView(x,y);
    const nearShop=enabled&&Math.abs(x-TOWN_SUPPLIES.x)<23&&y>=TOWN_SUPPLIES.y-3&&y<=TOWN_SUPPLIES.y+26;
    const neighbor=enabled?this.residents.nearby(x,y):undefined;
    const field=this.field.prompt(),cast=this.fishing.prompt();
    const task=field??cast;
    const fishing=this.fishing.active||!!cast&&getState().heldTool==='rod';
    this.service=near||field||fishing?null:nearShop?'shop':neighbor?'resident':null;
    const caption=near?'按 E 回四季小馆':this.lookoutActive?'按 E 结束眺望':lookout?'按 E 眺望灯塔':
      this.service==='shop'?'按 E 打开货架':this.service==='resident'&&neighbor?'按 E 和'+neighbor.name+'说话':task;
    this.atDoor=near;
    this.atLookout=lookout;
    if(caption!==this.shownPrompt){
      this.shownPrompt=caption;
      if(caption)this.prompt.setText(caption);
      emit('prompt',{text:near?door.name:lookout||this.lookoutActive?BEACON_VIEW.name:
        this.service==='shop'?TOWN_SUPPLIES.name:this.service==='resident'&&neighbor?neighbor.name:null});
    }
    this.prompt.setVisible(caption!==null&&!isLocked()).setPosition(Math.round(x),Math.round(y+(cast&&caption===cast?-98:9)));
  }

  private setLookout(active:boolean):void {
    const camera=this.cameras.main;
    this.lookoutActive=active;
    if(active){
      camera.stopFollow().setZoom(BEACON_VIEW.zoom).centerOn(BEACON_VIEW.centerX,BEACON_VIEW.centerY);
      this.prompt.setScale(1/BEACON_VIEW.zoom);
      emit('toast',{text:'眺望灯塔 · 按 E 或走离岸边返回',tone:'info'});
    } else {
      camera.setZoom(1).startFollow(this.player,false);
      this.prompt.setScale(1);
    }
  }

  private interact(event: KeyboardEvent): void {
    if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.isComposing
      ||isLocked()||this.leaving)return;
    if(this.fishing.active){this.fishing.interact();return;}
    if(this.lookoutActive||this.atLookout){
      this.setLookout(!this.lookoutActive);
      this.syncPosition();
      return;
    }
    if(this.service==='shop'){
      this.motion.interact(TOWN_SUPPLIES.x,TOWN_SUPPLIES.y-20);
      emit('shop',{id:'miya'});
      return;
    }
    if(this.service==='resident'){
      const p=this.residents.nearby(this.player.x,this.motion.feetY);
      if(!p)return;
      this.motion.interact(p.x,p.y);
      const state=getState(),c=this.cameras.main,v=c.worldView;
      const at=(x:number,y:number)=>({x:c.x+(x-v.x)*c.zoom,y:c.y+(y-v.y)*c.zoom});
      const first=p.id===TOWN_MERCHANT.id&&!state.flags.met_miya;
      const stop=p.stops[p.target];
      const lines=first?story.miya_first:[{speaker:p.name,residentId:p.id,text:greeting(p.id,state.day,p.visits,stop.line)}];
      emit('dialogue',{lines,anchors:{[p.id]:at(p.x,p.y-67),player:at(this.player.x,this.motion.promptY)}});
      if(first)state.flags.met_miya=true;
      return;
    }
    if(this.field.interact()||this.fishing.interact())return;
    if(!this.atDoor)return;
    this.motion.interact(ox+DOOR.x,oy+DOOR.y);
    this.leaving=true;
    persist();
    this.cameras.main.fadeOut(180,20,14,10);
    this.cameras.main.once('camerafadeoutcomplete',()=>this.scene.start('Restaurant'));
  }

  update(_time:number,delta:number):void {
    const locked=isLocked()||this.leaving;
    this.motion.move(delta,locked);
    this.bridgeRails.update(this.motion,delta);
    this.waterMotion.update(delta);
    if(locked)return;
    this.fishing.update(delta);
    this.plantBreeze.update(delta);
    const state=getState();
    this.residents.update(delta,state.minutes,this.player.x,this.motion.feetY);
    this.wildlife.update(delta,this.player.x,this.motion.feetY,state.season,state.minutes);
    this.hudTimer+=delta;
    if(this.hudTimer>=400){
      this.hudTimer=0;
      emit('hud',{reason:'time'});
    }
    if(state.business.phase!=='closed'&&advance(state,delta)){
      this.leaving=true;
      closeShift();
      emit('toast',{text:'天黑了，回小馆结算。',tone:'info'});
      this.scene.start('Restaurant');
    }
  }
}

// Fourth-edition purchase UI still imports the static listing; this outdoor area does not open it.
export const SHOP_ITEMS=['carrot','potato','apple','flour','egg','milk'].map(id=>findIngredient(id)).filter(Boolean);
