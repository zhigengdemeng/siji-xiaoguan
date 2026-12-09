/**
 * 界面是否正在"占着"输入。
 * 弹出对话框 / 商店面板时把它锁上，场景就停止移动和交互，
 * 免得玩家一边看对话一边把人走丢了。
 */
let locked = false;

export function setLocked(next: boolean): void {
  locked = next;
}

export function isLocked(): boolean {
  return locked;
}
