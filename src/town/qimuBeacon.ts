import { MAP_SCALE } from './catalogTownRoutes';

/** An existing dry area on the east coast; never change the island, water or walking map for this view. */
export const BEACON_VIEW={id:'beacon-view',name:'东岸灯塔眺望点',x:1348*MAP_SCALE,y:658*MAP_SCALE,radius:10*MAP_SCALE,exitRadius:14*MAP_SCALE,
  centerX:5480,centerY:3145,zoom:.43};
export function atBeaconView(x:number,y:number,r=BEACON_VIEW.radius):boolean {
  return Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x-BEACON_VIEW.x,y-BEACON_VIEW.y)<=r;
}
