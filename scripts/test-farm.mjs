import { build } from 'esbuild';
import assert from 'node:assert/strict';

const bundle = await build({
  stdin: {
    contents: ['farm','state','inventory','time'].map(name => `export * from './src/core/${name}';`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm',
});
const { care, careHint, fieldPlan, craft, act, farm, ready, nextDay, createState, setState, loadSave, getState, countOf } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
setState(createState({ name: '测试', gender: 'none', skillId: '' }));
assert.equal(loadSave().farm, undefined);
setState(loadSave());
const day=()=>nextDay(getState());
const carrots=countOf('carrot'), potatoes=countOf('potato');
craft('planter');
assert.ok(!farm().planter);
act('100,0');
day();
assert.equal(farm().plots['103,0'].age,0);
act('seed');
act('100,1');
act('100,0');
assert.equal(farm().water,3);
setState(loadSave());
assert.equal(farm().seed,'potato');
day();
assert.ok(ready('103,0')&&!ready('103,1'));
act('100,0');
assert.equal(countOf('carrot'),carrots+8);
assert.equal(farm().plots['103,1'].age,1);
act('100,1');
day();
act('100,1');
assert.equal(countOf('potato'),potatoes+8);
assert.equal(loadSave().farm.plots['103,1'].crop,null);
console.log('PASS legacy save, dry soil, row sowing, mixed bonus, protected seedlings and inventory');
act('seed');
assert.equal(farm().seed,'berry');
act('seed');
act('100,0');
farm().water=0;
act('100,0');
assert.equal(farm().plots['100,0'].wet,false);
act('well');
act('100,0');
assert.equal(farm().water,3);
day();
act('100,0');
assert.equal(countOf('carrot'),carrots+12);
console.log('PASS empty can, refill, replant and same-crop yield');
act('tree'); act('tree');
assert.equal(farm().wood, 0);
setState(loadSave());
act('tree'); act('tree');
assert.equal(farm().wood, 3);
assert.equal(farm().hits, 3);
for (const season of ['spring','summer','autumn','winter']) {
  getState().season = season;
  const id = ['spring','summer'].includes(season) ? 'berry' : 'mushroom';
  const before = countOf(id);
  act('gather');
  setState(loadSave());
  act('gather');
  assert.equal(countOf(id), before + 1);
  day();
  assert.equal(farm().picked, false);
  assert.equal(farm().hits, 0);
}
console.log('PASS three chops, stump regrowth, seasonal forage and daily refresh');

craft('upgraded');
assert.equal(farm().wood,0);
assert.equal(farm().water,8);
setState(loadSave());
act('well');
assert.equal(farm().water,8);
console.log('PASS crafted water upgrade and save');

act('tree');act('tree');act('tree');
craft('planter');craft('planter');
assert.equal(farm().wood,1);
craft('sickle');
setState(loadSave());
assert.ok(farm().planter&&farm().sickle&&farm().wood===0);
act('100,0');act('100,0');
assert.equal(farm().water,7);
assert.equal(farm().plots['103,1'].crop,'potato');
assert.equal(farm().plots['103,0'].crop,'carrot');
day();
act('100,0');
assert.equal(farm().plots['103,1'].age,1);
assert.equal(farm().plots['103,0'].crop,null);
for(const id of ['200,0','200,1'])for(let i=0;i<3;i++)farm().plots[(200+i)+id.slice(3)]={crop:'carrot',age:1,wet:false};
// Isolate the six-plant sickle yield from accumulated mastery.
getState().mastery={...getState().mastery,growing:0};
const before=countOf('carrot');
act('200,0');
assert.equal(countOf('carrot'),before+6);
console.log('PASS crafting cost, duplicate protection, reload, mixed planter and full-bed sickle');


setState(createState({name:'精养',gender:'none',skillId:''}));
const start=countOf('carrot');
assert.match(careHint('100,0'),/单播/);
assert.equal(fieldPlan('100,0'),fieldPlan('100,0'));
care('100,0');
assert.match(care('100,0'),/浇水/);
act('100,0');
assert.match(careHint('100,0'),/精养/);
care('100,0');
setState(loadSave());
assert.match(care('101,0'),/明日/);
assert.equal(farm().plots['101,0'].tended,undefined);
day();
assert.equal(farm().plots['100,0'].giant,true);
assert.match(careHint('100,0'),/巨型/);
const rowSize=fieldPlan('100,0').cells.length;
assert.match(act('100,0'),/巨型奖励/);
assert.equal(countOf('carrot'),start+rowSize+5);
console.log('PASS single crop, focus lock across reload, giant harvest and cached plan');

setState(createState({name:'浆果',gender:'none',skillId:''}));
act('seed');act('seed');
farm().planter=true;
act('100,0');
assert.equal(farm().plots['103,1'].crop,'carrot');
assert.equal(farm().plots['103,0'].crop,'berry');
const berries=countOf('berry');
for(let i=0;i<3;i++){
  act('100,0');
  setState(loadSave());
  day();
}
assert.ok(ready('100,0'));
assert.match(act('100,0'),/二采/);
assert.equal(farm().plots['100,0'].regrowing,true);
assert.ok(!ready('100,0'));
act('100,0');
setState(loadSave());
day();
assert.ok(ready('100,0'));
act('100,0');
assert.equal(farm().plots['100,0'].crop,null);
assert.equal(countOf('berry'),berries+rowSize*6);
console.log('PASS berry mixed planter, 3-day growth, 1-day second harvest and final clearance');


setState(createState({name:'断开',gender:'none',skillId:''}));
for(const id of ['100,0','101,0','102,1','103,1'])farm().plots[id]={crop:'carrot',age:0,wet:true};
assert.match(care('100,0'),/相连/);
assert.equal(farm().careDay,undefined);
care('102,0');
assert.equal(farm().plots['100,0'].wet,true);
assert.match(care('100,0'),/重点照料/);
assert.equal(farm().plots['100,0'].tended,true);
console.log('PASS diagonals excluded, connected care and existing wet seedlings preserved');
