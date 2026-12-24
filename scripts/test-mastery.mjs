import { build } from 'esbuild';
import assert from 'node:assert/strict';

const bundle = await build({
  stdin: {
    contents: ['farm','state','inventory','mastery','fishing'].map(name => `export * from './src/core/${name}';`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm',
});
const { zoneWidth, rank, experience, purchase, act, farm, landFish, FISH, persist, createState, setState, loadSave, getState, countOf } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };

for(const skillId of ['hands','eye','green','ledger','woodcraft','angler']){
  const state=createState({name:'阿柚',gender:'female',skillId,starterRod:1});
  setState(state);
  assert.equal(loadSave().angling.rod,1);
  const berries=countOf('berry'), mushrooms=countOf('mushroom');
  act('gather');act('gather');
  assert.equal(countOf('berry')-berries,skillId==='hands'?2:1);
  assert.equal(countOf('mushroom')-mushrooms,Number(skillId==='eye'));
  assert.equal(experience(state,'gathering'),1);
  state.mastery={growing:9,gathering:10,trade:10};
  assert.equal(purchase(state,100),skillId==='ledger'?89:99);
  for(let i=0;i<4;i++)act('tree');
  assert.equal(farm().wood,skillId==="woodcraft"?6:4);
  for(let n=10;n<=20;n++){
    const start=countOf('carrot');
    farm().plots['100,0']={crop:'carrot',age:1,wet:false};
    act('100,0');
    assert.equal(countOf('carrot')-start,1+Number(n===20)+Number(skillId==='green'&&n%4===0));
  }
  assert.equal(rank(state,'growing'),1);
  const fish=FISH.find(f=>f.bank===2&&f.rarity===0);
  for(let n=1;n<=10;n++){
    state.day=n;
    assert.equal(landFish(state,fish).price,6+Number(n===10)+(skillId==='hands'?2:0));
  }
  assert.equal(landFish(state,fish).price,0);
  persist();
  assert.equal(rank(loadSave(),'fishing'),1);
  assert.equal(experience(loadSave(),'growing'),20);
}
assert.ok(Math.abs(zoneWidth(1,2,true)-zoneWidth(1,2)-.04)<1e-6);
console.log('PASS starter rod, forage, wood, crop thresholds, discounts, sea payouts and reload');
