// 以原版 interior.png 作为坐标基准，顺序为左、上、右、下。
export type ArtBox = readonly [number, number, number, number];

export const INTERIOR_SIZE = { width: 1882, height: 1087 };
export const ENTRANCE_SPAWN = [940, 856] as const;

type ForegroundProp = {
  footprint: ArtBox;
  outline: readonly (readonly [number, number])[];
};

// 轮廓盖住角色；脚底只撞到物件底部。占地下缘同时作为深度线。
const originalProps = {
  buffet: {
    footprint: [58, 918, 581, 998],
    outline: [
    [57, 994], [57, 914], [45, 879], [48, 852], [64, 817], [111, 819], [127, 852],
    [127, 879], [188, 879], [189, 868], [243, 868], [244, 869], [369, 869],
    [379, 866], [393, 858], [409, 858], [426, 867], [442, 866], [456, 858], [475, 858],
    [493, 872], [505, 870], [506, 846], [520, 821], [551, 819], [573, 839], [574, 882],
    [581, 888], [581, 994],
    ],
  },
  counter: {
    footprint: [980, 918, 1180, 996],
    outline: [
      [980, 995], [980, 892], [989, 881], [1003, 881], [1005, 868], [1050, 868],
      [1055, 880], [1067, 880], [1067, 854], [1072, 849], [1114, 849], [1118, 853],
      [1118, 879], [1140, 879], [1141, 872], [1132, 872], [1120, 851], [1129, 837],
      [1147, 823], [1168, 826], [1186, 845], [1183, 861], [1169, 872], [1170, 882],
      [1180, 884], [1180, 995],
    ],
  },
  planterLeft: {
    footprint: [351, 718, 530, 762],
    outline: [
      [351, 762], [351, 724], [344, 710], [340, 686], [353, 677], [347, 669], [365, 658],
      [373, 643], [369, 625], [386, 611], [398, 619], [406, 642], [416, 651], [418, 627],
      [437, 620], [448, 607], [464, 607], [474, 622], [481, 621], [495, 620], [507, 634],
      [514, 650], [524, 661], [520, 680], [532, 699], [533, 722], [529, 762],
    ],
  },
  planterRight: {
    footprint: [928, 718, 1111, 762],
    outline: [
      [929, 762], [929, 725], [920, 705], [915, 685], [925, 672], [914, 666], [924, 645],
      [939, 644], [935, 625], [950, 615], [967, 626], [978, 612], [998, 610], [1006, 636],
      [1014, 646], [1027, 629], [1025, 618], [1038, 606], [1052, 611], [1069, 609],
      [1081, 620], [1090, 635], [1089, 646], [1109, 651], [1117, 666], [1111, 682],
      [1116, 703], [1111, 731], [1110, 762],
    ],
  },
} as const satisfies Record<string, ForegroundProp>;

// 所有位置都使用原图的像素单位，贴图、阻挡和前景同源。
export function moveBox([x, y, right, bottom]: ArtBox, dx: number, dy: number): ArtBox {
  return [x + dx, y + dy, right + dx, bottom + dy];
}

function prop(id: keyof typeof originalProps, source: ArtBox, dx: number, dy: number) {
  const { footprint, outline } = originalProps[id];
  return {
    source, dx, dy, footprint: moveBox(footprint, dx, dy),
    outline: outline.map(([x, y]) => [x + dx, y + dy] as const),
  };
}

const diningArt = {
  spring: [451, 373, 586, 565],
  autumn: [866, 373, 1002, 565],
  winter: [664, 566, 798, 767],
} as const;

function diningTable<Id extends string>(id: Id, label: string, style: keyof typeof diningArt, x: number, y: number) {
  const chairs = [-110, 110].flatMap(offset => [-42, 46].map(row => ({
    right: offset > 0,
    box: moveBox([-26, -36, 26, 34], x + offset, y + row),
    seat: [x + offset, y + row + 7] as const,
  })));
  return {
    id, label, style, source: diningArt[style], x, y, chairs,
    box: moveBox([-59, -84, 59, 85], x, y),
    reach: moveBox([-136, -84, 136, 85], x, y),
    seat: chairs[0].seat,
    plate: [x - 33, chairs[0].seat[1] + 14] as const,
    secondPlate: [x + 33, chairs[2].seat[1] + 14] as const,
  };
}

function booth<Id extends string>(id: Id, label: string, x: number, y: number) {
  return {
    id, label, x, y, box: moveBox([50, -74, 282, 79], x, y),
    reach: moveBox([44, -74, 290, 90], x, y),
    seat: [x + 90, y + 8] as const, plate: [x + 167, y + 32] as const,
  };
}

function solo<Id extends string>(id: Id, label: string, y: number, x: number) {
  const seat = [x - 84, y + 6] as const;
  return {
    id, label, x, y, solo: true, seat,
    chairs: [{ right: false, seat, box: moveBox([-26, -36, 26, 34], ...seat) }],
    box: moveBox([-41, -46, 41, 46], x, y),
    reach: moveBox([-110, -46, 41, 46], x, y),
    plate: [x, y + 14] as const,
  };
}


export type Decor = Record<string, { x: number; y: number; style?: number; top?: number; runner?: number; ornament?: number }>;
export function layout(decor: Decor = {}) {
  const dx = (id: string) => decor[id]?.x ?? 0;
  const dy = (id: string) => decor[id]?.y ?? 0;
  const FURNITURE = {
    buffet: prop('buffet', [45, 811, 590, 997], 0 + dx('buffet'), 0 + dy('buffet')),
    counter: prop('counter', [972, 814, 1195, 997], 350 + dx('counter'), dy('counter')),
    planterLeft: prop('planterLeft', [332, 597, 544, 776], 77 + dx('planterLeft'), 45 + dy('planterLeft')),
    planterRight: prop('planterRight', [906, 596, 1124, 776], 428 + dx('planterRight'), 43 + dy('planterRight')),
  };

  const PASSES = [
    { id: 'pass_left', label: '左出餐台', box: moveBox([520, 337, 808, 398], dx('pass_left'), dy('pass_left')) },
    { id: 'pass_right', label: '右出餐台', box: moveBox([1070, 337, 1358, 398], dx('pass_right'), dy('pass_right')) },
  ] as const;


  const INTERIOR_FOREGROUND: Record<string, ForegroundProp> = { ...FURNITURE };
  for (const { id, box } of PASSES) {
    const [x, y, right, bottom] = box;
    INTERIOR_FOREGROUND[id] = {
      footprint: box,
      outline: [[x, bottom], [x, y - 34], [right, y - 34], [right, bottom]],
    };
  }

  const TABLES = [
    diningTable('table_a', '一号桌', 'spring', 520 + dx('table_a'), 547 + dy('table_a')),
    solo('table_f', '六号单人桌', 528 + dy('table_f'), 815 + dx('table_f')),
    diningTable('table_b', '二号桌', 'autumn', 1420 + dx('table_b'), 547 + dy('table_b')),
    solo('table_g', '七号单人桌', 710 + dy('table_g'), 815 + dx('table_g')),
    diningTable('table_c', '三号桌', 'winter', 1110 + dx('table_c'), 692 + dy('table_c')),
    booth('table_d', '四号桌', dx('table_d'), 470 + dy('table_d')),
    booth('table_e', '五号桌', dx('table_e'), 714 + dy('table_e')),
  ] as const;

  const STATIONS: ReadonlyArray<{ id: string; label: string; hint: string; box: ArtBox; reach?: ArtBox }> = [
    { id: 'stove', label: '灶台', hint: '按 E 做菜', box: [850, 153, 985, 230], reach: [850, 153, 985, 261] },
    { id: 'prep', label: '备菜台', hint: '按 E 查看食材', box: [1050, 157, 1162, 230] },
    { id: 'board', label: '菜单板', hint: '按 E 查看菜单', box: [1733, 824, 1829, 983] },
    { id: 'counter', label: '柜台', hint: '按 E 收款或结算', box: moveBox([1334, 871, 1530, 998], dx('counter'), dy('counter')) },
    ...PASSES.map(pass => ({ ...pass, hint: '出餐台 · 可暂放料理' })),
    ...TABLES.map((table) => ({ ...table, hint: `按 E 查看${table.label}` })),
    { id: 'door', label: '门口', hint: '按 E 出门去小镇', box: [842, 930, 1030, 1040] },
  ];

  const partitions = [
    { id: 'shelf', label: '壁灯花架', source: [44, 300, 290, 396] },
    { id: 'divider', label: '挂画隔断', source: [44, 564, 290, 640] },
  ] as const;
  const DIVIDERS = partitions.map(p => ({ ...p, box: moveBox(p.source, dx(p.id), dy(p.id)) }));
  const SOLIDS: readonly ArtBox[] = [
    [0, 0, 50, 1087], [1831, 0, 1882, 1087], [50, 0, 1831, 228],
    [46, 997, 841, 1087], [1035, 997, 1835, 1087],
    [812, 917, 841, 1035], [1031, 917, 1063, 1035], [841, 1074, 1035, 1087],
    [50, 204, 280, 267],
    [1710, 218, 1832, 838], [1600, 288, 1704, 337], [1677, 855, 1745, 935],
    ...DIVIDERS.map(p => p.box),
    ...TABLES.flatMap(table => 'chairs' in table ? table.chairs.map(chair => chair.box) : []),
    ...Object.values(FURNITURE).map(({ footprint }) => footprint),
  ];
  return { FURNITURE, DIVIDERS, TABLES, PASSES, INTERIOR_FOREGROUND, STATIONS, SOLIDS, decor };
}

export type RoomLayout = ReturnType<typeof layout>;
export let { TABLES, PASSES, INTERIOR_FOREGROUND, STATIONS, SOLIDS } = layout();
export function useLayout(room: RoomLayout) {
  ({ TABLES, PASSES, INTERIOR_FOREGROUND, STATIONS, SOLIDS } = room);
}
export type PassId = typeof PASSES[number]['id'];
export type TableId = (typeof TABLES)[number]['id'];
export const isTable = (id: string): id is TableId => TABLES.some((table) => table.id === id);
export const tableName = (id: TableId): string => TABLES.find((table) => table.id === id)!.label;
