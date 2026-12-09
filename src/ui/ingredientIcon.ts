const icons: Record<string, string> = {
  carrot: '🥕', potato: '🥔', apple: '🍎', berry: '🫐',
  flour: '🌾', egg: '🥚', milk: '🥛', mushroom: '🍄',
};

export function ingredientIcon(id: string): string {
  return icons[id] ?? '◇';
}
