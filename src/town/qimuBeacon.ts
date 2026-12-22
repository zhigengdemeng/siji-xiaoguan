import { townPlace } from './tiledPlaces';

const beacon=townPlace('lookout','beacon-view');
export const BEACON_VIEW={...beacon.position,radius:beacon.number('radius')*2,exitRadius:beacon.number('exitRadius')*2,
  centerX:beacon.number('centerX')*2,centerY:beacon.number('centerY')*2,zoom:beacon.number('zoom')};
export function atBeaconView(x:number,y:number,r=BEACON_VIEW.radius):boolean {
  return Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x-BEACON_VIEW.x,y-BEACON_VIEW.y)<=r;
}
