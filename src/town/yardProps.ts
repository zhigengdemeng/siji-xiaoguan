import {entities,objects,prefab} from './tiledWorld';
const kinds=['postbox','planter','boots','loaves','grain'] as const;
const yard=objects('庭院小物');
export const yardProps=yard.filter(o=>o.type!=='line').map(o=>{
  const kind=kinds.find(k=>k===o.type);
  if(!kind||o.rotation)throw Error('庭院小物类型错误 '+o.id);
  return [kind,Math.round(o.x*2),Math.round(o.y*2)] as const;
});
export const lines=yard.filter(o=>o.type==='line').map(o=>[Math.round(o.x*2),Math.round(o.y*2)] as const);

// 门边的工作用品随房子一起移动。负数在门左，避开正中通道。
// 广场和南街已有石板、花坛与门阶，只补职业用品。其余院落随地面材质留痕。
type Ground='paving'|'garden'|'shore'|'work'|'field';
const porches:Record<string,[number,string,Ground,number?,number?]>={
  siji:[-65,'menu','paving'],hall:[-85,'notice','paving'],shop:[-94,'fruit','paving'],
  square_01:[-53,'postbox','paving'],square_02:[-61,'tea','paving',0,30],square_03:[-64,'roses','paving'],
  south_01:[71,'kiln','paving'],south_02:[-63,'loom','paving'],south_03:[51,'rope','paving'],
  north_01:[-61,'herbs','garden'],north_02:[56,'wash','garden'],north_03:[-68,'fruit','garden'],
  north_04:[52,'logs','work'],north_05:[-70,'sack','field'],north_06:[-52,'roses','garden',22],
  bakery:[-148,'flour','work'],west_01:[-75,'kiln','work'],west_02:[-66,'roses','garden'],
  west_03:[-78,'pepper','field'],west_04:[-97,'logs','work'],west_05:[57,'seedlings','garden'],
  west_06:[-70,'herbs','garden'],west_07:[-99,'seedlings','field',22],
  cabin:[-66,'herbs','garden',28],workshop:[-92,'saw','work',32],station:[76,'trunk','work',22],
  east_01:[-74,'wash','garden',24],east_02:[-58,'tea','garden',23],east_03:[-74,'fruit','garden',24],
  east_04:[50,'flour','field',26],east_05:[-53,'rope','shore',22],fishery:[-78,'fish','shore',24],
  port_01:[-95,'rack','shore',26],port_02:[-79,'float','shore',30],port_03:[51,'rope','shore',0,6],
};
export const porchItems=entities.flatMap(h=>{
  const source=prefab(h.id).replace(/^foreground:/,'');
  const entry=porches[source];
  if(h.kind!=='house'||!h.door||!entry)return [];
  const [offset,kind,ground,length,dy=0]=entry;
  return [{id:h.id,x:h.door.x+offset,y:h.door.y-8+dy,door:h.door,kind,ground,length}];
});
