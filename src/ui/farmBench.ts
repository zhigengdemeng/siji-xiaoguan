import { craft, farm, recipes } from '../core/farm';
import { openGamePanel } from './gamePanel';
import './farmBench.css';

const sprites = {

 axe:['......##....','.....#ba#...','....##ab##..','...#ss##bb#.','..#swwss##..','.#swwwss#...','.#wsss##....','..###ab#....','....#b#.....','...#ab#.....','..#ab#......','...##.......'],
 hoe:['...#####....','..#wwsss##..','..#ss##bbb#.','...##.#ab##.','.....#ab#...','.....#b#....','....#ab#....','....#b#.....','...#ab#.....','...#b#......','..#b#.......','...#........'],
 rod:['.......###..','......#a.#..','.....#a..s..','....#a...s..','....#b...s..','...#a....s..','...#b...#r#.','..#a....#w#.','..#b##...#..','.#abss#.....','.#b###......','..#.........']
,
  wood: [
    '.......####.', '.....##aaab#', '...##aaabbc#', '.##aaabbbbc#',
    '#aaa#bbbccc#', '#aba#bccc##.', '#aaa#cc##...', '.#### #.....',
  ],
  planter: [
    '........ggg.', '.gggg..gGGg.', '..gGGggggg..', '...gggg.....',
    '......g.....', '..####g###..', '.#acccgcca#.', '.#aaaaaaaa#.',
    '..#bbabbc#..', '..#bbabbc#..', '...######...',
  ],
  sickle: [
    '....#####...', '..##wwwww#..', '.#wwwssssw#.', '#ws######sw#',
    '#s#......#s#', '.#......#ss#', '.......#as#.', '......#ba#..',
    '.....#ba#...', '....#ba#....', '...#bc#.....', '....##......',
  ],
  upgraded: [
    '....#####...', '...#wwsss#..', '...#s...#s#.', '##.#s...#s#.',
    '#s#####s###.', '.#swttttts##', '..#twtttts#s', '...#wtttts##',
    '...#tssss#..', '...#######..',
  ],
};
const palette: Record<string, string> = {
  r:'#bc4124', '#': '#573621', a: '#ffcf77', b: '#c27a3c', c: '#8d4c2c',
  w: '#faffef', s: '#638597', t: '#75c5c1', g: '#466636', G: '#a7c853',
};

export function icon(id: string) {
  const lines = sprites[id as keyof typeof sprites];
  if (!Array.isArray(lines)) return "";
  const pixels = lines.map((line, y) => [...line].map((key, x) => palette[key]
    ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${palette[key]}"/>` : '').join('')).join('');
  return `<svg aria-hidden="true" viewBox="0 0 12 ${lines.length}" shape-rendering="crispEdges">${pixels}</svg>`;
}

export function openFarmBench() {
  const panel = openGamePanel(document.querySelector<HTMLElement>('#ui-root')!, '西坡农具台');
  if (!panel) return;
  const { body } = panel;
  body.classList.add('farm-bench');
  body.innerHTML = `<div class="bench-stock">${icon('wood')}<strong></strong><span>西坡砍树 3 次得 3 木材，次日再生</span></div>
    ${recipes.map(r => `<div class="bench-row">
      ${icon(r.id)}
      <div><b>${r.name}</b><small>木材 × ${r.cost}</small><div>${r.desc}</div></div>
      <button type="button" class="game-button"></button>
    </div>`).join('')}
    <div class="work-note" role="status"></div>`;
  const buttons = Array.from(body.querySelectorAll('button'));
  function refresh(message: string) {
    const f = farm();
    body.querySelector('strong')!.textContent = `木材 × ${f.wood}`;
    buttons.forEach((button, index) => {
      const r = recipes[index];
      const missing = r.cost - f.wood;
      button.disabled = !!f[r.id] || missing > 0;
      button.textContent = f[r.id] ? '已制作' : missing > 0 ? `差 ${missing} 木材` : '制作';
      button.setAttribute('aria-label', `${r.name} · ${button.textContent}`);
    });
    body.querySelector('[role=status]')!.textContent = message;
  }
  buttons.forEach((button, index) => {
    button.onclick = () => {
      refresh(craft(recipes[index].id));
      body.parentElement!.querySelector<HTMLButtonElement>('[data-close]')!.focus({ preventScroll: true });
    };
  });
  refresh('制作后自动使用，每件农具只需制作一次。');
}
