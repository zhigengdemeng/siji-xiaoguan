import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {build} from 'esbuild';

const file=resolve(process.argv[2]??'src/town/townMap.json');
const map=JSON.parse(readFileSync(file,'utf8'));
const tiles=map.tilesets[0].tiles;
for(const a of [...map.layers.filter(l=>l.type==='imagelayer'),...tiles])
  assert.ok(existsSync(resolve(dirname(file),a.image)),a.image);
const {outputFiles}=await build({
  stdin:{contents:`export * from './src/town/tiledWorld';
    export * from './src/town/bridgeDeck';
    export * from './src/town/tiledPlaces';
    export * from './src/town/farmLayout';
    export * from './src/town/nativeTownCollision';`,resolveDir:process.cwd()},
  bundle:true,write:false,format:'cjs',platform:'node',
  plugins:[{name:'map',setup(b){b.onLoad({filter:/townMap\.json$/},()=>({contents:'export default injectedMap',loader:'js'}))}}]
});
const run=new Function('module','exports','injectedMap',outputFiles[0].text);
function load(m){
  const mod={exports:{}};
  run(mod,mod.exports,m);
  return {...mod.exports,collision:mod.exports.makeNativeTownCollision()};
}
const orig=load(map);
assert.equal(orig.surfaces.length,12);
assert.equal(orig.layers.length,268);
assert.equal(orig.plots.length,72);
console.log('PASS',map.layers.length,'layers,',tiles.length,'tiles,',orig.collision.entries.length,'collision entities');
const draft=structuredClone(map);
const layer=name=>draft.layers.find(l=>l.name===name).objects;
const find=name=>draft.layers.flatMap(l=>l.objects??[]).find(o=>o.name===name);
const cart=find('catalog-northCart');
cart.x+=40;cart.name='test-cart';
const tree='tree-1106-75';
find(tree).x+=5;
const can='catalog-farm-watering-can';
layer('装饰').push({...find(can),x:find(can).x+30,id:draft.nextobjectid++});
layer('附加碰撞').push({id:draft.nextobjectid++,x:1240,y:1235,width:10,height:10});
layer('西坡农田')[0].x+=18;
layer('居民站位')[0].y+=4;
layer('钓点')[0].x+=4;
layer('桥面通行线').find(o=>o.name==='north').y+=2;
const after=load(draft);
assert.equal(after.deckY(3990,1928),1932);
assert.equal(after.collision.hit(3320,2354)?.entity.id,'test-cart');
assert.ok(after.collision.hit(2484,2476)?.entity.id.startsWith('wall-'));
const dx=(id)=>after.collision.get(id).bounds.x-orig.collision.get(id).bounds.x;
assert.equal(dx(tree),10);
for(const id of [tree,tree+'-shadow'])assert.equal(after.layers.find(a=>a.id===id).x-orig.layers.find(a=>a.id===id).x,5);
const copy=after.layers.find(a=>a.id.startsWith(can+'@'));
assert.equal(after.toolScale(after.prefab(copy.id)),.375);
assert.equal(after.collision.get(copy.id).bounds.x-after.collision.get(can).bounds.x,60);
assert.equal(after.plots[0].id,orig.plots[0].id);
assert.equal(after.plots[0].x-orig.plots[0].x,36);
const npc='feet-'+layer('居民站位')[0].name;
assert.equal(after.collision.get(npc).bounds.y-orig.collision.get(npc).bounds.y,8);
assert.equal(after.FISHING_SPOTS[0].water-orig.FISHING_SPOTS[0].water,8);
console.log('PASS cart, cloned can, tree + shadow, walls, plots, NPC, bridge and fishing');
const port=find('port_03');
layer('固定前景').splice(layer('固定前景').indexOf(port),1);
layer('街区底板').push(port);
assert.throws(()=>load(draft),/固定地标不能换层/);
Object.assign(port,{gid:cart.gid,width:cart.width,height:cart.height});
assert.throws(()=>load(draft),/缺失固定地标/);
console.log('PASS reject wrong layer and substituted landmark');
