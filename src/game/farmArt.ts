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

export function drawPlot(g:Graphics,x:number,y:number,plot:Plot|undefined,ripe:boolean,flip=1){
  const rect=(u:number,v:number,w:number,h:number,c:number)=>g.fillStyle(c,1).fillRect(x+u,y+v,w,h);
  const [dark,mid,sun]=plot?.wet?[0x61382f,0x875038,0xae7146]:[0x864729,0xb46a37,0xd8914b];
  rect(-18,-18,36,36,dark);
  for(const v of [-16,-4,8]){
    rect(-18,v,36,8,mid);
    rect(-16,v-2,32,2,mid);
    rect(-14,v+8,28,2,mid);
    rect(-10+flip*4,v,14,2,sun);
    rect(8*flip,v+4,4,2,dark);
    rect(-12*flip,v+6,2,2,sun);
  }
  if(plot?.wet){
    rect(-16,10,6,2,0x9ac6be);
    rect(10,-10,4,2,0xc0d9cb);
  }
  if(!plot?.crop){
    rect(-11*flip,-9,6,2,0x9a532e);
    rect(3*flip,7,4,2,0xdba36a);
    return;
  }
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
