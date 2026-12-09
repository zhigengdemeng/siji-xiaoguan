/**
 * 极简事件总线：core / game / ui 三层只通过它说话。
 * 加新系统时，在这里登记一个事件即可，不用互相 import。
 */
type Events = {
  toast: { text: string; tone?: 'info' | 'good' | 'warn' };
  prompt: { text: string | null };
  hud: { reason: string };
  interact: { station: string };
  dialogue: {
    lines: Array<{ speaker: string; text: string }>;
    flag?: string;
    after?: { kind: 'shop'; id: string };
  };
  shop: { id: string; first?: boolean };
  inventory: { reason: string };
  'exit-to-title': { reason: string };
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
