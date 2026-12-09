// 以原版 interior.png 作为坐标基准，顺序为左、上、右、下。
export type ArtBox = readonly [number, number, number, number];

export const INTERIOR_SIZE = { width: 1447, height: 1087 };
export const ENTRANCE_SPAWN = [835, 877] as const;

export const TABLES = [
  { id: 'table_a', label: '一号桌', box: [459, 382, 578, 548], reach: [384, 382, 650, 548], seat: [410, 432] },
  { id: 'table_b', label: '二号桌', box: [875, 382, 994, 548], reach: [801, 382, 1068, 548], seat: [828, 432] },
  { id: 'table_c', label: '三号桌', box: [673, 593, 789, 751], reach: [591, 575, 869, 751], seat: [617, 630] },
  { id: 'table_d', label: '四号桌', box: [50, 306, 282, 545], reach: [58, 405, 282, 545], seat: [90, 484] },
  { id: 'table_e', label: '五号桌', box: [50, 568, 282, 784], reach: [58, 648, 282, 784], seat: [90, 727] },
] as const satisfies ReadonlyArray<{ id: string; label: string; box: ArtBox; reach: ArtBox; seat: readonly [number, number] }>;

export type TableId = (typeof TABLES)[number]['id'];
export const isTable = (id: string): id is TableId => TABLES.some((table) => table.id === id);
export const tableName = (id: TableId): string => TABLES.find((table) => table.id === id)!.label;

export const STATIONS: ReadonlyArray<{ id: string; label: string; hint: string; box: ArtBox; reach?: ArtBox }> = [
  { id: 'stove', label: '灶台', hint: '按 E 做菜', box: [600, 153, 735, 230] },
  { id: 'prep', label: '备菜台', hint: '按 E 查看食材', box: [800, 157, 912, 230] },
  { id: 'board', label: '菜单板', hint: '按 E 查看菜单', box: [1300, 820, 1393, 972] },
  { id: 'counter', label: '柜台', hint: '按 E 收款或结算', box: [984, 871, 1180, 998] },
  ...TABLES.map((table) => ({ ...table, hint: `按 E 查看${table.label}` })),
  { id: 'door', label: '门口', hint: '按 E 出门去小镇', box: [737, 930, 925, 1040] },
];

export const SOLIDS: readonly ArtBox[] = [
  // 四周墙体与门框，门中间保留通道。
  [0, 0, 50, 1087], [1395, 0, 1447, 1087],
  [50, 0, 1395, 228],
  [46, 997, 736, 1087], [930, 997, 1399, 1087],
  [707, 917, 736, 1035], [926, 917, 958, 1035],
  [736, 1074, 930, 1087],
  // 厨房隔栏、甜点柜及两侧固定家具。
  [307, 271, 1097, 361], [50, 204, 280, 267],
  [1274, 218, 1396, 756], [1164, 288, 1268, 337],
  // 散座、花箱和备餐长台。椅子单独留碰撞区，桌与桌之间可通行。
  [384, 390, 433, 455], [384, 478, 433, 547], [600, 390, 650, 455], [600, 478, 650, 547],
  [801, 390, 850, 455], [801, 478, 850, 547], [1018, 390, 1068, 455], [1018, 478, 1068, 547],
  [591, 590, 643, 659], [591, 677, 643, 751], [817, 590, 869, 659], [817, 677, 869, 751],
  [351, 684, 530, 761], [931, 684, 1111, 761], [56, 870, 581, 998],
  [1241, 855, 1309, 935],
];
