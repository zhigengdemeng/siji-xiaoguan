import { drawDiningTop } from './diningTop';
import { drawSeat, valance } from './seasonFurniture';
import type Phaser from 'phaser';
import { INTERIOR_SIZE, type RoomLayout, type ArtBox } from '../config/restaurantLayout';

// interior-v2 doubles as a sprite atlas. Composite once on room entry for
// the floor, foreground masks, wind samples and the minimap.
export function buildRestaurant(scene: Phaser.Scene, room: RoomLayout) {
  const key = 'restaurant-interior';
  for (const name of scene.textures.getTextureKeys()) {
    if (name === key || name.endsWith('-foreground') || name.startsWith('plant-breeze-')) scene.textures.remove(name);
  }
  const { width, height } = INTERIOR_SIZE;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) throw new Error('无法创建餐厅底图');
  drawRoom(scene, room, texture.getContext());
  texture.refresh();
}

export function drawRoom(scene: Phaser.Scene, room: RoomLayout, ctx: CanvasRenderingContext2D) {
  const { FURNITURE, TABLES, PASSES, decor } = room;
  const { width } = INTERIOR_SIZE;
  ctx.clearRect(0, 0, width, INTERIOR_SIZE.height);
  const atlas = scene.textures.get('restaurant-atlas').getSourceImage() as HTMLImageElement;
  function place([l, t, r, b]: ArtBox, x: number, y: number, w = r - l, h = b - t) {
    ctx.drawImage(atlas, l, t, r - l, b - t, x, y, w, h);
  }

  // Continuous planks, two extra window bays and a centred doorway.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 225, width, 780);
  ctx.clip();
  for (let y = 225; y < 1005; y += 320) {
    for (let x = 0; x < width; x += 135) place([1129, 427, 1264, 747], x, y);
  }
  ctx.restore();
  place([0, 0, 590, 237], 0, 0);
  place([340, 0, 590, 237], 590, 0);
  place([590, 0, 1163, 237], 840, 0);
  place([977, 0, 1446, 237], 1413, 0);

  place([0, 237, 44, 997], 0, 237);
  place([44, 237, 290, 300], 44, 237);
  for (const { id, source, box } of room.DIVIDERS) {
    place(source, box[0], box[1]);
    valance(ctx,decor[id]?.style ?? 0,box[0]+123,box[3]-48);
  }
  place([1270, 237, 1446, 997], 1706, 237);
  place([1128, 237, 1270, 426], 1564, 237);
  place([1198, 756, 1270, 997], 1634, 756);

  place([0, 997, 705, 1087], 0, 997);
  place([600, 997, 705, 1087], 705, 997);
  place([705, 997, 961, 1087], 810, 997);
  place([966, 997, 1340, 1087], 1066, 997, 705);
  place([1335, 997, 1446, 1087], 1771, 997);
  place([699, 900, 967, 997], 804, 900);

  for (const [id, { source, dx, dy }] of Object.entries(FURNITURE)) {
    if (id.startsWith('planter') && scene.textures.exists('season-planters')) {
      const sheet = scene.textures.get('season-planters').getSourceImage() as HTMLImageElement;
      const style = decor[id]?.style ?? (id === 'planterLeft' ? 0 : 2);
      const k = sheet.width / 1254;
      ctx.drawImage(sheet, (40 + style % 2 * 600) * k, (80 + Math.floor(style / 2) * 575) * k,
        570 * k, 465 * k, source[0] + dx, source[1] + dy, source[2] - source[0], source[3] - source[1]);
      continue;
    }
    place(source, source[0] + dx, source[1] + dy);
    if (id === 'counter' || id === 'buffet') {
      valance(ctx,decor[id]?.style ?? 0,(source[0]+source[2])/2+dx,source[3]+dy-58);
    }
  }
  for (const table of TABLES) {
    const settings = decor[table.id];
    const custom = settings && (settings.top || settings.runner || settings.ornament);
    const small = !('chairs' in table) || 'solo' in table;
    const cx = table.x + ('chairs' in table ? 0 : 167);
    const cy = table.y + ('chairs' in table ? 0 : 18);
    if (custom) {
      if (!('chairs' in table)) {
        const top = table.id === 'table_d' ? 396 : 640;
        const [left,y] = table.reach;
        const source = boothStyle(atlas,top,settings.style ?? 0);
        ctx.drawImage(source,80,0,86,28,left+80,y,86,28);
        for (const offset of [0,166]) ctx.drawImage(source,offset,0,80,164,left+offset,y,80,164);
      }
      drawDiningTop(ctx,cx,cy,small,settings);
    }
    if ('chairs' in table) {
      if (!custom && 'solo' in table) {
        // Keep the booth's little floral centrepiece and wooden feet.
        const top = table.id === 'table_f' ? 425 : 669;
        place([127, top, 211, top + 122], table.x - 42, table.y - 51, 84, 104);
      } else if (!custom && !('solo' in table)) {
        const [l, t, r, b] = table.source;
        place(table.source, table.x - Math.floor((r - l) / 2), table.y - Math.floor((b - t) / 2));
      }
      for (const chair of table.chairs) {
        const [x, y] = chair.seat;
        const style = decor[table.id]?.style ?? 0;
        if (style >= 5 && style <= 10) {
          drawSeat(ctx,x,y,chair.right,style);
          continue;
        }
        if (style && scene.textures.exists('seat-styles')) {
          const sheet = scene.textures.get('seat-styles').getSourceImage() as HTMLImageElement;
          const col = (style - 1) % 2, row = Math.floor((style - 1) / 2);
          ctx.save();
          ctx.translate(x, y);
          if (chair.right) ctx.scale(-1, 1);
          ctx.drawImage(sheet, 144 + 560 * col, 66 + 601 * row, 382, 504, -29, -44, 58, 77);
          ctx.restore();
          continue;
        }
        place(chair.right ? [595, 383, 657, 467] : [377, 383, 439, 467], x - 31, y - 47);
      }
    } else if (!custom) {
      const top = table.id === 'table_d' ? 396 : 640;
      const [left, y] = table.reach;
      const style = decor[table.id]?.style ?? 0;
      if (style) {
        ctx.drawImage(boothStyle(atlas,top,style), left, y);
      } else {
        place([44, top, 290, top + 164], left, y);
      }
    }
  }

  for (const { id, box: [x, y, right, bottom] } of PASSES) {
    const w = right - x;
    // Wooden worktop edged with the existing olive cabinetry and stacked plates.
    place([60, 946, 345, 997], x, bottom - 51, w);
    ctx.fillStyle = '#683319';
    ctx.fillRect(x, y - 33, w, 50);
    ctx.fillStyle = '#d78236';
    ctx.fillRect(x + 3, y - 30, w - 6, 44);
    ctx.fillStyle = '#ffcf79';
    ctx.fillRect(x + 5, y - 28, w - 10, 35);
    ctx.fillStyle = '#fff0b0';
    ctx.fillRect(x + 5, y + 4, w - 10, 3);
    place([114, 876, 187, 937], x + 10, y - 44, 61, 50);
    place([372, 854, 431, 933], right - 61, y - 45, 46, 52);
    valance(ctx,decor[id]?.style ?? 0,x+w/2,bottom-51);
  }
}

export function floorPreview(scene: Phaser.Scene) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = Math.round(canvas.width * INTERIOR_SIZE.height / INTERIOR_SIZE.width);
  const source = scene.textures.get('restaurant-interior').getSourceImage() as HTMLCanvasElement;
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', .9);
}

// Palette swaps affect olive upholstery only. Keep the painted table, flowers and floor intact.
const booths = new Map<number, HTMLCanvasElement>();
function boothStyle(atlas: HTMLImageElement, top: number, style: number) {
  const key = top * 10 + style;
  const cached = booths.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = 246;
  canvas.height = 164;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(atlas,44,top,246,164,0,0,246,164);
  const image = ctx.getImageData(0,0,246,164);
  const pixels = image.data;
  const [r,g,b] = [[148,160,60],[215,125,139],[85,166,146],[202,90,69],[117,139,205]][style];
  for (let i = 0; i < pixels.length; i += 4) {
    const x = (i / 4) % 246;
    if (x > 78 && x < 166) continue;
    const green = pixels[i+1];
    if (green < pixels[i]*.91 || green < pixels[i+2]*1.25) continue;
    const light = green / 155;
    const highlight = Math.max(0,green - 182);
    pixels[i] = r * light + highlight;
    pixels[i+1] = g * light + highlight;
    pixels[i+2] = b * light + highlight;
  }
  ctx.putImageData(image,0,0);
  booths.set(key, canvas);
  return canvas;
}
