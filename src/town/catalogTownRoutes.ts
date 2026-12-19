import {forestBlocked} from './forestEdge';
import {fenceBlocked} from './fenceLines';
import {deckY} from './bridgeDeck';
import district from './catalogDistrict.json' with {type:'json'};
import woodenTreads from './nativePortTreadGround.json' with {type:'json'};
import layout from './townLayout.json' with {type:'json'};
import { polygonContains, catalogObstacleAt, ground as catalogGround } from './catalogGeometry';
import { terrainCollision, type Plan, type ObstacleSet } from './terrainCollision';

export const CATALOG_DISTRICT = district;
export const PLAN=layout as unknown as Plan;
export const TOWN_FOOT={width:12,height:8};
const terrain=terrainCollision({...PLAN,blocked:PLAN.blocked.filter(x=>!x.id.startsWith('tree-'))});
// 其他独立道具的脚印已按最终图层写入 nativeTownCollision，避免叠加旧位置。
const STATIC_PROPS=new Set(['southWestFence','southSouthPot','fountain']);
const staticProp=(id:string)=>STATIC_PROPS.has(id);
// Existing visible grass and doorstep lanes which used to be blanketed by coarse zoning.
// Coordinates are local to the catalog frame in logical map pixels. House/tree masks are still separate.
const catalogDoorGround=[
 // 南侧绿屋到石桥的草地，不封死石板尽头。
 [[265,205],[376,205],[376,218],[265,218]],
 // 钟楼后方到北桥的草坡，以及广场东沿。只开放原地形标记为草地的部分。
 [[124,22],[385,22],[385,55],[124,55]],
 [[369,62],[401,62],[401,158],[369,158]],
 // 西街与小馆门前石路的交界，树根仍使用独立遮罩。
 [[0,141],[35,141],[35,167],[0,167]],
 // 门南横街与排屋之间确实画着干地，从左右巷口连成一条，
 // 不在看得到的草坪上放一面比阿柚还高的隐形墙。
 [[16,150],[46,150],[72,150],[111,150],[146,151],[148,162],[134,171],[115,180],
  [104,176],[87,170],[69,171],[50,176],[36,174],[23,168],[17,162]],
 // 白屋西侧接原巷口，右侧院落连接穿过树冠的窄草路。
 [[20,160],[29,159],[37,165],[43,173],[39,187],[35,193],[30,187],[25,179]],
 [[87,163],[105,165],[112,174],[113,183],[108,197],[101,204],[94,200],[90,189],[86,179]],
 // 中间院落和露台现有地面；不出梯口，也不把外围河面纳入。
 [[159,152],[180,151],[203,151],[221,149],[251,151],[251,169],[241,177],
  [238,192],[235,204],[223,209],[217,203],[215,187],[207,171],[185,165],[163,165]],

 // 青帘町屋前沿：两块铺地和门槛前的菜篮边。
 [[245,72],[253,69],[268,70],[278,74],[280,80],[270,87],[253,86],[245,81]],
 // 西南蓝门院：草边从门前窄道两侧进入，保持边缘贴原画。
 [[43,194],[51,190],[66,194],[76,197],[84,203],[79,209],[69,214],[67,217],[48,217],[40,213],[40,207]],
 [[37,178],[45,172],[50,181],[48,195],[52,204],[45,209],[38,204],[36,192]],
 [[75,178],[85,174],[95,178],[97,187],[92,201],[82,207],[75,203]],
 [[31,166],[40,163],[49,166],[51,176],[45,190],[39,199],[32,192],[31,181]],
 // 蓝瓦天窗织屋两边和小树四周确实画着草地，树冠只是遮挡。
 [[168,174],[179,165],[194,169],[202,179],[201,192],[207,201],[204,211],[195,215],[181,210],[173,200]],
 [[226,166],[237,165],[250,172],[251,185],[245,195],[241,201],[234,210],[227,211],[224,205],[227,199]],
 [[107,171],[123,169],[136,174],[141,184],[140,201],[134,207],[117,211],[107,203],[103,192]],
 // 溪南吊脚楼：只开门旁石路和原画的小庭，不触碰水岸。
 [[306,198],[312,195],[325,196],[333,199],[334,206],[330,211],[326,214],[311,214],[307,210]],
 // 吊脚楼侧面实画草台，最东端仍以原地形判崖/水。
 [[335,176],[346,169],[356,172],[361,182],[359,195],[356,203],[350,211],[340,212],[333,206],[335,193]],
 // 天窗织屋右侧敞角与北排蓝瓦宅西侧原石路。
 [[239,180],[247,176],[253,179],[252,191],[248,203],[244,211],[238,207],[239,196]],
 [[119,47],[126,43],[132,47],[133,56],[130,68],[132,77],[127,84],[120,82],[116,72],[118,63]],
];
const existingCatalogGround=(x:number,y:number)=>{
 const u=x-ORIGIN.x,v=y-ORIGIN.y;
 if(catalogObstacleAt(u,v,staticProp))return false;
 return catalogGround(u,v,staticProp)||(
  catalogDoorGround.some(p=>polygonContains(u,v,p))&&terrain.surfaceAtArt(x,y)==='meadow'
 );
};
export const MAP_SCALE=PLAN.scale;
export const ORIGIN={x:district.origin[0],y:district.origin[1]};
const polys = district.roads.map(item=>({
  ...item,left:Math.min(...item.outline.map(p=>p[0])),right:Math.max(...item.outline.map(p=>p[0])),
  top:Math.min(...item.outline.map(p=>p[1])),bottom:Math.max(...item.outline.map(p=>p[1])),
}));
export const DISTRICT_BOUNDS={left:ORIGIN.x,top:ORIGIN.y,right:ORIGIN.x+420,bottom:ORIGIN.y+217};
export const EMBEDDED_IDS=new Set<string>(district.embedded);

export function patchContains(x:number,y:number):boolean {
  return x>=DISTRICT_BOUNDS.left&&x<=DISTRICT_BOUNDS.right&&y>=DISTRICT_BOUNDS.top&&y<=DISTRICT_BOUNDS.bottom
    &&polygonContains(x-ORIGIN.x,y-ORIGIN.y,district.footprint);
}
function exitRoad(x:number,y:number) {
  for(const p of polys) if(x>=p.left&&x<=p.right&&y>=p.top&&y<=p.bottom&&polygonContains(x,y,p.outline))return true;
  return false;
}
export function surface(x:number,y:number):string|null {
  // 东岸旧码头：只接通阶梯和木板，保留货架、围栏、泊船和海面的边界。
  const wx=x*MAP_SCALE,wy=y*MAP_SCALE;
  if(wx>=1100&&wx<=1236&&wy>=3732&&wy<=3792){
    if(polygonContains(wx,wy,[[1142,3732],[1212,3732],[1218,3758],[1236,3766],
        [1236,3786],[1186,3786],[1176,3792],[1100,3792],[1100,3766],[1138,3758]]))return 'cabin-sand';
  }
  if(wx>=4362&&wx<=4928&&wy>=2856&&wy<=3116){
    if(wx>=4612&&wx<=4768&&wy<=3000)return 'wharf-steps';
    if(wy>=2976){
      if(wx>=4374&&wx<=4898&&wy>=2992&&wy<=3046){
        if(wx>=4480&&wx<=4528&&wy>=3028)return null;
        if(wy>=3030&&(wx<4410||wx>=4540&&wx<=4580||wx>=4710&&wx<=4750||wx>=4880))return null;
        return 'wharf-deck';
      }
      return null;
    }
    if(wy>=2910&&wx>=4404&&wx<4612||wy>=2938&&wx>4768)return null;
  }
  // 东部银杏和林缘之间的草甸，底图密林另按像素轮廓拦截。
  if(x>=1160&&x<=1204&&y>=404&&y<=451)return 'east';
  // Precisely the art's original wood-step treads, no invisible platform or open shore.
  if(polygonContains(x,y,woodenTreads.logical))return 'port-03-visible-wooden-treads';
  // The restored south garden fence's two visible feet and the bordered stone bed only.
  const u=x-ORIGIN.x,v=y-ORIGIN.y;
  if(polygonContains(u,v,[[104,210],[108,207],[112,208],[114,210],[143,210.5],[145,213.5],[144,215],
    [114,215],[111,214],[107,214],[104,212]]))return null;
  // Verified on the newly painted shoreline: grass and path above the rock band, not into the sea.
  // The artist registration independently confirms native y=1712 is already cliff, so preserve that barrier.
  if(polygonContains(x,y,[[1018,845],[1046,845],[1046,851],[1043,854.5],[1039,855.5],[1017,855.5],[1017,849]]))
    return 'port-03-existing-dry-grass-landing';
  if(exitRoad(x,y)&&(!patchContains(x,y)||!catalogObstacleAt(x-ORIGIN.x,y-ORIGIN.y,staticProp)))return terrain.surfaceAtArt(x,y)||null;
  if(patchContains(x,y))return existingCatalogGround(x,y)?'catalog-quarter':null;
  return terrain.surfaceAtArt(x,y);
}
export function canStand(x:number,y:number):boolean {
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(forestBlocked(x,y)||fenceBlocked(x,y))return false;
  const deck=deckY(x,y);
  if(deck!==undefined){
    if(Math.abs(y-deck)<=28)return true;
    if(y<2200 ? x>=3800&&x<=4160 : x>=3770&&x<=4080)return false;
  }
  const s=MAP_SCALE, left=(x-TOWN_FOOT.width/2+.4)/s, right=(x+TOWN_FOOT.width/2-.4)/s;
  for(let k=0;k<3;k++) {
    const yy=(y-TOWN_FOOT.height+.4+k*(TOWN_FOOT.height-.6)/2)/s;
    if(!surface(left,yy)||!surface(x/s,yy)||!surface(right,yy))return false;
  }
  return true;
}
export function resolve(x:number,y:number,dx:number,dy:number,obstacles?:ObstacleSet) {
  if(![x,y,dx,dy].every(Number.isFinite))throw Error('移动坐标错误');
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/1.5)),a=dx/n,b=dy/n;
  const good=(u:number,v:number)=>canStand(u,v)&&(!obstacles||obstacles.canMoveWorld(x,y,u,v));
  for(let i=0;i<n;i++){
    if(a){
      const mid=deckY(x,y),next=deckY(x+a,y);
      if(mid!==undefined&&next!==undefined&&Math.abs(y-mid)<=30){
        const yy=next+Math.max(-28,Math.min(28,y-mid+b));
        if(good(x+a,yy)){x+=a;y=yy;continue;}
      }
    }
    if(good(x+a,y+b)){x+=a;y+=b;continue;}
    if(a&&good(x+a,y)){x+=a;continue;}
    if(b&&good(x,y+b)){y+=b;continue;}
    // 单轴擦角时，只在侧方和前方都能通过的方向上挪动一个子步。
    // 斜向输入保持玩家选择的方向，正对一整面墙时停下。
    const horizontal=Math.abs(a)>Math.abs(b);
    if(Math.min(Math.abs(a),Math.abs(b))>.05)break;
    const step=horizontal?a:b;
    const forward=Math.sign(step)*4;
    let shifted=false;
    for(let d=2;d<=10&&!shifted;d+=2)for(const side of [-1,1]){
      const u=x+(horizontal?0:d*side),v=y+(horizontal?d*side:0);
      const tx=u+(horizontal?forward:0),ty=v+(horizontal?0:forward);
      if(!good(u,v)||!canStand(tx,ty)||(obstacles&&!obstacles.canMoveWorld(u,v,tx,ty)))continue;
      const shift=Math.abs(step)*side;
      const nx=x+(horizontal?0:shift),ny=y+(horizontal?shift:0);
      if(!good(nx,ny))continue;
      x=nx;y=ny;shifted=true;break;
    }
    if(!shifted)break;
  }
  return {x,y};
}

