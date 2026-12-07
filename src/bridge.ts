/**
 * 极简事件总线：core / game / ui 三层只通过它说话。
 * 加新系统时，在这里登记一个事件即可，不用互相 import。
 */
type Events = {
  toast: { text: string; tone?: 'info' | 'good' | 'warn' };
  prompt: { text: string | null };
  hud: { reason: string };
  interact: { station: string };
  'exit-to-title': { reason: string };
};

type Handler<K extends keyof Events> = (payload: Events[K]) => void;

const handlers: { [K in keyof Events]?: Set<Handler<K>> } = {};

export function on<K extends keyof Events>(key: K, handler: Handler<K>): () => void {
  const set = (handlers[key] ??= new Set<Handler<K>>());
  set.add(handler);
  return () => set.delete(handler);
}

export function emit<K extends keyof Events>(key: K, payload: Events[K]): void {
  const set = handlers[key];
  if (!set) return;
  for (const handler of set) handler(payload);
}

export function clearAllHandlers(): void {
  for (const key of Object.keys(handlers)) {
    delete handlers[key as keyof Events];
  }
}
