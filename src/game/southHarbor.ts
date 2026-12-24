import Phaser from 'phaser';

// 同一批木材和桩头，沿原栈桥南端拼出低一阶的装船平台。
export function addSouthHarbor(scene:Phaser.Scene){
  const key='south-cargo-pier';
  if(!scene.textures.exists(key)){
    const tex=scene.textures.createCanvas(key,360,185)!;
    const c=tex.context;
    const source=scene.textures.get('native-town:v6:catalog-south-pier').getSourceImage() as HTMLImageElement;
    c.imageSmoothingEnabled=false;
    const r=(x:number,y:number,w:number,h:number,color:string)=>{
      c.fillStyle=color;c.fillRect(x,y,w,h);
    };
    const cut=(u:number,v:number,w:number,h:number,x:number,y:number,width=w,height=h)=>
      c.drawImage(source,u,v,w,h,x,y,width,height);
    const ink='#2a1820';
    function boards(x:number,y:number,w:number,rows:number){
      r(x-2,y-2,w+4,rows*10+16,ink);
      r(x+4,y+rows*10+14,w,6,'#01254499');
      for(let j=0;j<rows;j++){
        let i=0;
        while(i<w){
          const len=Math.min(w-i,i===0?52+(j*31)%48:88);
          cut(34,71+10*(j%2),88,10,x+i,y+j*10,len,10);
          r(x+i,y+j*10,1,10,'#6b3020');
          r(x+i,y+j*10+9,len,1,'#703420');
          i+=len;
        }
      }
      for(let i=0;i<w;i+=96){
        const n=Math.min(96,w-i);
        cut(32,92,96,16,x+i,y+rows*10,n,14);
      }
    }
    boards(230,2,94,6);
    boards(26,46,310,7);
    function pile(x:number,y:number){
      cut(128,89,31,69,x-10,y,21,48);
      r(x-9,y+48,21,2,'#489fc4');
      r(x-5,y+51,12,1,'#a5e9ec');
    }
    for(const x of [33,135,237,328])pile(x,108);
    const wood=scene.textures.get('native-town:v6:catalog-south-crates').getSourceImage() as HTMLImageElement;
    r(45,59,41,6,'#602d1e88');
    c.drawImage(wood,44,34,42,30);
    // 靠泊小艇和系在木桩上的双色缆绳。
    function line(x:number,y:number,a:number,b:number,color:string,size=1){
      const n=Math.max(Math.abs(a-x),Math.abs(b-y));
      for(let j=0;j<=n;j++)r(Math.round(x+(a-x)*j/n),Math.round(y+(b-y)*j/n),size,size,color);
    }
    for(let i=0;i<76;i++){
      const h=Math.round(12*Math.min(1,Math.sqrt(i/14),Math.sqrt((76-i)/28)));
      const x=51+i;
      r(x,151-h,1,h*2+7,'#00294b99');
      r(x,148-h,1,h*2+6,ink);
      r(x,149-h,1,h*2+3,'#814127');
      r(x,149-h,1,h*2,'#f7bf70');
      if(h>3)r(x,151-h,1,h*2-4,'#542b23');
      if(h>5)r(x,153-h,1,h*2-8,i%6?'#944920':'#764025');
      if(h>3)r(x,149-h,1,1,'#ffe9b2');
    }
    for(const x of [61,81,101]){
      r(x,139,6,20,ink);r(x+1,139,4,19,'#de853c');r(x+1,139,1,18,'#ffdb8e');
    }
    line(70,155,110,136,ink,3);line(70,155,110,136,'#ffe0a1',2);
    for(const [x,y,a,b] of [[33,113,54,148],[135,113,123,149]]){
      line(x,y,a,b,ink,3);line(x+1,y,a+1,b,'#ffe3a5');
    }
    cut(128,89,31,69,159,35,19,23);
    for(let i=0;i<3;i++){
      r(159,46+i*3,19,3,'#63311f');r(159,46+i*3,19,2,'#f2cd85');
    }
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);tex.refresh();
  }
  scene.add.image(3090,3620,key).setOrigin(0).setScale(2).setDepth(-7).setName(key);
}
