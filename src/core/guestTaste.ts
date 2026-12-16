import residents from '../data/residents.json';
import { getState, type ServiceOrder } from './state';

const voices = [
  ['leah', 1, '刚从林子里回来，想把那股清香也带上桌。', '像刚摘下来的叶子，闻着就舒服。', '这一口，有春天的味道！'],
  ['thomas', 0, '一早就在刨木头，想吃点实在的，别太花哨。', '让我尝得出食材本来的味道就好。', '嗯，底子好，怎么吃都香。'],
  ['erin', 2, '今天试了三炉面包，还惦记着最后那点焦香。', '我喜欢烘过之后暖暖的香气。', '这味道，我得记在食谱背面。'],
  ['miya', 2, '忙了一整天，想吃点能让我打起精神的。', '来点浓香的，隔壁桌闻了也想点那种！', '哎呀，这可得给我留一份！'],
  ['noah', 0, '刚从河上回来，想配一壶淡茶。', '清清淡淡的就好，别盖过茶香。', '配这壶茶，刚好。'],
  ['mayor', 1, '档案室里全是旧纸味，想换点新鲜气息。', '添点草木清香，我下午还有会。', '清爽！下午开会也有精神了。'],
] as const;

export const guestCount = voices.length;

export function guest(order: ServiceOrder) {
  const state = getState();
  const index = order.guestIndex ?? (state.day - 1 + state.business.served + Number(order === state.business.waiting));
  const identity = index % voices.length;
  const [id, taste, clue, hint, praise] = voices[identity];
  const stories = [
    '我在林间捡了片心形叶子，夹进了标本册。明天想再去找找那株树。',
    '店里这桌木纹像河湾。小时候，我爸就教我顺着纹路刨。',
    '奶奶的食谱上写着“一小把”。我试了一整年，才知道她的手有多小。',
    '今天有人拿只旧铁盒来换糖。我打开一看，里面还有张小时候的糖纸。',
    '今早鱼没上钩，倒有只水鸟陪我坐到了日出。',
    '翻到一张镇上的老地图，这条街以前叫桂花巷。等秋天你就明白了。',
  ];
  const sweet = ['apple_pie','berry_bread'].includes(order.recipeId);
  const flavors = sweet ? ['原味','薄荷叶','焦糖'] : ['少盐','鲜香草','烘香蒜'];
  const name = residents.find(r => r.id === id)!.name;
  const result = order.result;
  const reply = result ? !result.matched ? '下回试试' + flavors[taste] + '吧。'
    : result.heat < 2 ? '调味正好，下回再留意点火候。' : praise : '谢谢，刚好饿了。';
  const memory = ['清淡原味','草木清香','浓郁焦香'][taste];
  return { id, identity, name, taste, clue, hint, story: stories[identity], memory, flavors, reply };
}

export function scoreDish(order: ServiceOrder, cuts: number, heat: number, flavor: number) {
  const matched = guest(order).taste === flavor;
  const perfect = cuts === 3 && heat === 3 && matched;
  return { cuts, heat, matched, perfect, tip: cuts + heat + (matched ? 4 : 0) + (perfect ? 3 : 0) };
}
