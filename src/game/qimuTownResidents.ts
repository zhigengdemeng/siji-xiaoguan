import type Phaser from 'phaser';
import type {PreciseCollision} from '../town/preciseCatalogMask';
import {createTownLife} from '../town/townLife';
import {createLook,preloadLook} from './townLook';

export const preloadQimuTownResidents=preloadLook;

export function mountQimuTownResidents(scene:Phaser.Scene,world:PreciseCollision){
  const life=createTownLife(world);
  const actors=life.people.map((p,i)=>createLook(scene,p.id,i,p.x,p.y));
  let enabled=true;
  return {
    nearby:life.nearby,
    setEnabled(on:boolean){enabled=on},
    update(delta:number,minutes:number,x:number,y:number){
      life.tick(delta,minutes,x,y);
      life.people.forEach((p,i)=>{
        const action=p.moving?'赶路':p.stops[p.target].action;
        actors[i].update(p.x,p.y,enabled?delta:0,action);
      });
    }
  };
}
