import Phaser from 'phaser';

type Point = readonly [number, number];

/** 将平铺底图中指定的轮廓抬到前景，保留原像素和透明边界。 */
export function foregroundTexture(
  scene: Phaser.Scene, source: string, key: string, size: { width: number; height: number }, outline: readonly Point[],
) {
  const left = Math.min(...outline.map(([x]) => x));
  const top = Math.min(...outline.map(([, y]) => y));
  const width = Math.max(...outline.map(([x]) => x)) - left;
  const height = Math.max(...outline.map(([, y]) => y)) - top;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, width, height);
    if (!texture) throw new Error(`无法创建前景：${key}`);
    const ctx = texture.getContext();
    ctx.save();
    ctx.beginPath();
    outline.forEach(([x, y], index) => index ? ctx.lineTo(x - left, y - top) : ctx.moveTo(x - left, y - top));
    ctx.closePath();
    ctx.clip();
    const image = scene.textures.get(source).getSourceImage() as HTMLImageElement;
    ctx.drawImage(image, -left, -top, size.width, size.height);
    ctx.restore();
    texture.refresh();
  }
  return { left, top, width, height };
}
