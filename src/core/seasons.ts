export const seasons = [
  { id: 'spring', name: '春', caption: '新芽刚冒头，山路也暖起来了。' },
  { id: 'summer', name: '夏', caption: '白昼长了，晚风从镇口吹进来。' },
  { id: 'autumn', name: '秋', caption: '落叶铺过山路，果香飘到了店门口。' },
  { id: 'winter', name: '冬', caption: '天气转冷，小馆的灶火正旺。' },
] as const;

export type Season = (typeof seasons)[number]['id'];

export function seasonInfo(id: unknown) {
  return seasons.find((season) => season.id === id) ?? seasons[0];
}
