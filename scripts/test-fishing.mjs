import {build} from 'esbuild';
import assert from 'node:assert/strict';

const bundle=await build({entryPoints:['src/core/fishing.ts'],bundle:true,write:false,format:'esm'});
const {favorite,BAITS,FLOATS,restoreAngling,RODS,FISH,newFight,reel,landFish,chooseFish,totalCaught}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
for(const season of ['spring','summer','autumn','winter']){
  for(const bank of [0,1,2]){
    const pool=new Set();
    for(let i=0;i<1000;i++)pool.add(chooseFish(bank,season,0,i/1000));
    assert.equal(pool.size,15);
    for(const f of pool)assert.equal(f.bank,bank);
  }
}
console.log('PASS all three waters, all 45 species available in each season');
for(const float of FLOATS.keys())for(const rod of RODS.keys())for(const fish of FISH)for(const fps of [20,60]){
  for(const play of ['hold','release','follow']){
    const s=newFight();
    while(s.time<24&&s.progress>0&&s.progress<1){
      reel(s,fish,rod,play==='hold'||(play==='follow'&&s.fish>s.zone),1/fps,float);
    }
    assert.equal(s.progress>=1,play==='follow',[float,rod,fish.name,fps,play].join(' '));
  }
}
console.log('PASS 8640 fights: tracking wins, constant hold or release loses');
const state={day:1,season:'spring',gold:0,fishSales:{day:1,season:'spring',sold:['银鲫']}};
for(let i=0;i<5;i++){
  const catchInfo=landFish(state,FISH[4],i===0?.999:0);
  assert.equal(catchInfo.price,0);
  assert.equal(catchInfo.unlocked,[undefined,BAITS[2],FLOATS[2],BAITS[3],RODS[2]][i]);
}
assert.equal(totalCaught(state.angling),5);
assert.equal(state.angling.records.moon.best,112);
assert.equal(landFish(state,FISH[9]).price,25);
state.day++;
assert.equal(landFish(state,FISH[4]).price,25);
console.log('PASS legacy sales, release, personal best, unlock and next day');

assert.deepEqual(restoreAngling({rod:45}),{rod:0,records:{}});
assert.deepEqual(restoreAngling({rod:2,records:{moon:{count:'5',best:90}}}),{rod:0,records:{}});
assert.deepEqual(restoreAngling(state.angling),state.angling);
console.log('PASS invalid records and rod fallback');

assert.equal(new Set(FISH.map(f=>f.id)).size,45);
for(const f of FISH)assert.ok(BAITS[favorite(f)]);
for(const bank of [0,1,2])for(const bait of BAITS.keys()){
  const hits=b=>Array.from({length:1000},(_,i)=>chooseFish(bank,'summer',0,i/1000,b)).filter(f=>favorite(f)===bait).length;
  assert.ok(hits(bait)>hits((bait+1)%BAITS.length));
}
console.log('PASS 45 unique IDs and bait preference at all three waters');
