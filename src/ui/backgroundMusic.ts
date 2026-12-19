import type { PlayArea } from '../bridge';

const sources=import.meta.glob<string>('../../assets/music/*.mp3',{eager:true,import:'default',query:'?url'});
const files={
  fire:'03_打烊后_A_Small_Fire_Will_Do.mp3',
  springs:'候选A_温泉小镇_Hot_Springs_Town.mp3',
  apple:'候选B_苹果酿_Apple_Cider.mp3',
  sky:'候选C_晴空_Clear_Air.mp3',
} as const;
type Track=keyof typeof files;
type Mood='room'|'outdoor'|'night';
const sourceFor=(song:Track)=>sources['../../assets/music/'+files[song]];
const VOLUME=.52, AREA_SETTLE=1450, QUIET_MS=9500;
const moodAt=(place:PlayArea,phase:string,minute:number):Mood=>
  phase==='closed'||minute>=1170?'night':place==='plaza'?'outdoor':'room';

export function makeBackgroundMusic(){
  let player:HTMLAudioElement|undefined;
  let active=false,unlocked=false,mood:Mood='room',next=false,playing:Mood|null=null,
    current:Track|null=null,timer:ReturnType<typeof setTimeout>|undefined,nonce=0,waiting=false;
  let day=-1,outsideStarts=0,eligibleAt=0,quietUntil=0;
  const playheads=new Map<Track,number>();
  function hasClock(){return typeof window!=='undefined';}
  function schedule(at:number){
    clearTimeout(timer);
    timer=setTimeout(tryPlay,Math.max(0,at-performance.now()));
  }
  function ensure(){
    if(player)return player;
    const a=document.createElement('audio');
    a.hidden=true;a.preload='none';a.loop=false;a.setAttribute('data-game-bgm','');
    a.addEventListener('ended',()=>{
      if(player!==a||!active)return;
      if(current)playheads.delete(current);
      current=null;playing=null;waiting=false;next=false;a.dataset.playing='quiet';
      quietUntil=performance.now()+QUIET_MS+1300*(day%3);
      schedule(quietUntil);
    });
    document.body.append(a);player=a;return a;
  }
  function fade(a:HTMLAudioElement,end:number,ms:number,id:number):Promise<boolean>{
    const at=performance.now(),from=a.volume;
    return new Promise(resolve=>{
      const paint=(now:number)=>{
        if(id!==nonce||player!==a||!active)return resolve(false);
        const f=Math.max(0,Math.min(1,(now-at)/ms));
        a.volume=from+(end-from)*f;
        if(f>=1)resolve(true);else requestAnimationFrame(paint);
      };
      requestAnimationFrame(paint);
    });
  }
  function songFor(style:Mood):Track {
    if(style==='night')return 'fire';
    if(style==='room')return 'apple';
    return outsideStarts%2===0?'springs':'sky';
  }
  function tryPlay(){
    if(!hasClock()||!active||!unlocked)return;
    if(waiting&&playing===mood)return;
    const candidate=performance.now(),start=Math.max(eligibleAt,quietUntil);
    if(start>candidate+5){schedule(start);return;}
    if(playing===mood&&player&&!player.paused)return;
    const song=songFor(mood),url=sourceFor(song);
    if(!url)return;
    const fromMood=mood,id=++nonce,a=ensure();
    waiting=true;next=false;
    void (async()=>{
      try {
        if(!a.paused){
          if(!(await fade(a,0,230,id)))return;
          if(current&&Number.isFinite(a.currentTime))playheads.set(current,a.currentTime);
          a.pause();
        }
        if(id!==nonce||!active||fromMood!==mood)return;
        current=song;playing=fromMood;
        a.src=url;a.volume=0;a.dataset.track=song;a.dataset.mood=fromMood;
        const resume=playheads.get(song)??0;
        if(resume>0)a.addEventListener('loadedmetadata',()=>{
          if(id===nonce&&Number.isFinite(a.duration)&&a.duration>resume+1)a.currentTime=resume;
        },{once:true});
        await a.play();
        if(id!==nonce||!active)return;
        if(fromMood==='outdoor')outsideStarts++;
        a.dataset.playing='on';
        await fade(a,VOLUME,340,id);
      }catch{
        if(id!==nonce)return;
        a.dataset.playing='blocked';playing=null;
      }finally{if(id===nonce){waiting=false;if(next)tryPlay();}}
    })();
  }
  return {
    begin(place:PlayArea,phase:string,minute:number,startingDay:number){
      active=true;day=startingDay;mood=moodAt(place,phase,minute);
      eligibleAt=performance.now();quietUntil=0;outsideStarts=0;playheads.clear();
      tryPlay();
    },
    sync(place:PlayArea,phase:string,minute:number,d:number){
      if(!active)return;
      if(d!==day){day=d;quietUntil=0;playheads.clear();}
      const wanted=moodAt(place,phase,minute);
      if(wanted===mood)return;
      mood=wanted;eligibleAt=performance.now()+AREA_SETTLE;
      if(waiting)next=true;
      schedule(eligibleAt);
    },
    gesture(event:Event){if(event.isTrusted){unlocked=true;if(active)tryPlay();}},
    stop(){
      active=false;nonce++;waiting=false;next=false;clearTimeout(timer);
      if(player){player.pause();player.removeAttribute('src');player.remove();player=undefined;}
      playing=null;current=null;playheads.clear();
    },
  };
}
