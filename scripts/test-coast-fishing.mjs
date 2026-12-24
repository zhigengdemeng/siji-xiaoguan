import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({
  entryPoints:['src/game/castWater.ts'],bundle:true,format:'esm',write:false,platform:'node'
});
const {castFrom}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
const water=(x,y)=>x>4000&&x<4200&&y>1420&&y<2700;
for(const [x,y,direction,bank] of [
  [3990,2260,'down',0],[4180,1500,'up',1],
  [3900,2090,'right',0],[4270,1680,'left',1],
]){
  const spot=castFrom(x,y,direction,water);
  assert.equal(spot?.bank,bank);
  assert.ok(water(spot.water,spot.waterY));
  assert.equal(Math.sign(spot.water-x),x<4000?1:-1);
}
assert.equal(castFrom(3760,2010,'right',water),undefined);
assert.equal(castFrom(3480,2270,'down',(u,v)=>Math.hypot(u-3480,v-2360)<8),undefined);
console.log('PASS legacy banks, both river edges, inland and isolated pools');
for(const [x,y,direction,shore,sign] of [
  [935,3830,'down',3912,1],[4640,3280,'down',3406,1],
  [3700,3790,'down',3890,1],[3340,3780,'up',3698,-1]
]){
  const wet=(_,v)=>(v-shore)*sign>0&&v<3956;
  const spot=castFrom(x,y,direction,wet);
  assert.equal(spot?.bank,2);
  assert.ok(wet(spot.water,spot.waterY));
  assert.equal(Math.sign(spot.waterY-y),sign);
}
assert.equal(castFrom(4620,3180,'down',(_,v)=>v>3406),undefined);
console.log('PASS beach, vertical casting, both quays and dry deck');
