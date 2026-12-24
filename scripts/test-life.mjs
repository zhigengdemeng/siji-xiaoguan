import residents from '../src/data/residents.json' with {type:'json'};
import assert from 'node:assert/strict';
import {build} from 'esbuild';
let mod={exports:{}};
new Function('module','exports',(await build({stdin:{contents:"export * from './src/town/townLife';export * from './src/town/tiledPlaces'; export * from './src/town/qimuTownServices';export * from './src/town/nativeTownCollision';export * from './src/town/catalogTownRoutes'",resolveDir:process.cwd()},bundle:true,format:'cjs',platform:'node',write:false})).outputFiles[0].text)(mod,mod.exports);
const {canStand,makeNativeTownCollision}=mod.exports;

for(const hour of [8,14]){
  const world=makeNativeTownCollision();
  const life=mod.exports.createTownLife(world);
  assert.deepEqual(life.people.map(p=>p.id).sort(),residents.map(p=>p.id).sort());
  const origins=life.people.map(p=>[p.x,p.y]);
  const seen=life.people.map(()=>new Set());
  for(let frame=0;frame<1400;frame++){
    life.tick(50,hour*60,0,0);
    life.people.forEach((p,i)=>{
      if(!p.moving)seen[i].add(p.index);
      assert.ok(canStand(p.x,p.y),p.id);
      assert.equal(world.hit(p.x,p.y)?.entity.id,'feet-'+p.id,p.id);
      assert.equal(world.hit(p.x,p.y,p.x,p.y,'feet-'+p.id),undefined,p.id);
      if(Math.hypot(p.x-origins[i][0],p.y-origins[i][1])>32)
        assert.notEqual(world.hit(...origins[i])?.entity.id,'feet-'+p.id);
    });
  }
  life.people.forEach((p,i)=>assert.equal(seen[i].size,3,p.id));
  for(let frame=0;frame<500;frame++)life.tick(50,1250,0,0);
  life.people.forEach((p,i)=>assert.deepEqual([p.x,p.y],origins[i],p.id));
  console.log('PASS',hour,life.people.length,'residents,',life.people.length*3,'stops, live footprints, evening return');
}
