/** 点到矩形的距离（点在矩形内则为 0），用来判断「站得够不够近」。 */
export function distanceToRect(
  px: number,
  py: number,
  rect: { x: number; y: number; width: number; height: number },
): number {
  const halfW = rect.width / 2;
  const halfH = rect.height / 2;
  const dx = Math.max(Math.abs(px - rect.x) - halfW, 0);
  const dy = Math.max(Math.abs(py - rect.y) - halfH, 0);
  return Math.hypot(dx, dy);
}
