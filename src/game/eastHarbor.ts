import Phaser from 'phaser';

// 木板、钉头和水线木桩直接沿用东岸旧码头，原生格为两个世界像素。
export function addEastHarbor(scene:Phaser.Scene){
  const timber=scene.textures.get('native-town:v6:catalog-east-old-wharf').getSourceImage() as HTMLImageElement;
  function paint(key:string,x:number,y:number,w:number,h:number,z:number,draw:(c:CanvasRenderingContext2D)=>void){
    if(!scene.textures.exists(key)){
      const tex=scene.textures.createCanvas(key,w,h)!;
      tex.context.imageSmoothingEnabled=false;
      draw(tex.context);
      tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
      tex.refresh();
    }
    scene.add.image(x,y,key).setOrigin(0).setScale(2).setDepth(z).setName(key);
  }
  const ink='#301c28',dark='#693425',wood='#aa5129',light='#ed9044',gold='#ffd377',steel='#43616a';
  paint('east-freight-deck',4464,3038,266,196,-3,c=>{
    c.fillStyle='#04244888';
    c.fillRect(62,10,62,83);
    c.fillRect(19,88,244,92);
    c.fillStyle=ink;
    c.fillRect(60,0,58,90);
    c.fillRect(6,67,246,95);
    for(let i=0;i<7;i++)c.drawImage(timber,35+i%2*35,74,53,11,62,1+11*i,53,11);
    for(let i=0;i<6;i++)c.drawImage(timber,34,96,41,16,7+41*i,150,41,16);
    for(let i=0;i<8;i++){
      const y=68+10*i;
      for(let j=0;j<2;j++)c.drawImage(timber,5,63+i%2*11,120,10,8+120*j,y,120,10);
      c.fillStyle=dark;c.fillRect(8,y+9,240,1);
      for(let a=24+(i%3)*23;a<244;a+=83){
        c.fillStyle=dark;c.fillRect(a,y,1,10);
        c.fillStyle=gold;c.fillRect(a+1,y+1,1,6);
        c.fillStyle=ink;c.fillRect(a-4,y+4,2,2);
        c.fillStyle='#bdcccb';c.fillRect(a-4,y+4,1,1);
      }
    }
    for(const u of [60,115]){
      c.fillStyle=dark;c.fillRect(u,0,3,68);
      c.fillStyle=light;c.fillRect(u+1,0,1,68);
    }
    c.fillStyle=ink;c.fillRect(8,148,241,2);
    c.fillStyle=wood;c.fillRect(8,150,241,2);
    for(const x of [9,85,165,234])c.drawImage(timber,0,83,23,47,x-2,137,20,47);
    c.fillStyle='#23233655';
    c.fillRect(22,96,48,10);c.fillRect(205,90,39,11);
  });
  paint('east-freight-cargo',4870,3160,44,40,3236,c=>{
    function crate(u:number,v:number){
      const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x+u,y+v,w,h)};
      box(0,2,20,17,ink);box(2,0,16,2,ink);box(1,2,18,16,wood);
      box(2,1,16,4,gold);box(1,5,18,2,dark);
      for(let i=2;i<18;i+=4)box(i,7,1,10,dark);
      for(let i=0;i<14;i++){
        box(3+i,15-Math.floor(i*.65),1,3,dark);
        box(3+i,14-Math.floor(i*.65),1,2,light);
      }
      for(const a of [1,17]){box(a,6,2,12,light);box(a,7,1,1,ink);box(a,16,1,1,ink)}
      box(1,6,18,1,gold);box(2,17,16,1,light);
    }
    crate(0,18);crate(21,19);crate(9,2);
  });
  paint('east-freight-derrick',4398,3094,108,80,3248,c=>{
    const rect=(x:number,y:number,w:number,h:number,t:string)=>{c.fillStyle=t;c.fillRect(x,y,w,h)};
    function beam(x:number,y:number,u:number,v:number,r:number,t:string){
      const steps=Math.max(Math.abs(u-x),Math.abs(v-y));
      for(let i=0;i<=steps;i++)rect(Math.round(x+(u-x)*i/steps)-r,Math.round(y+(v-y)*i/steps)-r,2*r+1,2*r+1,t);
    }
    function timberBeam(x:number,y:number,u:number,v:number){
      beam(x,y,u,v,3,ink);beam(x,y,u,v,2,wood);beam(x,y-1,u,v-1,1,light);
    }
    beam(12,24,68,5,0,ink);beam(12,25,68,6,0,steel);
    beam(70,6,96,72,0,ink);beam(12,27,12,52,0,ink);
    timberBeam(68,71,68,5);timberBeam(68,63,12,25);timberBeam(68,31,37,41);
    timberBeam(54,73,98,73);
    for(const [x,y] of [[12,25],[68,5],[68,31],[37,42]]){
      rect(x-3,y-3,7,7,ink);rect(x-2,y-2,5,5,steel);rect(x-1,y-1,2,2,gold);
    }
    // 手摇绞盘和悬空的空钩，作业区位于平台西侧。
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      beam(82,55,82+Math.round(15*Math.cos(a)),55+Math.round(15*Math.sin(a)),1,dark);
    }
    for(const [r,t] of [[17,ink],[16,wood],[15,light],[14,dark],[13,ink]] as const){
      for(let i=0;i<128;i++)rect(82+Math.round(r*Math.cos(i*Math.PI/64)),55+Math.round(r*Math.sin(i*Math.PI/64)),1,1,t);
    }
    timberBeam(74,71,82,54);timberBeam(90,71,82,54);
    rect(78,51,9,9,ink);rect(79,52,7,7,steel);rect(81,53,3,3,gold);
    rect(10,51,5,6,ink);rect(11,52,3,4,light);rect(12,57,2,4,ink);
    rect(9,60,4,2,ink);rect(8,58,2,3,ink);
  });
}
