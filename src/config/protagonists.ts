import maleUrl from '../../assets/protagonists/male-runtime.png';
import femaleUrl from '../../assets/protagonists/female-runtime.png';
import type { Gender } from '../core/state';
import type { MotionArt } from '../game/actorMotion';

const proportions = { frameSize: 64, scale: 1.125 }; // 约 61 游戏像素高，与米娅相近
const male: MotionArt = { id: 'male', url: maleUrl, ...proportions };
const female: MotionArt = { id: 'female', url: femaleUrl, ...proportions };

export function protagonistArt(gender: Gender): MotionArt {
  return gender === 'male' ? male : female;
}
