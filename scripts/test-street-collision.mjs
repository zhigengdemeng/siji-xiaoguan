import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{contents:`
    export {makeNativeTownCollision} from './src/town/nativeTownCollision';
    export {resolve,canStand} from './src/town/catalogTownRoutes';
  `,resolveDir:process.cwd()},
  bundle:true,write:false,format:'cjs',platform:'node'
});
const mod={exports:{}};
new Function('module','exports',outputFiles[0].text)(mod,mod.exports);
const {makeNativeTownCollision,resolve,canStand}=mod.exports;
const map=makeNativeTownCollision();
for(const [id,x,y] of [
  ['station-left-lamp',2417,974],['red-station-train',2598,1004],
  ['station-front-rail',2479,1136],['north-rail-east',2960,1132],
  ['northLandscape',3633,2250],['south-garden-border',2750,2734],
]){
  assert.equal(map.hit(x,y)?.entity.id,'catalog-'+id);
}
assert.ok(resolve(2650,1090,0,80,map).y<1125);
assert.ok(resolve(2500,1054,0,-125,map).y>=1012);
for(const x of [2760,2800,2840]){
  assert.ok(resolve(x,1080,0,130,map).y>=1209);
  assert.ok(resolve(x,1210,0,-130,map).y<=1081);
}
for(const {entity:{door,id}} of map.entries){
  if(!door)continue;
  assert.ok(canStand(door.x,door.y)&&map.canStandWorld(door.x,door.y),id);
  // 吊脚楼南边是悬崖，从西侧沿岸走到楼梯下再向北。
  const start=id==='port_03'?resolve(3990,3420,154,0,map):{x:door.x,y:door.y+24};
  const end=resolve(start.x,start.y,0,door.y-start.y,map);
  assert.ok(Math.hypot(end.x-door.x,end.y-door.y)<1,id+' approach');
}
console.log('PASS station train, lamp, railings, north shrubs, garden fence and clear doorways');
let p={x:3076,y:2232};
for(let i=0;i<42;i++){
  p=resolve(p.x,p.y,0,2,map);
  assert.ok(map.canStandWorld(p.x,p.y));
}
assert.ok(p.y>2290&&Math.abs(p.x-3076)<=17);
console.log('PASS head-on pedestrian bypass without entering occupied feet');
