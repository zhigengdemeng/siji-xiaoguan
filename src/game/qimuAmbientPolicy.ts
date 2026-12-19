import type Phaser from 'phaser';

export type QimuAmbientKind = 'water'|'plants'|'idle';
export type QimuAmbientController = { setEnabled(enabled:boolean):void };
type Controllers = Partial<Record<QimuAmbientKind,QimuAmbientController>>;

/** Only the new outdoor effects opt into this switch. The original movie, animals and player input don't change. */
export function outdoorAmbientFlags(query=typeof window==='undefined'?'':window.location.search,
    reduce=typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const p=new URLSearchParams(query);
  const allow=!reduce&&p.get('motion')!=='off';
  return {water:p.get('motion')!=='off'&&(p.get('water')==='on'||(allow&&!['off','0','false'].includes(p.get('water')??''))),plants:allow&&p.get('plants')!=='off',idle:allow&&p.get('idle')!=='off'};
}
export function configureOutdoorAmbient(scene:Phaser.Scene, effects:Controllers):void {
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>{
    const allowed=outdoorAmbientFlags(window.location.search,media.matches);
    for(const effect of ['water','plants','idle'] as const)effects[effect]?.setEnabled(allowed[effect]);
  };
  sync();
  media.addEventListener?.('change',sync);
  scene.events.once('shutdown',()=>media.removeEventListener?.('change',sync));
}
