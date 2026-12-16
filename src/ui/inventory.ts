import { openGamePanel } from './gamePanel';
import { bindPantry, pantry } from './pantry';

export function openInventory(parent: HTMLElement): void {
  const panel = openGamePanel(parent, '材料袋', 'KeyI');
  if (!panel) return;
  panel.body.parentElement!.classList.add('pantry-panel');
  panel.body.innerHTML = pantry();
  bindPantry(panel.body);
}
