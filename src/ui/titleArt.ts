/**
 * 待机界面（标题）的程序化像素背景。
 *
 * 没有美术资源，所以整张画面是用色块一格一格拼出来的：
 * 480×270 的低分辨率画布，再用 CSS 放大 + pixelated 显示，
 * 这样"占位"也能有像素游戏的观感。以后换成真图时，只替换这个文件即可。
 */

const W = 480;
const H = 270;

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function drawTitleArt(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = W;
  canvas.height = H;
  ctx.imageSmoothingEnabled = false;

  const rnd = mulberry32(20261209);
  const box = (x: number, y: number, w: number, h: number, color: string): void => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const dot = (x: number, y: number, size: number, color: string): void => {
    box(x, y, size, size, color);
  };

  /* ---------- 天空 ---------- */
  box(0, 0, W, 54, '#79c4e6');
  box(0, 54, W, 42, '#8fd2ec');
  box(0, 96, W, 34, '#aedff2');
  box(0, 130, W, 30, '#cfeef8');
  // 地平线附近的暖光
  box(0, 140, W, 12, 'rgba(255, 244, 214, 0.45)');
  box(60, 128, W - 120, 14, 'rgba(255, 250, 226, 0.35)');

  // 云：三块叠起来，留出硬边
  const cloud = (cx: number, cy: number, s: number): void => {
    box(cx - 26 * s, cy, 52 * s, 8 * s, '#ffffff');
    box(cx - 34 * s, cy + 6 * s, 68 * s, 7 * s, '#fbfdff');
    box(cx - 16 * s, cy - 6 * s, 30 * s, 8 * s, '#ffffff');
    box(cx + 12 * s, cy + 2 * s, 20 * s, 5 * s, '#e8f6fd');
  };
  cloud(58, 36, 1.1);
  cloud(206, 26, 0.8);
  cloud(332, 46, 1.0);
  cloud(410, 20, 0.7);

  /* ---------- 远山 ---------- */
  const ridge = (cx: number, baseY: number, halfW: number, height: number, color: string): void => {
    for (let i = 0; i < height; i += 2) {
      const t = i / height;
      const w = halfW * (1 - t);
      box(cx - w, baseY - i - 2, w * 2, 2, color);
    }
    box(cx - halfW, baseY, halfW * 2, 6, color);
  };
  ridge(120, 150, 120, 74, '#8cb2ca');
  ridge(250, 152, 96, 56, '#7ea8c3');
  ridge(392, 152, 104, 62, '#92b8cf');
  // 山顶残雪
  ridge(120, 150, 26, 20, '#dfeef6');
  ridge(392, 152, 20, 16, '#e8f3fa');

  /* ---------- 丘陵 ---------- */
  const hill = (cx: number, baseY: number, halfW: number, height: number, color: string): void => {
    for (let i = 0; i < height; i += 2) {
      const t = i / height;
      const w = halfW * Math.sqrt(1 - t * t);
      box(cx - w, baseY - i - 2, w * 2, 2, color);
    }
    box(cx - halfW, baseY, halfW * 2, 10, color);
  };
  hill(150, 176, 210, 34, '#7cad6a');
  hill(340, 178, 220, 28, '#6f9f60');
  hill(430, 180, 120, 20, '#7fae6c');

  /* ---------- 远处的村子 ---------- */
  const houseSmall = (x: number, y: number, w: number, color: string): void => {
    box(x, y, w, w * 0.7, '#f4ead6');
    box(x - 2, y - w * 0.5, w + 4, w * 0.5, color);
    box(x + w * 0.2, y + w * 0.3, w * 0.25, w * 0.4, '#8a6a4a');
  };
  houseSmall(146, 132, 18, '#b9563f');
  houseSmall(214, 136, 14, '#a84a36');
  houseSmall(246, 130, 16, '#c25f45');
  // 钟楼
  box(186, 112, 16, 30, '#f6efe2');
  box(184, 108, 20, 6, '#b9563f');
  ridge(194, 108, 8, 8, '#b9563f');
  box(191, 118, 6, 8, '#6f5a45');
  // 风车
  box(322, 116, 10, 26, '#e9dcc6');
  ridge(327, 116, 9, 8, '#8d6a4b');
  box(325, 104, 3, 26, '#8d6a4b');
  box(316, 114, 22, 3, '#8d6a4b');

  /* ---------- 河 ---------- */
  box(0, 176, 306, 94, '#6cb0d2');
  box(0, 176, 306, 3, '#8cc8e4');
  for (let y = 186; y < 268; y += 10) {
    const w = 40 + rnd() * 60;
    box(rnd() * 240, y, w, 2, '#8ac6e2');
  }
  box(0, 262, 306, 8, '#5b9dbe');

  /* ---------- 石桥 ---------- */
  box(96, 148, 132, 9, '#d8ccb8');
  box(96, 148, 132, 2, '#eae0ce');
  box(104, 157, 12, 20, '#c9bda6');
  box(208, 157, 12, 20, '#c9bda6');
  // 拱洞
  box(126, 157, 70, 20, '#6cb0d2');
  box(132, 157, 58, 4, '#d8ccb8');
  // 栏杆
  for (let x = 100; x < 226; x += 12) box(x, 141, 3, 8, '#b8ab93');
  box(96, 139, 132, 3, '#c9bda6');

  /* ---------- 岸与草地 ---------- */
  box(0, 268, W, 2, '#4d7c40');
  box(296, 176, W - 296, 94, '#7fb063');
  // 岸线：做成一级一级的台阶，再插几根芦苇
  for (let y = 178; y < 268; y += 6) {
    box(296 + (y % 12 === 0 ? 0 : 3), y, 4, 6, '#6a9a53');
  }
  for (let i = 0; i < 7; i += 1) {
    const x = 296 + i * 3;
    box(x, 236 - i * 2, 2, 14 + (i % 3) * 4, '#4f7a3e');
  }
  // 地面纹理
  for (let i = 0; i < 90; i += 1) {
    const x = 300 + rnd() * 176;
    const y = 182 + rnd() * 84;
    box(x, y, 2, 2, rnd() > 0.5 ? '#8cbd6d' : '#74a55a');
  }

  /* ---------- 酒馆 ---------- */
  const tX = 300;
  const tY = 150;
  // 墙体
  box(tX + 12, tY, 148, 106, '#efdcbb');
  box(tX + 12, tY, 148, 4, '#d9c3a2');
  box(tX + 8, tY + 100, 156, 10, '#b08b62');
  // 屋顶（阶梯三角 + 瓦片）
  for (let i = 0; i < 44; i += 2) {
    const w = 88 - i * 2.4;
    box(tX + 86 - w, tY - i - 2, w * 2, 2, i % 6 === 0 ? '#a8462f' : '#c1553c');
  }
  box(tX + 4, tY - 2, 176, 8, '#8f3f2c');
  box(tX + 4, tY + 4, 176, 2, '#6f2f22');
  // 屋檐投影
  box(tX + 12, tY + 6, 148, 5, '#d8c3a6');
  box(tX + 12, tY + 11, 148, 2, '#e4d1b6');
  // 烟囱
  box(430, 96, 14, 26, '#c9a08a');
  box(428, 92, 18, 5, '#a8836d');
  for (let i = 0; i < 4; i += 1) {
    box(436 + rnd() * 8, 84 - i * 9, 6 + i, 4, '#f4f4f4');
  }
  // 窗
  const window = (x: number, y: number, w: number, h: number): void => {
    box(x - 2, y - 2, w + 4, h + 4, '#6b4a2e');
    box(x, y, w, h, '#ffd98a');
    box(x, y, w, 3, '#fff0c4');
    box(x + w / 2 - 1, y, 2, h, '#6b4a2e');
    box(x, y + h / 2 - 1, w, 2, '#6b4a2e');
  };
  window(324, 168, 26, 22);
  window(396, 166, 24, 22);
  // 门
  box(360, 194, 34, 56, '#6b4a2e');
  box(364, 198, 26, 52, '#8a5a34');
  box(366, 202, 22, 44, '#ffcf7a');
  box(368, 206, 18, 8, '#ffe6ad');
  box(376, 196, 3, 54, '#5d3f27');
  // 遮阳棚
  for (let i = 0; i < 6; i += 1) {
    box(398 + i * 9, 192, 9, 8, i % 2 === 0 ? '#e8a0a0' : '#f7e7d2');
  }
  box(398, 200, 54, 2, '#c98a8a');
  // 灯笼
  const lantern = (x: number, y: number): void => {
    box(x, y - 6, 2, 6, '#6b4a2e');
    box(x - 3, y, 8, 10, '#ffd47a');
    box(x - 2, y + 1, 6, 8, '#ffe9a8');
  };
  lantern(352, 186);
  lantern(444, 186);
  // 墙上的小木牌（不写字，纯装饰）
  box(330, 214, 3, 8, '#7a5230');
  box(316, 222, 32, 16, '#c08a4c');
  box(316, 222, 32, 3, '#d9a969');
  box(319, 225, 26, 10, '#a9793f');
  // 花箱
  box(320, 192, 34, 6, '#7a5230');
  for (let i = 0; i < 6; i += 1) dot(322 + i * 5, 188 + (i % 2), 4, i % 2 ? '#f39ac0' : '#f7c3d8');
  // 木桶
  box(310, 236, 16, 16, '#b07a45');
  box(312, 240, 12, 2, '#8d5f33');
  box(312, 248, 12, 2, '#8d5f33');
  box(466, 238, 14, 16, '#b07a45');
  // 猫
  box(352, 246, 18, 8, '#e8925a');
  box(350, 244, 18, 3, '#f2a368');
  box(346, 240, 12, 8, '#f2a368');
  box(344, 236, 4, 5, '#e8925a');
  box(352, 236, 4, 5, '#e8925a');
  box(348, 242, 2, 2, '#5b3a24');
  box(354, 242, 2, 2, '#5b3a24');
  box(368, 242, 3, 2, '#f2a368');
  box(371, 240, 2, 4, '#f2a368');
  box(374, 238, 2, 5, '#f2a368');

  /* ---------- 樱花树 ---------- */
  const blossom = (cx: number, cy: number, r: number): void => {
    for (let i = 0; i < 70; i += 1) {
      const a = rnd() * Math.PI * 2;
      const d = Math.pow(rnd(), 0.6) * r;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d * 0.8;
      const s = rnd() > 0.55 ? 4 : 3;
      dot(x, y, s, rnd() > 0.5 ? '#f7b6d2' : '#ec8fb8');
    }
    for (let i = 0; i < 18; i += 1) {
      const a = rnd() * Math.PI * 2;
      const d = Math.pow(rnd(), 0.7) * r * 0.9;
      dot(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 3, '#ffffff');
    }
  };
  // 左上的枝
  box(6, 78, 5, 190, '#6f4a33');
  box(8, 96, 26, 4, '#6f4a33');
  box(30, 78, 4, 22, '#6f4a33');
  box(20, 64, 4, 22, '#6f4a33');
  blossom(26, 52, 44);
  blossom(66, 22, 34);
  blossom(4, 18, 24);
  // 右上的枝
  box(452, 0, 5, 60, '#6f4a33');
  box(430, 26, 24, 4, '#6f4a33');
  blossom(448, 18, 40);
  blossom(408, 6, 26);

  /* ---------- 前景：栅栏、草丛、花 ---------- */
  for (let x = 4; x < 110; x += 22) {
    box(x, 232, 5, 30, '#8a6440');
  }
  box(4, 240, 110, 4, '#a07a4c');
  box(4, 254, 110, 4, '#a07a4c');

  const tuft = (x: number, y: number): void => {
    box(x, y, 2, 6, '#5f8f4d');
    box(x + 3, y + 2, 2, 4, '#6f9f5a');
    box(x - 3, y + 3, 2, 3, '#6f9f5a');
  };
  for (let i = 0; i < 26; i += 1) tuft(300 + rnd() * 178, 250 + rnd() * 18);
  for (let i = 0; i < 14; i += 1) tuft(rnd() * 120, 266);

  const flower = (x: number, y: number, color: string): void => {
    box(x, y + 4, 2, 6, '#4f7a3f');
    dot(x - 1, y, 4, color);
    dot(x + 1, y + 2, 3, '#fff3c4');
  };
  for (let i = 0; i < 16; i += 1) flower(4 + rnd() * 120, 258 + rnd() * 10, '#f39ac0');
  for (let i = 0; i < 14; i += 1) flower(300 + rnd() * 178, 262 + rnd() * 6, rnd() > 0.5 ? '#f2d06a' : '#f7a3c8');

  // 后墙边的小盆栽
  box(306, 220, 12, 10, '#a9713d');
  blossom(312, 208, 16);
  box(462, 222, 14, 12, '#a9713d');
  blossom(469, 208, 18);

  // 飘着的花瓣
  for (let i = 0; i < 26; i += 1) {
    const x = rnd() * W;
    const y = 10 + rnd() * 120;
    dot(x, y, rnd() > 0.5 ? 3 : 2, rnd() > 0.4 ? '#f7c3d8' : '#fbe0ec');
  }

  // 右边挡一丛灌木，收住画面
  box(468, 250, 14, 20, '#54843f');
  box(462, 256, 20, 12, '#5f8f4d');
  box(470, 244, 10, 10, '#6f9f5a');
}
