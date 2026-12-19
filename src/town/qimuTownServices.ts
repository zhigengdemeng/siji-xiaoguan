import sites from './preciseCatalogMaskData.json' with {type:'json'};

const shop=sites.entities.find(x=>x.id==='shop')?.entry;
if(!shop)throw Error('栖木镇原杂货铺门外站点缺失');
// Preserve the original merchant and the original shop service in the map's actual open market.
export const TOWN_MERCHANT = { id:'miya',name:'米娅',x:3484,y:2276 } as const;
export const TOWN_SUPPLIES = { id:'town-supplies',name:'米娅的杂货铺',x:shop.x,y:shop.y } as const;
