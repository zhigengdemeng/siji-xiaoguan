import type { GameState } from './state';

export const tracks = [
  ['cooking','掌勺','每道手作菜小费 +1','egg'],
  ['growing','耕种','每收 10 株多得 1 份','carrot'],
  ['gathering','山野','每棵树多得 1 木材','axe'],
  ['fishing','垂钓','每笔鱼获收购价 +1','rod'],
  ['trade','经营','杂货铺采购再省 1%','apple'],
] as const;
export type Track = typeof tracks[number][0];
export const thresholds = [0,10,25,50,90,150];
export function experience(state:GameState,id:Track){
  if(id==='fishing')return Object.values(state.angling?.records??{}).reduce((n,r)=>n+r.count,0);
  const value=state.mastery?.[id]??0;
  return Number.isSafeInteger(value)&&value>0?value:0;
}
export function rank(state:GameState,id:Track){
  return thresholds.filter(n=>experience(state,id)>=n).length-1;
}
export function gain(state:GameState,id:Exclude<Track,'fishing'>){
  (state.mastery??={})[id]=experience(state,id)+1;
}
export function discount(state:GameState){
  return rank(state,'trade')+(state.profile?.skillId==='ledger'?10:0);
}
export function purchase(state:GameState,subtotal:number){
  return Math.round(subtotal*(100-discount(state))/100);
}
