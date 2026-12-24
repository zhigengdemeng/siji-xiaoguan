import {eastCheck} from './eastCheck.mjs';
import {southCheck} from './southCheck.mjs';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const result = await build({
  stdin: {contents: `export {porchItems,yardProps} from './src/town/yardProps'; export {plots,nearby,farmBases} from './src/town/farmLayout'; export {makeNativeTownCollision} from './src/town/nativeTownCollision';
    export {outdoorAmbientFlags} from './src/game/qimuAmbientPolicy';
    export {resolve,canStand} from './src/town/catalogTownRoutes';`, resolveDir:process.cwd()},
  bundle:true,write:false,format:'esm',platform:'node'
});
const {porchItems,yardProps,plots,nearby,farmBases,makeNativeTownCollision,resolve,canStand,outdoorAmbientFlags} = await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const map=makeNativeTownCollision();
const houses=map.entries.filter(r=>r.entity.kind==='house');
assert.equal(houses.length,35);
assert.deepEqual(porchItems.map(p=>p.id).sort(),houses.map(h=>h.entity.id).sort());
for(const p of porchItems){
  assert.ok(Math.abs(p.x-p.door.x)>=p.door.width/2+22,p.id+' doorway');
  for(const [,x,y] of yardProps){
    assert.ok(Math.abs(x-p.x)>=36||Math.abs(y-p.y)>=24,p.id+' yard overlap');
  }
  assert.ok(map.entries.some(r=>r.entity.id==='porch-'+p.id),p.id+' footprint');
}
console.log('PASS 35 distinct house placements, clear thresholds and matching footprints');
for(const {entity,bounds} of houses){
  assert.ok(bounds.y>entity.y, entity.id);
  assert.ok(bounds.h>0 && bounds.y+bounds.h>entity.depth-20,entity.id);
}
assert.equal(map.canStandWorld(2484,2476),true);
assert.equal(canStand(2484,2476),true);
for(const [id,x,y] of [['market-west-basket',3164,2362],['catalog-northCart',3240,2354],
  ['catalog-basket',3214,2402],['catalog-southCrates',3254,2444],['feet-miya',3484,2276],['feet-mayor',3076,2264]]){
  assert.equal(map.hit(x,y)?.entity.id,id);
}
assert.equal(map.canMoveWorld(3240,2290,3240,2380),false);
const stop=resolve(3240,2290,0,90,map);
assert.ok(stop.y<=2332 && stop.y>2330);
const slide=resolve(stop.x,stop.y,30,30,map);
assert.ok(slide.x>stop.x+29 && slide.y<=2332);
assert.equal(map.canStandWorld(3484,2296),true);
assert.equal(map.canStandWorld(3534,2226),true);
console.log('PASS 35 house bases, market props, NPC feet, sweep, slide, shop');

for (const y of [2512,2520,2528]) {
  const street=resolve(2420,y,-890,0,map);
  assert.equal(Math.round(street.x),1530);
}
const skim=resolve(3170,2338,149,0,map);
assert.ok(skim.x>3300 && skim.y<=2332 && skim.y>=2330);
assert.ok(resolve(3170,2350,149,0,map).x<3198);
console.log('PASS west road, shallow corner assist, solid cart');

// 杂货铺背后到北桥的横向草带，能从树下走过，不能走入树干或河谷。
for(const y of [1984,1996,2012]){
  const point=resolve(3320,y,320,0,map);
  assert.ok(point.x>3639);
}
assert.equal(map.canStandWorld(3380,1948),false);
assert.equal(canStand(3970,2020),false);
assert.ok(resolve(3854,2240,0,160,map).y>2399);
assert.ok(resolve(4896,2520,0,-100,map).y>=2480);
console.log('PASS north market, east verge, tree trunk, river and workshop');

for(const [x,end,y] of [[3710,4220,2006],[3690,4160,2800]]){
  for(const offset of [-20,0,20]){
    const there=resolve(x,y+offset,end-x,0,map);
    assert.ok(Math.abs(there.x-end)<1);
    const back=resolve(there.x,there.y,x-end,0,map);
    assert.ok(Math.abs(back.x-x)<1 && Math.abs(back.y-y-offset)<1);
  }
}
assert.ok(resolve(3536,2704,0,110,map).y>2813);
assert.ok(resolve(1150,1840,0,-100,map).y>1800);
assert.ok(resolve(1150,1752,0,100,map).y<1790);
assert.ok(resolve(1900,1840,0,-100,map).y>1790);
console.log('PASS two bridges both ways across three lanes, green house, west fences');

for (const [x,y] of [[4844,1468],[5280,1190]]) assert.equal(canStand(x,y),false);
for (const [x,y] of [[4696,1688],[5050,1170],[3990,2260],[4180,1500]]) {
  assert.ok(canStand(x,y)&&map.canStandWorld(x,y), 'blocked ground '+x+','+y);
}
console.log('PASS forest canopy, clearing and fishing banks');

assert.equal(outdoorAmbientFlags('',true).water,false);
assert.equal(outdoorAmbientFlags('?water=on',true).water,true);
assert.equal(outdoorAmbientFlags('?water=on&motion=off',false).water,false);
assert.equal(outdoorAmbientFlags('?water=off',false).water,false);
console.log('PASS water motion preferences');

for(const [id,x,y] of [['farm-water-butt',1498,3180],['catalog-farm-watering-can',1560,3192],['catalog-farm-harvest-basket',1692,3210]]){
  assert.equal(map.hit(x,y)?.entity.id,id);
}
for(const [x,y] of [[1533,3190],[1596,3190],[1630,3212],[1660,3212]])assert.ok(canStand(x,y)&&map.canStandWorld(x,y),[x,y].join(','));
console.log('PASS water barrel, scaled farm tools and path');

for(const x of [4620,4680,4758]){
  const down=resolve(x,2854,0,158,map);
  assert.ok(Math.abs(down.y-3012)<1,JSON.stringify(down));
  for(const end of [4390,4880]){
    const side=resolve(x,3012,end-x,0,map);
    assert.ok(Math.abs(side.x-end)<1,JSON.stringify(side));
    const back=resolve(end,3012,x-end,0,map);
    assert.ok(Math.abs(back.x-x)<1);
  }
  assert.ok(resolve(x,3012,0,-158,map).y<2855);
}
for(const [x,y] of [[4520,2950],[4810,2960],[4500,3040],[4700,3080],[4910,3010]])assert.equal(canStand(x,y),false);
console.log('PASS east wharf steps, both ends, return, anchor and water bounds');

for(const [x,y] of [[2422,1672],[2510,1672],[1518,2080],[1606,2080],[1468,2096],[2872,1728]]){
  assert.ok(!map.canStandWorld(x,y));
}
const sand=resolve(1182,3720,-22,68,map);
assert.ok(sand.y>=3787,JSON.stringify(sand));
assert.ok(resolve(sand.x,sand.y,0,150,map).y<3905);
let beach=sand;
const route=[[1150,3824],[1010,3840],[862,3820],[748,3784],[650,3720],[502,3670],[350,3620],[192,3590]];
for(const [x,y] of [...route,...route.slice().reverse(),[1160,3788],[1182,3720]]){
  beach=resolve(beach.x,beach.y,x-beach.x,y-beach.y,map);
  assert.ok(Math.hypot(beach.x-x,beach.y-y)<1,JSON.stringify({x,y,beach}));
}
for(const [x,y] of [[350,3740],[720,3850],[928,3920],[1140,3910]])assert.ok(!canStand(x,y));
console.log('PASS west sand bay roundtrip and surf bounds');
assert.ok(resolve(sand.x,sand.y,22,-68,map).y<3722);
console.log('PASS yard posts, mailbox, planter and beach roundtrip to dry sand');

assert.equal(plots.length,72);
assert.equal(new Set(plots.map(p=>p.id)).size,72);
for(const p of plots){
  assert.equal(nearby(p.x,p.y)?.id,p.id);
  for(let dx=-18;dx<18;dx+=2)for(let dy=-18;dy<18;dy+=2){
    assert.ok(map.canStandWorld(p.x+dx,p.y+dy),`blocked plot ${p.id} at ${dx},${dy}`);
  }
  const end=resolve(1618,p.y,p.x-1618,0,map);
  assert.ok(Math.hypot(end.x-p.x,end.y-p.y)<1,p.id);
}
for(const b of farmBases){
  assert.equal(map.canStandWorld(b.x,b.y-4),false);
  assert.ok(map.canStandWorld(b.x,b.y+18));
  assert.equal(nearby(b.x,b.y+18)?.id,b.id);
}
console.log('PASS 72 reachable plots, tree, forage and refill footprints');

assert.ok(Math.abs(resolve(1320,3186,142,0,map).x-1462)<0.001);
console.log('PASS clear road south of workshop');


eastCheck(resolve,map,canStand);
southCheck(resolve,map,canStand);
