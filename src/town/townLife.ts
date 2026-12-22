import {canStand} from './catalogTownRoutes';
import {TOWN_RESIDENTS} from './tiledPlaces';
import {TOWN_MERCHANT} from './qimuTownServices';
import type {PreciseCollision} from './preciseCatalogMask';

// 相对 Tiled 的居民站位，单位为游戏像素。移家时整条路线跟随。
type Stop=[number,number,string,string];
const routines:Record<string,Stop[]>={
  leah:[[0,0,'理药草','等等——你闻闻，晒过的薄荷比鲜叶甜一点。'],[144,-144,'采药','你看，石头背阴这一侧，嫩叶多了整整一圈！'],[52,52,'看海','浪花退下去时，石缝里会留下小螃蟹。']],
  erin:[[0,0,'出炉','要不要尝尝第一炉？掰开时听听，脆皮还在响。'],[-188,0,'送面包','隔壁订了两条，得趁热送去。'],[0,116,'招呼客人','今天的面包蘸你家的浓汤正合适。']],
  thomas:[[0,0,'木工','这张凳子还有条腿不太平。'],[100,100,'量木料','量过了。木板再晾两天，免得翘。'],[-144,144,'歇脚','干完活最想吃一碗热腾腾的面。']],
  noah:[[0,0,'理鱼线','鱼线打结时得松着解。'],[-130,0,'补网','早上捞到一截树枝，渔网破了个洞。'],[184,44,'看海','别急着提竿，等浮漂沉下去。']],
  mayor:[[0,0,'看公文','集市的摊位表，今天又得改了。'],[-174,0,'巡街','路灯旁记得留条过道。'],[62,62,'问候','泉边清凉，走累了就坐坐。']],
  ed:[[0,0,'看地图','我把车站和小馆都标在地图上了。'],[176,0,'望山','风把山顶的云吹开了。'],[-108,108,'问路','沿这条路下坡，是去集市吧？']],
  sasuke:[[0,0,'分拣','这筐挑出来的番茄最适合熬酱。'],[0,-152,'查看菜地','叶背也要翻过来看看。'],[-132,0,'浇花','等太阳偏西再浇，土里的水留得住。']],
  naruto:[[0,0,'试吃','摊主让我猜汤里放了什么。'],[114,0,'挑菜','这把青菜刚好够下一碗面。'],[-88,-88,'找摊位','我闻见烤苹果的香味了！']],
  pain:[[0,0,'折纸','我想折一朵海边没有的花。'],[112,112,'送花','这朵送给南岸的邻居。'],[-114,114,'听潮','浪声大的时候，连纸都在震。']],
  miya:[[0,0,'看店','货架就在我身后，缺什么尽管挑。'],[0,-54,'理货','牛奶要摆在阴凉处，不能晒太阳。'],[74,74,'点货','我跟你说，西坡的胡萝卜比我起得还早！']],
};

const smallTalk:Record<string,[string,string]>={
  leah:['你看，叶背有一排淡黄色的小点。我得画下来。','等等——你鞋边那片叶子，能让我看看吗？'],
  erin:['你尝尝，今天的面团多醒了一刻钟。','要不要留两个小圆包？傍晚我给你装好。'],
  thomas:['椅腿量过了。差两分。','门轴响就抹点蜡。先这样。'],
  noah:['岸边那只白鸟，比我还会挑钓位。','水清的时候，站远一点，别让鱼看见影子。'],
  ed:['地图折了太多次，偏偏在十字路口破了个洞。','你家小馆的招牌，老远就能认出来。'],
  mayor:['街坊们都说，广场缺一把能晒太阳的长椅。','钟楼的钟慢了两分，幸好面包出炉很准时。'],
  miya:['得，算盘珠子又滚到柜台底下了。','我跟你说，今天卖得最快的是装糖的小罐子！'],
  sasuke:['番茄熟透了，轻轻一拧就行。','菜篮别装太满，底下那层容易压坏。'],
  naruto:['汤面端上来，第一口得先喝汤。','我在找那家会多给一勺葱花的摊子。'],
  pain:['一朵纸花，刚好用完一张纸。','风把一片花瓣吹到了我的袖口。'],
};
export function greeting(id:string,day:number,visits:number,line:string){
  const choice=(day-1+visits)%3;
  return choice===0?line:smallTalk[id][choice-1];
}

export function createTownLife(world:PreciseCollision){
  const people=[...TOWN_RESIDENTS,TOWN_MERCHANT].map(({id,name,x,y},i)=>{
    const stops=routines[id].map(([dx,dy,action,line])=>({x:x+dx,y:y+dy,action,line}));
    return {id,name,x,y,stops,index:0,target:0,wait:500+i*360,speed:39+(i*7)%17,
      moving:false,visits:0,blocked:0};
  });
  function nearby(x:number,y:number){
    return people.find(p=>Math.hypot(x-p.x,y-p.y)<=40);
  }
  function tick(delta:number,minutes:number,px:number,py:number){
    const dt=Math.min(delta,80);
    for(const p of people){
      p.moving=false;
      const distance=Math.hypot(px-p.x,py-p.y);
      if(distance<=40)continue;
      if((p.wait-=dt)>0)continue;
      if(p.index===p.target){
        // 早上先工作，午后先串门，打烊前回到各自的落脚点。
        const first=minutes<720?1:2;
        p.target=minutes>=1200?0:p.index===0?first:p.index===first?3-first:0;
        if(p.index===p.target)continue;
      }
      const goal=p.stops[p.target],dx=goal.x-p.x,dy=goal.y-p.y;
      const d=Math.hypot(dx,dy),ratio=d?Math.min(1,p.speed*dt/1000/d):1;
      const x=p.x+dx*ratio,y=p.y+dy*ratio;
      if(!canStand(x,y)||world.hit(p.x,p.y,x,y,'feet-'+p.id)){
        // 编辑地图后遇到新障碍，原路退回上一个安全点。
        if((p.blocked+=dt)>900){
          [p.target,p.index]=[p.index,p.target];
          p.blocked=0;
        }
        continue;
      }
      p.blocked=0;
      p.x=x;p.y=y;p.moving=true;
      world.moveFeet(p.id,x,y);
      if(ratio===1){
        p.index=p.target;p.moving=false;p.visits++;
        p.wait=5200+(p.visits*919+p.speed*359)%6600;
      }
    }
  }
  return {people,nearby,tick};
}
