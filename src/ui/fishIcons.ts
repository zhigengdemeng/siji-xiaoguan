import type { Fish } from '../core/fishing';

const species = 'silver peach lotus lantern moon trout stone snow maple jade carp bream catfish perch eel koi puffer gold lotusKing sun dace goby smelt ayu salmon char loach rainbow ice thunder sardine flounder seabass butterfly bonito mullet rockfish breamRed coral ray anchovy cod grouper crown sail'.split(' ');
const marks:Record<string,string>={
  sail:'M0 8h9v1H0ZM7 6V3h3V1h7v2h3v3Z',
  ray:'M5 9L13 1l7 7-7 9Z',
  butterfly:'M7 4h2v9H7Zm6 0h3v10h-3Z',
  coral:'M8 4h2v10H8Zm6 0h2v10h-2Z',
  crown:'M7 5V1l3 2 3-3 3 3 3-2v4Z',
  perch:'M10 5h2v3h-2Zm3 1h1v2h-1Zm3 1h1v3h-1Z',
  koi:'M8 6h4v2H8Zm5 2h4v3h-4Z',
  lotusKing:'M10 5h2v1h2v2h-2v1h-2ZM16 8h2v2h-2Z',
  sun:'M8 6h8v1H8Zm3 2h7v1h-7Z',
  goby:'M9 5h2v5H9Zm4 1h2v4h-2Zm3 1h2v3h-2Z',
  salmon:'M8 6h2v1H8Zm4 1h2v1h-2Zm3 1h2v1h-2Z',
  char:'M9 6h1v1H9Zm2 1h2v2h-2Zm3-1h1v1h-1Z',
  loach:'M8 6h1v6H8Zm4-1h1v7h-1Zm4 2h1v4h-1Z',
  rainbow:'M6 10h2V9h10v1H8v1H6Z',
  ice:'M8 7h2v1h2V6h2v2h3v1H8Z'
};

export function fishIcon(fish: Fish, hidden = false): string {
  const ink = hidden ? '#837359' : '#442d28';
  const body = hidden ? ink : fish.color;
  const fin = hidden ? ink : fish.accent;
  const index = species.indexOf(fish.id)+1 || 1;
  const profile = (index-1) % 3;
  const height = [1,1.12,.78,1,.92,.8,.52,.74,.96,.64,.82,1.14,.73,.96,1,1,1,.84,.94,.95,.64,.72,.46,.76,.89,.82,.52,.75,.68,1,.62,.52,.9,1.15,.78,.7,.92,1.08,1.04,.6,.5,.76,.98,1.15,.72][index-1];
  const detail:Record<string,string>={
    carp:'M7 6V3h8v1h3v3ZM4 11H1v2h3Z',
    bream:'M8 5V2h6v3ZM9 12v3h7v-3Z',
    catfish:'M5 8H1v1h2v5H1v2h3v-4h2ZM5 6h1V4H2v1h3ZM9 12v3h10v-5Z',
    perch:'M7 6V2h2v2h2V1h2v3h2V2h2v5ZM16 12v3h2v-4Z',
    koi:'M9 5V2h4v2h4v2ZM8 12v4h5v-2h2v-2ZM19 9h3V5h2V2h3v5h-2v5h2v3h-4v-4h-4Z',
    gold:'M17 8h3V5h2V2h5v3h-2v2h-1v4h2v2h1v3h-5v-2h-2v-3h-3ZM7 11v4H4v2h5v-5Z',
    lotusKing:'M5 6V2h2v2h2V1h2v2h3V1h2v3h2V2h2v6ZM7 12v4h3v-2h5v2h3v-4Z',
    sun:'M4 7V4H2V2h5v3h2V1h7v2h4v4ZM8 12v3h3v2h6v-3h3v-3ZM21 9V3h3V1h3v2h-2v12h2v2h-4v-4h-2Z',
    dace:'M16 6V1h2v2h2v5ZM15 12v4h4v-5Z',
    goby:'M5 7V3h4v3h4V2h2v2h4v4ZM7 11v5h4v-3h5v2h2v-4Z',
    smelt:'M6 8H0v2h6ZM15 6V1h4v6ZM15 12v4h2v-5Z',
    ayu:'M7 6V1h3v2h2v2h5V3h2v5ZM6 12v3h2v-3Z',
    salmon:'M2 9v4h4v-3ZM6 6V4h2V2h7v2h2v2ZM14 12v4h4v-5Z',
    char:'M9 6V2h3v2h4V1h2v5ZM10 12v4h7v-4Z',
    loach:'M4 8H1v5h1v-2h3ZM8 6V3h10v4ZM5 11v4h4v-4ZM14 11v4h3v-4Z',
    rainbow:'M9 6V2h6v2h3v3ZM7 12v5h2v-2h2v-3ZM19 8h3V2h4v3h-2v8h2v3h-4v-5h-3Z',
    ice:'M5 9H1V6h4V2h2v4h2V0h2v4h4V1h2v4h2v2ZM6 11v5h2v-2h3v3h2v-5ZM19 9h2V4h3V0h3v2h-1v5h-2v5h-2v-2h-3Z',
    peach:'M11 5V1h2v2h2v3ZM11 12v4h2v-2h2v-2Z',
    lotus:'M6 7V4h2V2h7v2h3v3Z',
    lantern:'M19 8h3V3h4v3h-2v6h2v3h-4v-4h-3ZM5 12v3H3v-3Z',
    moon:'M3 9H1v5h1v-3h3ZM6 6V2h2v2h2v2ZM19 9h2V5h2V2h4v2h-2v10h2v2h-4v-3h-2v-3Z',
    stone:'M4 9H1v5h1v-3h3ZM14 6V4h6v3Z',
    snow:'M7 6V3h3V1h2v3h2V2h2v3h2v2Z',
    maple:'M19 8h2V4h2V1h2v4h2v8h-2v4h-2v-3h-2v-4Z',
    jade:'M6 8H0v2h6ZM5 6V3h2v2h3V1h2v3h3V2h2v3h2v2ZM18 9h3V4h2V0h4v3h-2v6h-2v5h-3Z'
  };
  if (fish.id==='eel'||fish.id==='thunder'||fish.id==='puffer')
    return specialFish(fish.id,ink,body,fin,hidden);
  const back = ['M10 6V3h5v1h2v3','M11 7V2h2v1h2v2h2v2','M7 7V4h3V2h2v2h4v3'][profile];
  const tail = fish.rarity ? 'M18 8h2V6h2V4h4v3h-2v4h2v3h-4v-2h-2v-2h-2Z' : 'M18 8h2V6h4v6h-4v-2h-2Z';
  return `<svg viewBox="0 0 28 18" aria-hidden="true" shape-rendering="crispEdges">
    <g transform="translate(0 ${9*(1-height)}) scale(1 ${height})">
    <path fill="${fin}" stroke="${ink}" d="${detail[fish.id]??''}"/>
    <path fill="${fin}" stroke="${ink}" d="${back} M10 12v3h3v-1h2v-2 ${tail}"/>

    <path fill="${ink}" d="M2 8h1V7h2V5h3V4h7v1h2v1h2v1h2v4h-2v1h-2v1h-3v1H7v-1H5v-1H3v-2H2Z"/>
    <path fill="${body}" d="M3 9h1V8h2V6h3V5h5v1h2v1h2v1h2v2h-2v1h-2v1H6v-1H4v-1H3Z"/>
    ${hidden?'':`<path fill="#fff0bc" d="M5 11h10v1h-2v1H8v-1H5ZM7 6h5v1H7Z"/>
    <path fill="${fin}" d="M9 8h1v3H9Zm2 2h4v2h-2v1h-2Zm3-3h1v2h-1Zm2 1h1v2h-1Z"/>
    <path fill="${fin}" d="${marks[fish.id]??''}"/>
    <path fill="#fff" d="M5 7h3v3H5Z"/><path fill="${ink}" d="M5 8h2v2H5Z"/>`}
    </g></svg>`;
}

const svg=(content:string)=>`<svg viewBox="0 0 28 18" aria-hidden="true" shape-rendering="crispEdges">${content}</svg>`;
function specialFish(id:string,ink:string,body:string,fin:string,hidden:boolean) {
  const puffer=id==='puffer', lightning=id==='thunder';
  const shape=puffer?'M3 7h2V5h2V3h3V1h1v2h4V1h1v2h2v2h2v2h2v4h-2v2h-2v2h-3v1h-4v-1H7v-2H5v-2H3Z':
    'M2 7h3V6h6v1h3v2h2v2h5V8h-3V4h2V2h6v2h-4v2h3v7h-2v2h-9v-2h-2v-2H2Z';
  const pattern=puffer?'M5 10h15v2h-3v2H8v-2H5ZM12 6h2v2h-2Zm4 1h2v2h-2Z':
    lightning?'M6 6V3h3V1h2v3h3v2h-3v3H9v-3ZM13 10h3V7h2v5h-2v2h-3Z':'M8 9h5v2h2v2h7v1h-8v-2h-2v-2H8Z';
  return svg(`<g stroke="${ink}">${puffer?`<path fill="${fin}" d="M19 8h3V6h4v6h-4v-2h-3Z"/>`:''}
  <path fill="${body}" d="${shape}"/></g><path fill="${fin}" d="${pattern}"/>
  ${hidden?'':`<path fill="#fff" d="M6 7h3v3H6Z"/><path fill="${ink}" d="M6 8h2v2H6Z"/>`}`);
}

export function gearIcon(type:'rod'|'bait'|'float',index:number):string {
  const path=(d:string,c:string,edge=true)=>`<path fill="${c}" stroke="${edge?'#4f3224':'none'}" d="${d}"/>`;
  if(type==='rod') {
    const tint=['#97bd55','#eb7041','#57c8b0','#607854','#b4d3de','#9582df','#42bbde','#ffbd39'][index];
    return svg(path('M2 15h3v-2h3v-2h3V9h3V7h3V5h4V3h5v2h-4v2h-4v2h-3v2h-3v2H9v2H6v2H2Z',tint)+
      path('M2 15h3v-2h3v2H6v2H2Z','#be8145')+path('M10 12h4v4h-4Z','#f6cc64')+
      path('M25 5h1v7h-1Z','#68472a',false)+path('M24 12h3v3h-3Z',tint));
  }
  if(type==='float') {
    const shapes=['M11 6h6v7h-6Z','M12 5h4v8h-4Z','M10 6h8v2h2v4h-2v2h-8v-2H8V8h2Z','M11 5h6v3h1v5h-8V8h1Z'];
    return svg(path('M13 1h2v16h-2Z','#eeb05e')+path(shapes[index],['#b97638','#e6ebd9','#e45b32','#7992ac'][index])+path('M12 8h4v2h-4Z','#fff0c7',false));
  }
  const bait=[
    path('M6 10h2V7h2V4h3V3h3v2h2v2h2v3h2v4H6Z','#fff3cc')+path('M11 10h6v4h-6Z','#69744c'),
    path('M4 6h4v5h3V5h2V3h6v2h3v5h3v3h-6V7h-4v6h-2v2H6v-2H4Z','#e56350'),
    path('M3 6h5V4h10v2h3v2h2v5h-2v2h-9v-3h5V9H7V8H3Z','#75bea0')+path('M9 6h2v2H9Z','#37231a',false),
    path('M10 6h8v2h3v7H7V8h3Z','#edaa3a')+path('M9 3h10v3H9Z','#bc7337')+path('M10 9h8v4h-8Z','#fff6b8',false),
    path('M7 5h4V3h7v3h-2v4h-4v3H7Z','#9ccfe2')+path('M15 11h5v-1h2v4h-7Z','#e7ae3b')+path('M9 6h4v2H9Z','#fff',false)
  ];
  return svg(bait[index]);
}
