import { TABLES } from '../config/restaurantLayout';
import type Phaser from 'phaser';

// Plants painted into interior-v2, outside the foreground cutouts.
const plants = () => [
  { x: 1571, y: 236, width: 132, height: 66 },
  { x: 1637, y: 763, width: 113, height: 112 },
  ...TABLES.flatMap(t => 'style' in t && t.style !== 'winter' ? [{ x: t.x - 39, y: t.y - 95, width: 78, height: 57 }] : []),
];
const padding = 4;
const steps = 32;

function plantFrames(scene: Phaser.Scene, key: string, plant: ReturnType<typeof plants>[number]) {
  if (scene.textures.exists(key)) return;
  const width = plant.width + 2 * padding;
  const height = plant.height;
  const texture = scene.textures.createCanvas(key, width * 6, height * 6);
  if (!texture) return;
  const source = scene.textures.get('restaurant-interior').getSourceImage() as HTMLImageElement;
  const ctx = texture.getContext();
  ctx.drawImage(source, plant.x - padding, plant.y, width, height, 0, 0, width, height);
  const original = ctx.getImageData(0, 0, width, height).data;
  const frame = ctx.createImageData(width, height);
  // Bake subpixel samples once. Both sides taper into the static wall.
  for (let index = 0; index <= steps; index++) {
    const bend = 4 * (index * 2 / steps - 1);
    frame.data.set(original);
    for (let y = 0; y < height; y++) {
      const amount = bend * (1 - y / (height - 1)) ** 2 * Math.min(1, y / padding);
      for (let x = padding; x < width - padding; x++) {
        const sample = x + amount * Math.min(1, (x - padding) / 8, (width - padding - x) / 8);
        const start = Math.floor(sample);
        const mix = sample - start;
        for (let channel = 0; channel < 3; channel++) {
          const offset = (y * width + start) * 4 + channel;
          frame.data[(y * width + x) * 4 + channel] =
            original[offset] * (1 - mix) + original[offset + 4] * mix;
        }
      }
    }
    const left = index % 6 * width;
    const top = Math.floor(index / 6) * height;
    ctx.putImageData(frame, left, top);
    texture.add(index, 0, left, top, width, height);
  }
  texture.refresh();
}

export function addPlantBreeze(scene: Phaser.Scene, room: Phaser.GameObjects.Image) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const origin = room.getTopLeft();
  plants().forEach((plant, index) => {
    const key = `plant-breeze-${index}`;
    plantFrames(scene, key, plant);
    if (!scene.textures.exists(key)) return;
    const art = scene.add.image(origin.x + (plant.x - padding) * room.scaleX,
      origin.y + plant.y * room.scaleY, key, 0);
    art.setOrigin(0).setScale(room.scaleX, room.scaleY).setDepth(-0.5);
    scene.tweens.addCounter({
      from: 0, to: steps, duration: reduced ? 3200 : 2400, ease: 'Sine.easeInOut', yoyo: true, repeat: -1,
      delay: index * 350,
      onUpdate: tween => art.setFrame(Math.round(tween.getValue() ?? 0)),
    });
  });
}
