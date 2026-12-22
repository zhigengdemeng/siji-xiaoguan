import map from './townMap.json' with {type:'json'};
import roster from './qimuResidentRoster.json' with {type:'json'};

type Point={type:string,name:string,x:number,y:number,point?:boolean,
  width:number,height:number,rotation?:number,polygon?:unknown,ellipse?:boolean,polyline?:unknown,
  properties?:{name:string,value:unknown}[]};
type Layer={type:string,objects?:Point[],layers?:Layer[],offsetx?:number,offsety?:number};
const points=new Map<string,Point>();
const placeTypes=new Set(['resident','merchant','shop','lookout','fishing','entrance','spawn']);
function collect(layers:Layer[],x=0,y=0) {
  for(const layer of layers){
    const dx=x+(layer.offsetx??0),dy=y+(layer.offsety??0);
    if(layer.layers)collect(layer.layers,dx,dy);
    for(const p of layer.objects??[]){
      if(p.type!=='entryReach'&&(!p.point||!placeTypes.has(p.type)))continue;
      const key=p.type+'/'+p.name;
      if(points.has(key))throw Error('小镇点位重复：'+key);
      points.set(key,{...p,x:p.x+dx,y:p.y+dy});
    }
  }
}
collect((map as unknown as {layers:Layer[]}).layers);

export function restaurantReach(){
  const r=points.get('entryReach/restaurant-reach');
  if(!r||r.point||r.rotation||r.polygon||r.ellipse||r.polyline||
    ![r.x,r.y,r.width,r.height].every(Number.isFinite)||r.width<=0||r.height<=0)
    throw Error('小馆交互范围必须为未旋转的矩形');
  return {left:r.x*2,top:r.y*2,right:(r.x+r.width)*2,bottom:(r.y+r.height)*2};
}

export function townPlace(type:string,id:string) {
  const p=points.get(type+'/'+id);
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))throw Error('小镇点位缺失或坐标错误：'+id);
  const name=p.properties?.find(prop=>prop.name==='label')?.value;
  if(typeof name!=='string'||!name)throw Error('小镇点位缺少名称：'+id);
  function number(key:string){
    const value=p?.properties?.find(prop=>prop.name===key)?.value;
    if(typeof value!=='number'||!Number.isFinite(value))throw Error('小镇点位属性错误：'+id+'.'+key);
    return value;
  }
  return {position:{id,name,x:p.x*2,y:p.y*2},number};
}

export const TOWN_RESIDENTS=roster.characters.map(c=>({...c,...townPlace('resident',c.id).position}));
export const FISHING_SPOTS=[0,1].map(bank=>{
  const {position:{x,y},number}=townPlace('fishing','fishing-'+bank);
  return {x,y,water:x+number('waterOffsetX')*2,bank};
});
