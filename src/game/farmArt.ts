import type Phaser from 'phaser';

type Graphics = Phaser.GameObjects.Graphics;
type Plot = {crop:'carrot'|'potato'|'berry'|null, age:number, wet:boolean,giant?:boolean,tended?:boolean};

const palette:Record<string,number>={
  x:0x36282b,b:0x804027,w:0xbb6735,m:0xe49949,l:0xffce76,h:0xffefbe,
  g:0x304331,d:0x3c632f,v:0x629133,y:0x99bc39,a:0xd5db54,
  r:0xa02738,p:0xf54d39,f:0xff9970,o:0xf77e22
};

// 每行合并相邻同色像素，坐标为图案底边中点。
function stamp(g:Graphics,x:number,y:number,rows:string[],size=2){
  rows.forEach((row,j)=>{
    for(let i=0,k;i<row.length;i=k){
      for(k=i+1;row[k]===row[i];k++){}
      if(row[i]!=='.') g.fillStyle(palette[row[i]],1).fillRect(x-row.length*size/2+size*i,y+size*(j-rows.length),size*(k-i),size);
    }
  });
}

// 整畦绘制，像素泥边越过地块边界，作物和浇水仍按格单独刷新。
export function drawBed(g:Graphics,w:number,h:number,seed:number){
  const random=(n:number)=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor(seed/4294967296*n);
  };
  const patch=(x:number,y:number,width:number,height:number,c:number)=>{
    g.fillStyle(c,1).fillRect(x+12,y+12,width,height);
  };
  const grass=(x:number,y:number)=>{
    stamp(g,x+12,y+12,['..a...','y.y..a','v.y.y.','.vvyv.','..dd..']);
  };
  for(let x=0;x<w;x+=4){
    const inset=Math.max(0,8-Math.min(x,w-4-x));
    const top=inset+random(4)*2-4,bottom=h-inset-random(4)*2+4;
    patch(x,top-2,4,bottom-top+6,0x69772c);
    patch(x,top,4,bottom-top+2,0x714126);
    patch(x,top+2,4,bottom-top-4,0x98502c);
    if(!random(4))patch(x,bottom+4,4,2,0x92572b);
    if(!random(6))grass(x,top+2);
  }
  for(let y=6;y<h;y+=12){
    const left=random(4)*2-4,right=w+random(4)*2-2;
    for(let x=left;x<right;x+=6){
      const t=y+random(3)*2-2;
      patch(x,t-4,6,10,0xae5e32);
      patch(x,t-4,6,6,0xc77a3f);
      if(random(3))patch(x,t-4,6,2,0xe69d56);
      if(random(2))patch(x+random(3)*2,t+4,2,2,0x753b26);
      if(!random(4))patch(x,t,4,2,0xd68a46);
    }
    for(const x of [left-2,right+2]){
      patch(x,y+random(6),4,4,0x8c502b);
      if(!random(3))grass(x,y+8);
    }
  }
  for(let i=0;i<w*h/180;i++){
    const x=random(w/2)*2,y=random(h/2)*2;
    patch(x,y,6,4,0x884325);
    patch(x,y,4,2,random(4)?0xb56537:0xe6ae76);
  }
  for(let x=4;x<w;x+=10+random(16))grass(x,h+4+random(6));
}

export function drawPlot(g:Graphics,x:number,y:number,plot:Plot|undefined,ripe:boolean,flip=1){
  const rect=(u:number,v:number,w:number,h:number,c:number)=>g.fillStyle(c,1).fillRect(x+u,y+v,w,h);
  const dark=plot?.wet?0x482932:0x733c24;
  if(plot?.wet){
    for(let i=-7;i<=7;i++){
      const span=16-2*Math.floor(i*i/12);
      rect(-span,i*2,span*2,2,i%5===0?0x613734:0x804735);
      if(i%3===0)rect(flip*4-6,i*2,10,2,0xa16447);
      rect(flip*(span-4),i*2,2,2,dark);
    }
    rect(-12,10,6,2,0x9ac6be);
    rect(8,-10,4,2,0xc0d9cb);
  }
  if(!plot?.crop)return;
  if(plot.tended||plot.giant){
    stamp(g,x+11,y-8,['..h..','.hlh.','hlllh','.hlh.','..h..']);
  }
  rect(-8,6,16,4,dark);
  if(ripe&&plot.crop==='berry'){
    stamp(g,x,y+(plot.giant?16:12),['.......gyg....','..gyg.gyvg....','.gyvvgvgdggg..','..gvrrgg.yvyg.',
      '.grhfprggvvg..','gyrpprggrrrgg.','.ggrrggfhpprg.','gyvvgygrppprg.','gvggrrrgrrrgg.',
      '..grfhprggvdg.','..grppprgddg..','...grrrgbbg...','....ggbbg.....'],plot.giant?3:2);
  }else if(ripe){
    stamp(g,x,y+(plot.giant?16:12),plot.crop==='carrot'?[
      '.....gg.....','.gg.gayg.gg.','gavg.yvg.yyg','.yyvgvvgvvdg','..ddvyvvddg.',
      '....gvdg....','...bboobb...','..blooooob..','..bhlooowb..','..booowwwb..',
      '...bowoob...','...bwwwob...','....bbbb....'
    ]:[
      '...hh..hh...','..ghlhghlhg.','.ayghyyghyyg','gayydvyvvyvg','.vvddvvdddg.',
      '...ggvdgbb..','..bbbbbbllb.','.bhllmbhlmmb','bllmlmmbmmwb','blmmmwmwwwbb',
      'bmmwmwwbbbb.','.bwwwbb.....','..bbb.......'
    ],plot.giant?3:2);
  }else if(plot.crop==='berry'&&plot.age>0){
    stamp(g,x,y+8,['..gyg..gyg..','.gyvgggyyvg.','..gghgghgg..','gyvhlhhlhvg.',
      '.gvghvghvdg.','..gvvgvvdg..','...gdbgdg...','....gbbg....']);
  }else if(plot.age>0){
    stamp(g,x,y+8,['....gg....','.gg.ayg...','gaygyvg.gg','gyvvvdgayy','.gdvddvydg','...gvdgg..','....vd....','...bddb...']);
  }else{
    stamp(g,x,y+8,['....ay','ay.yvd','.vvvd.','..vd..','..db..']);
  }
}

const leaves=[
  '....ggggg.....','..ggyaayyg....','.gayyyvyyvgg..','.gyyvvvvyayyg.',
  'gyvvvyyvvyyvg.','gvvyyayvvdvvdg','gdvvyyvdvvvvdg','.gvvvdvvvdddg.',
  '.gddvvvdvvvdg.','..ggdddvddgg..','....gggggg....'
];
const fruit=['..b..','.rpr.','rhfpp','rpppr','.rrr.'];

export function drawBush(g:Graphics,x:number,y:number,picked:boolean){
  g.fillStyle(0x45321e,.35).fillEllipse(x,y,44,10);
  for(const [u,v] of [[0,-10],[-8,-2],[8,0]]) stamp(g,x+u,y+v,leaves);
  if(!picked) for(const [u,v] of [[-2,-19],[-12,-8],[8,-5],[16,-12]]){
    stamp(g,x+u,y+v,['.rp.','rhpp','prpr','.rr.']);
  }
}

export function drawTree(g:Graphics,x:number,y:number,hits:number){
  g.fillStyle(0x45321e,.35).fillEllipse(x,y,40,10);
  stamp(g,x,y,[
    '....xxxxxxxx....','...xbwwwwbbbx...','...xbwmwwbwbx...','...xbwmwbbwbx...',
    '..xbwmwwbbwbbx..','.xbwmwwbbbwbbbx.','xxbbxxbbxxbbxxxx'
  ]);
  if(hits>=3){
    stamp(g,x,y-6,['....xxxxxx....','..xxllllllxx..','.xllmwwwmmllx.','.xlmwmlmmwmlx.','..xllmmmlllx..','...xxxxxxxx...']);
    return;
  }
  stamp(g,x,y-10,[
    'xx............xx','xbx.........xxbx','xbwx.......xbwbx','.xbwx.....xbwbx.',
    '..xbwxxxxxwwbx..','...xbwwwwwbbx...','....xbwwbbbx....','....xwwbbwbx....',
    '....xmwbbwbx....','....xmwbbwbx....','....xwwbbwbx....','....xmwbbwbx....'
  ]);
  if(hits>0) stamp(g,x+6,y-14,hits===1?['..bx','llmx','..bx']:['..bbx','mlllx','bmmmx','..bbx']);
  g.fillStyle(0x304331,1).fillRect(x-22,y-76,44,44);
  for(const [u,v] of [[-12,-62],[12,-60],[-20,-48],[20,-44],[-24,-32],[24,-32],
    [-8,-28],[8,-24],[0,-44],[-14,-38],[14,-36],[-4,-54],[20,-54],[-18,-58],
    [8,-66],[-6,-76]]) stamp(g,x+u,y+v,leaves);
  for(const [u,v] of [[-6,-78],[-22,-58],[12,-62],[-8,-42],[24,-40],[6,-30]]) stamp(g,x+u,y+v,fruit);
}

export function drawBench(g:Graphics,x:number,y:number){
  g.fillStyle(0x45321e,.35).fillEllipse(x,y-4,72,8);
  for(const u of [-24,24]){
    stamp(g,x+u,y,[
      'xxxxxx','xlmmwx',...Array(18).fill('xmwwbx'),'xbbbbx',
      'xwwwbx','xmmwbx','xmmwbx','xmwmbx','xmmwbx','xmwbbx','xwwbbx','xxxxxx'
    ]);
  }
  for(const v of [-42,-32]) stamp(g,x,y+v,[
    'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    'xllllllmmmmllllllllllmmmmmlllllx',
    'xmxmwwwmmmmmmwwmmmwwwwmmmmmwmxmx',
    'xwwwwwwwwbbwwwwwwwwwwwwwbbwwwwbx',
    'xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbx'
  ]);
  stamp(g,x,y-6,['xxxxxxxxxxxxxxxxxxxx','xmmwwwwmmmwwwwwwmwwx','xbbbbbbbbbbbbbbbbbbx','xxxxxxxxxxxxxxxxxxxx']);
  stamp(g,x,y-16,[
    '..xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx..',
    '.xllllllllllllmmmmlllllllllllllllmx.',
    '.xmlmmmmmmwwwmmmmmmmmmmwwwmmmmmmmwx.',
    'xwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwbx',
    'xhhllllllllllmmmllllllllllmmmlllllmx',
    'xmmmmmmwwmmmmmmmmmmwwwmmmmmmmmmmwwwx',
    'xlllllllhlllllllllllllllhlllllllllmx',
    'xwmxwwwwwbbwwwwwwwwwwbbwwwwwwwwwxmwx',
    'xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbx',
    'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'
  ]);
  // 工具架上的木槌和红柄小铲。
  stamp(g,x-9,y-32,[
    '.xxxxxxxxx.','xhhllllllmx','xlmmwwmmlwx','xmwwbbwwmwx','.xxxxxxxxx.',
    '....xlx....','....xmx....','....xmx....','....xwx....','....xxx....'
  ]);
  stamp(g,x+11,y-30,[
    '..xxx..','..xfx..','..xpx..','..xrx..','..xmx..','xxxxxxx',
    'xhhllmx','xhlmlmx','.xlmwx.','..xwx..','...x...'
  ]);
  for(const [u,v] of [[-22,-24],[-12,-24],[-16,-32]]) stamp(g,x+u,y+v,[
    '..xxxxx.','.xllwmwx','xhlhlwwx','xlbmlwx.','xmllwx..','.xxxx...'
  ]);
}
