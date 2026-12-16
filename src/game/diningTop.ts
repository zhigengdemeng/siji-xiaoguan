import type { Decor } from '../config/restaurantLayout';

// Draw on a two-pixel grid. Keep the plate positions and chair clearances fixed.
export function drawDiningTop(ctx: CanvasRenderingContext2D, x:number, y:number, small:boolean, parts:Decor[string]) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(small ? 1.2 : 2, small ? 1.18 : 2);
  const ink='#442011';
  function rect(c:string,l:number,t:number,w:number,h:number) {
    ctx.fillStyle=c;
    ctx.fillRect(l,t,w,h);
  }
  const shape=parts.top ?? 0;
  function slab(c:string,inset:number,dy:number) {
    const h=35-inset;
    for(let i=-h;i<=h;i++) {
      const d=h-Math.abs(i);
      const cut=shape===2 ? Math.round((30-inset)*(1-Math.sqrt(1-(i/(h+0.5))**2)))
        : shape===3 ? Math.max(0,12-d) : shape===4 ? (d<2?0:2) : Math.max(0,4-d);
      const w=30-inset-cut;
      rect(c,-w,i-6+dy,2*w,1);
    }
  }
  rect('#56261333',-25,33,50,9);
  for(const l of (shape===2?[-20,12]:[-26,18])) {
    rect(ink,l,23,8,17); rect('#763719',l+1,25,6,13); rect('#bc652c',l+2,29,4,7);
    rect('#ec9648',l+2,31,1,4);
  }
  const wood=shape===1 ? ['#9b4722','#b96735','#e29b53'] : shape===3 ? ['#74361e','#ab5528','#d68242'] : ['#aa5324','#e28b40','#ffbf6a'];
  slab(ink,0,6); slab('#713116',1,5); slab(wood[0],1,3);
  slab(ink,0,0); slab('#ffdf90',1,0); slab(wood[1],2,0); slab(wood[2],3,0);
  for(let l=-20;l<=20;l+=10) {
    const h=shape===2?Math.round(29*Math.sqrt(1-(l/27)**2)):28;
    rect(wood[1],l,-6-h,1,2*h);rect('#fff3a43d',l+1,-6-h,1,2*h);
    rect(wood[1],l+5,l%3*4-12,1,6);
  }
  if(shape===4) for(const l of [-29,23]) for(const t of [-40,23]) {
    rect('#86441d',l,t,6,6);rect('#ffc659',l+1,t+1,4,4);rect('#fff9af',l+2,t+2,2,2);
  }
  const cloth=parts.runner ?? 0;
  if(cloth!==1) {
    const [line,base]=[['#db8257','#fff0c9'],[],['#d65f54','#ffdfc4'],['#47764e','#d6e39e'],['#bd5823','#ffe199'],['#537a86','#ebf5e9']][cloth] ?? ['#db8257','#fff0c9'];
    const w=shape===2?10:17;
    const start=shape===2?-37:-41;
    rect(line,-w,start,w*2,33-start);rect(base,-w+1,start,w*2-2,32-start);
    for(const l of [-w+3,w-4]) {
      rect(line,l,start,1,71);
      for(let t=start+3;t<30;t+=6) rect(line,l-1,t,3,1);
    }
    for(let i=-w+1;i<w-1;i+=4) { rect(line,i,32,3,2); rect(base,i,32,2,1); }
    const motif=[
      ['...#...','..#.#..','.#...#.','#..#..#','.#...#.','..#.#..','...#...'],
      [],['..##...','#.##.#.','##..##.','..##...','##..##.','#.##.#.','..##...'],
      ['.#.....','.##..##','..#.##.','...#...','.###...','##.#...','...#...'],
      ['...#...','.#.#.#.','.#.#.#.','#######','.#####.','...#...','...#...'],
      ['...#...','.#.#.#.','..###..','#######','..###..','.#.#.#.','...#...']
    ][cloth];
    motif.forEach((row,j)=>[...row].forEach((c,i)=>{if(c==='#')rect(line,i*2-7,j*2+9,2,2);}));
    rect('#ffbd4a',-1,15,2,2);
  }
  const item=parts.ornament ?? 0;
  ctx.translate(0,-15);
  function pot(l:number,t:number,w:number,h:number,c:string) {
    rect(ink,l+1,t,w-2,h);rect(ink,l,t+2,w,h-4);
    rect('#b17440',l+1,t+2,w-2,h-3);rect(c,l+2,t+1,w-4,h-4);rect('#fffad0',l+2,t+2,2,3);
  }
  if(item!==1) rect('#63311d50',-7,-1,15,3);
  if(item===2) {
    rect(ink,-12,-7,24,8);rect('#aa5123',-11,-6,22,5);
    pot(-10,-9,7,8,'#efffc9');pot(3,-10,7,9,'#efffc9');
    rect('#af5625',-8,-8,3,2);rect('#af5625',5,-9,3,2);
  } else if(item===3) {
    pot(-7,-17,14,17,'#ffad2d');rect('#fff492',-3,-14,6,10);
    rect(ink,-9,-19,18,3);rect('#a44a27',-6,-21,12,3);rect(ink,-2,-23,4,2);
    rect(ink,-7,-3,14,2);rect('#ffe78c',-4,-18,8,1);
  } else if(item!==1) {
    for(const [a,b] of [[-7,-15],[6,-17],[0,-22]]) {
      rect('#485328',a,b,2,9);rect('#6b872f',Math.min(0,a),b+6,Math.abs(a)+1,3);
      const col=item===4?'#ed7326':item===5?'#f2fafb':'#ff9da5';
      rect('#8e3821',a-5,b-2,11,5);rect('#8e3821',a-2,b-5,5,11);
      rect(col,a-4,b-1,9,3);rect(col,a-1,b-4,3,9);rect('#ffffcb',a-2,b-2,4,3);rect('#f7b423',a,b,2,2);
    }
    pot(-6,-11,12,12,'#ffedb6');rect(ink,-5,-12,10,2);rect('#ffd666',-4,-12,8,1);
  }
  ctx.restore();
}
