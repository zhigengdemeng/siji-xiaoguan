import Phaser from 'phaser';

type Box = { x: number; y: number; width: number; height: number };

type CharacterLayer = Box & {
  id: string;
  frame?: Box;
  file?: string;
  visible?: boolean;
};

type CharacterArt = {
  id: string;
  atlas: string;
  layers: CharacterLayer[];
};

const images = import.meta.glob<string>('../../assets/characters/**/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

export function preloadCharacterArt(scene: Phaser.Scene, art: CharacterArt): void {
  const files = new Set(art.layers.filter((layer) => layer.visible !== false).map((layer) => layer.file ?? art.atlas));
  for (const file of files) {
    const key = `character-art:${file}`;
    if (scene.textures.exists(key)) continue;
    const url = images[`../../assets/characters/${file}`];
    if (!url) throw new Error(`找不到角色素材：${file}`);
    scene.load.image(key, url);
  }
}

/** 以脚底为原点；配置顺序决定叠放关系，后写的盖在上面。 */
export function addCharacterArt(scene: Phaser.Scene, art: CharacterArt, x: number, feetY: number): Phaser.GameObjects.Container {
  const actor = scene.add.container(x, feetY).setName(`character:${art.id}`).setDepth(feetY);
  for (const layer of art.layers) {
    if (layer.visible === false) continue;
    const key = `character-art:${layer.file ?? art.atlas}`;
    const texture = scene.textures.get(key);
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    let frame: string | undefined;
    if (!layer.file && layer.frame) {
      const crop = layer.frame;
      frame = `${art.id}:${layer.id}`;
      if (!texture.has(frame)) texture.add(frame, 0, crop.x, crop.y, crop.width, crop.height);
    }
    const part = scene.add.image(layer.x, layer.y, key, frame)
      .setName(layer.id)
      .setOrigin(0)
      .setDisplaySize(layer.width, layer.height);
    actor.add(part);
  }
  return actor;
}

export class LayeredIdle {
  private elapsed = 900;

  constructor(private readonly actor: Phaser.GameObjects.Container) {}

  update(delta: number): void {
    this.elapsed = (this.elapsed + delta) % 3800;
    const breath = (1 - Math.cos(this.elapsed / 3800 * Math.PI * 2)) / 2;
    // The feet anchor the whole sprite so clothing and accessories stay together.
    this.actor.setScale(1, 1 - breath * 0.008);
  }
}
