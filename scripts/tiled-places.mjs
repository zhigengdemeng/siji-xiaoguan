import roster from '../src/town/qimuResidentRoster.json' with {type:'json'};
import sites from '../src/town/preciseCatalogMaskData.json' with {type:'json'};
import layout from '../src/town/townLayout.json' with {type:'json'};
import district from '../src/town/catalogDistrict.json' with {type:'json'};
import geometry from '../src/town/catalogGeometry.json' with {type:'json'};

function point(type,{id,name,x,y},extra={}) {
  const properties=Object.entries({label:name,...extra}).map(([name,value])=>({
    name,value,type:typeof value==='string'?'string':'float',
  }));
  return {name:id,type,x:x/2,y:y/2,point:true,width:0,height:0,rotation:0,visible:true,properties};
}
function group(name,objects) {
  return {name,type:'objectgroup',visible:true,opacity:1,x:0,y:0,draworder:'topdown',objects};
}

export function placeLayers() {
  const shop=sites.entities.find(site=>site.id==='shop')?.entry;
  if(!shop)throw Error('栖木镇原杂货铺门外站点缺失');
  const scale=layout.scale;
  const {door,spawn,reach}=geometry.entrance;
  const world=([x,y])=>({x:(district.origin[0]+x)*scale,y:(district.origin[1]+y)*scale});
  const corner=world(reach);
  return [
    group('居民站位',[
      ...roster.characters.map(person=>point('resident',person)),
      point('merchant',{id:'miya',name:'米娅',x:3484,y:2276}),
    ]),
    group('商店与眺望点',[
      point('shop',{id:'town-supplies',name:'米娅的杂货铺',x:shop.x,y:shop.y}),
      point('lookout',{id:'beacon-view',name:'东岸灯塔眺望点',x:1348*scale,y:658*scale},
        {radius:10*scale/2,exitRadius:14*scale/2,centerX:5480/2,centerY:3145/2,zoom:.43}),
    ]),
    group('钓点',[
      point('fishing',{id:'fishing-0',name:'集市河湾',x:3990,y:2260},{waterOffsetX:(4136-3990)/2}),
      point('fishing',{id:'fishing-1',name:'瀑下浅滩',x:4180,y:1500},{waterOffsetX:(4038-4180)/2}),
    ]),
    group('小馆入口与重生',[
      point('entrance',{id:'restaurant',name:'四季小馆入口',...world(door)}),
      point('spawn',{id:'player',name:'玩家重生点',...world(spawn)}),
      {type:'entryReach',name:'restaurant-reach',x:corner.x/2,y:corner.y/2,rotation:0,visible:true,
        width:(reach[2]-reach[0])*scale/2,height:(reach[3]-reach[1])*scale/2},
    ]),
  ];
}
