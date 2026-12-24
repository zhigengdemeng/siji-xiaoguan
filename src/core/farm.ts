import { experience, gain, rank } from '../core/mastery';
import { plots } from '../town/farmLayout';
import { addItem, ingredientName } from './inventory';
import { getState, persist } from './state';

export const WATER_CAPACITY = 4;
export const GROW_DAYS = { carrot: 1, potato: 2, berry: 3 } as const;
type Crop = keyof typeof GROW_DAYS;
interface Plot {
  crop: Crop | null;
  age: number;
  wet: boolean;
  bonus?: boolean;
  tended?: boolean;
  giant?: boolean;
  regrowing?: boolean;
}

export interface Farm {
  plots: Record<string, Plot>;
  water: number;
  wood: number;
  upgraded?: boolean;
  planter?: boolean;
  sickle?: boolean;
  hits: number;
  picked: boolean;
  seed: Crop;
  careDay?: number;
}

export function farm(): Farm {
  return getState().farm ??= {
    plots: Object.fromEntries(plots.filter(p=>p.starter).map(p=>
      [p.id,{crop:p.starter as Crop,age:1,wet:false}])), water: WATER_CAPACITY, wood: 0, hits: 0, picked: false, seed: 'carrot',
  };
}

// 按 Tiled 地块预建索引，不在每帧扫描整个农场。
type Group={bed:typeof plots;row:typeof plots;around:typeof plots};
function indexPlots(){
  const groups=new Map<string,Group>();
  const beds=new Map<number,typeof plots>();
  const rows=new Map<string,typeof plots>();
  for(const cell of plots){
    const key=cell.bed+','+cell.row;
    const bed=beds.get(cell.bed)??[],row=rows.get(key)??[];
    bed.push(cell);
    row.push(cell);
    beds.set(cell.bed,bed);
    rows.set(key,row);
    groups.set(cell.id,{bed,row,around:[]});
  }
  for(const cell of plots){
    const {around,row}=groups.get(cell.id)!;
    const candidates=[row[cell.col-1],row[cell.col+1],
      rows.get(cell.bed+','+(cell.row-1))?.[cell.col],
      rows.get(cell.bed+','+(cell.row+1))?.[cell.col]];
    for(const neighbor of candidates)if(neighbor)around.push(neighbor);
  }
  return groups;
}
const groups=indexPlots();

function mature(plot?: Plot): boolean {
  return !!plot?.crop && plot.age >= GROW_DAYS[plot.crop];
}

export function ready(id: string): boolean {
  return mature(farm().plots[id]);
}

export function growFarm(f: Farm): void {
  cached=undefined;
  f.picked = false;
  if (f.hits >= 3) f.hits = 0;
  for (const [id, plot] of Object.entries(f.plots)) {
    if (!plot.wet || !plot.crop || mature(plot)) continue;
    plot.wet = false;
    plot.age++;
    // 成熟时确定混种奖励，避免收获顺序影响产量。
    if (mature(plot)) {
      if(plot.tended)plot.giant=true;
      plot.bonus = groups.get(id)?.around.some(p=>{
        const crop=f.plots[p.id]?.crop;
        return crop && crop!==plot.crop;
      });
    }
  }
}

export function act(id: string): string {
  const f = farm();
  const message = interact(f, id);
  cached=undefined;
  persist();
  return message;
}

function interact(f: Farm, id: string): string {
  switch (id) {
    case 'seed':
      f.seed = f.seed === 'carrot' ? 'potato' : f.seed==='potato'?'berry':'carrot';
      return `已选${ingredientName(f.seed)}种子，需浇水 ${GROW_DAYS[f.seed]} 天`+(f.seed==='berry'?' · 首收后再浇 1 天可二采':'');
    case 'well':
      f.water = f.upgraded?8:WATER_CAPACITY;
      return `水壶已装满 · ${f.water}/${f.upgraded?8:WATER_CAPACITY}`;
    case 'tree':
      if (f.hits >= 3) return '只剩树桩了，明天再来吧';
      if (++f.hits < 3) return `砍树 · ${f.hits}/3`;
      const wood=3+rank(getState(),'gathering')+(getState().profile?.skillId==='woodcraft'?2:0);
      f.wood += wood;
      gain(getState(),'gathering');
      return '木材 +'+wood+'，明天会长出新树';
    case 'gather': {
      if (f.picked) return '今天采过了，明天再来吧';
      const { season } = getState();
      const item = season === 'spring' || season === 'summer' ? 'berry' : 'mushroom';
      f.picked = true;
      const skill=getState().profile?.skillId, qty=skill==='hands'?2:1;
      const extra=item==='berry'?'mushroom':'berry';
      addItem(item,qty);
      if(skill==='eye')addItem(extra);
      gain(getState(),'gathering');
      return ingredientName(item)+' +'+qty+(skill==='eye'?' · '+ingredientName(extra)+' +1':'')+'，已放入背包';
    }
  }
  return tend(f,id);
}

export const recipes = [
  {id:'planter',name:'双槽播种器',cost:2,desc:'整田交替播种，混种可增产。'},
  {id:'sickle',name:'弯月镰刀',cost:1,desc:'一次收完整块田的成熟作物，幼苗留在地里。'},
  {id:'upgraded',name:'木制副桶',cost:3,desc:'水壶容量从 4 次升到 8 次，制作时装满。'}
] as const;

export function craft(id:typeof recipes[number]['id']){
  const recipe=recipes.find(r=>r.id===id)!;
  const f=farm();
  if(f[id])return '已经制作过了';
  if(f.wood<recipe.cost)return '木材不足，去农田东北边砍树吧';
  cached=undefined;
  f.wood-=recipe.cost;
  f[id]=true;
  if(id==='upgraded')f.water=8;
  persist();
  return recipe.name+'已装备';
}

// 只数同一块田中相连的同种作物，斜对角不算。
function family(f:Farm,id:string){
  const seen=new Set([id]);
  for(const cell of seen){
    for(const p of groups.get(cell)!.around){
      if(f.plots[p.id]?.crop===f.plots[id].crop)seen.add(p.id);
      if(seen.size>=4)return true;
    }
  }
  return false;
}

function focus(f:Farm,id:string,day:number){
  const p=f.plots[id];
  if(!p?.crop)return {kind:'plant',text:'F 整田单播'};
  if(mature(p))return {kind:'wait',text:p.giant?'巨型 +5':''};
  if(p.tended)return {kind:'wait',text:'已精养 · 成熟额外 +5'};
  if(f.careDay===day)return {kind:'wait',text:'明日可精养'};
  if(!p.wet)return {kind:'wait',text:'浇水后可精养'};
  if(!family(f,id))return {kind:'wait',text:'同种相连 4 株可精养'};
  return {kind:'care',text:'F 精养这株 · 每日 1 株'};
}

export function care(id:string):string{
  const group=groups.get(id);
  if(!group)return '这里不能耕种';
  const f=farm(),day=getState().day;
  const op=focus(f,id,day);
  if(op.kind==='wait')return op.text||'已成熟，按 E 收获';
  let message:string;
  if(op.kind==='plant'){
    const empty=group.bed.filter(p=>!f.plots[p.id]?.crop);
    for(const p of empty)f.plots[p.id]={crop:f.seed,age:0,wet:false};
    message=ingredientName(f.seed)+'单播 '+empty.length+' 株 · 浇水后按 F 精养';
  }else{
    f.plots[id].tended=true;
    f.careDay=day;
    message='已重点照料 · 成熟时长成巨型'+ingredientName(f.plots[id].crop!)+'，额外 +5';
  }
  cached=undefined;
  persist();
  return message;
}

function partner(crop:Crop){return crop==='carrot'?'potato':'carrot'}

function planFor(f:Farm,id:string,group:Group){
  const {bed,row}=group;
  const ripe=(f.sickle?bed:row).filter(p=>mature(f.plots[p.id]));
  const empty=(f.planter?bed:row).filter(p=>!f.plots[p.id]?.crop);
  const dry=bed.filter(p=>f.plots[p.id]?.crop&&!mature(f.plots[p.id])&&!f.plots[p.id].wet);
  if(ripe.length)return {kind:'harvest',cells:ripe,label:`E 收获 ${ripe.length} 株`};
  if(empty.length&&(!f.plots[id]?.crop||!dry.length)){
    const seed=ingredientName(f.seed);
    const label=f.planter?'整田混播 · '+seed+'＋'+ingredientName(partner(f.seed)):'整排播种 · '+seed;
    return {kind:'sow',cells:empty,label:'E '+label+' · Q 换种'};
  }
  if(dry.length)return {kind:'water',cells:dry,label:f.water?`E 浇整块田 · 水量 ${f.water}`:'去南边木桶装水'};
  const plant=f.plots[id];
  const label=plant?.crop
    ? ingredientName(plant.crop)+(plant.regrowing?'二茬':'')+' · 今日已浇 · '+(GROW_DAYS[plant.crop]-plant.age)+' 天后成熟'
    : '邻排种不同作物可增产';
  return {kind:'rest',cells:row,label};
}

// 同一站位下的提示与选区共用结果。变更、跨天或读档后重算。
let cached:{id:string;farm:Farm;day:number;plan:ReturnType<typeof planFor>;hint:string}|undefined;
function preview(id:string){
  const group=groups.get(id);
  if(!group)return;
  const f=farm(),day=getState().day;
  if(cached?.id!==id||cached.farm!==f||cached.day!==day){
    cached={id,farm:f,day,plan:planFor(f,id,group),hint:focus(f,id,day).text};
  }
  return cached;
}
export function fieldPlan(id:string){return preview(id)?.plan}
export function careHint(id:string){return preview(id)?.hint??''}

function tend(f:Farm,id:string){
  const group=groups.get(id);
  if(!group)return '这里不能耕种';
  const plan=planFor(f,id,group);
  const {cells,kind}=plan;
  if(kind==='sow'){
    for(const p of cells){
      const crop=f.planter&&p.row%2?partner(f.seed):f.seed;
      f.plots[p.id]={crop,age:0,wet:false};
    }
    return `已播种 ${cells.length} 株 · ${f.water?'按 E 浇整块田':'去木桶补水'}`;
  }
  if(kind==='water'){
    if(!f.water)return plan.label;
    f.water--;
    for(const p of cells)f.plots[p.id].wet=true;
    return `浇灌 ${cells.length} 株 · 水壶剩余 ${f.water} 次`;
  }
  if(kind==='harvest'){
    let bonus=0,giants=0,regrowing=0;
    const harvest={carrot:0,potato:0,berry:0};
    for(const p of cells){
      const plot=f.plots[p.id],crop=plot.crop!;
      bonus+=Number(!!plot.bonus);
      if(plot.giant)giants++;
      harvest[crop]+=(plot.giant?5:0)+(crop==='carrot'?1:2)+Number(!!plot.bonus);
      const state=getState(), n=experience(state,'growing')+1;
      if(n%10===0)harvest[crop]+=rank(state,'growing');
      if(n%4===0&&state.profile?.skillId==='green')harvest[crop]++;
      gain(state,'growing');
      if(crop==='berry'&&!plot.regrowing){
        regrowing++;
        f.plots[p.id]={crop,age:GROW_DAYS.berry-1,wet:false,regrowing:true};
      }else f.plots[p.id]={crop:null,age:0,wet:false};
    }
    const lines=[];
    for(const [crop,qty] of Object.entries(harvest))if(qty){
      addItem(crop,qty);
      lines.push(ingredientName(crop)+' +'+qty);
    }
    return lines.join(' · ')+(giants?'（巨型奖励 +'+giants*5+'）':'')+(bonus?'（含混种奖励 +'+bonus+'）':'')+(regrowing?' · 再浇 1 天可二采':'');
  }
  return plan.label;
}
