/**
 * 极简事件总线：core / game / ui 三层只通过它说话。
 * 加新系统时，在这里登记一个事件即可，不用互相 import。
 */
import type { BusinessReminder } from './core/preferences';

export type PlayArea = 'restaurant' | 'plaza';
export type DialogueAnchor = { x: number; y: number };

export interface MapRect { x: number; y: number; width: number; height: number }
export interface MapLandmark {
  id: string;
  label: string;
  rect: MapRect;
}

type Events = {
  casting: { active:boolean };
  toast: { text: string; tone?: 'info' | 'good' | 'warn' };
  'business-reminder': { kind: BusinessReminder; text: string; tone?: 'info' | 'good' | 'warn' };
  prompt: { text: string | null };
  hud: { reason: string };
  position: { area: PlayArea; x: number; y: number };
  'scene-map': { area: PlayArea; landmarks: MapLandmark[]; bounds?: MapRect; preview?: string };
  interact: { station: string };
  dialogue: {
    lines: Array<{ speaker: string; text: string; residentId?: string }>;
    flag?: string;
    anchors?: Record<string, DialogueAnchor>;
    after?: { kind: 'shop'; id: string };
  };
  shop: { id: string; first?: boolean };
  inventory: { reason: string };
  'shift-ended': undefined;
};

type Handler<K extends keyof Events> = (payload: Events[K]) => void;
type UntypedHandler = (payload: unknown) => void;

const handlers = new Map<keyof Events, Set<UntypedHandler>>();

export function on<K extends keyof Events>(key: K, handler: Handler<K>): () => void {
  let set = handlers.get(key);
  if (!set) {
    set = new Set<UntypedHandler>();
    handlers.set(key, set);
  }
  const wrapped = handler as UntypedHandler;
  set.add(wrapped);
  return () => {
    set.delete(wrapped);
  };
}

export function emit<K extends keyof Events>(key: K, payload: Events[K]): void {
  const set = handlers.get(key);
  if (!set) return;
  for (const handler of set) handler(payload);
}

export function clearAllHandlers(): void {
  handlers.clear();
}
