import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
const file=resolve(process.argv[2]??'src/town/townMap.json');
const m=JSON.parse(readFileSync(file,'utf8'));
const width=m.width*m.tilewidth,height=m.height*m.tileheight;
assert.equal(m.orientation,'orthogonal');
assert.equal(m.infinite,false);
assert.equal(m.tilesets.length,1);
const ids=new Set(),names=new Set();
const tiles=new Map(m.tilesets[0].tiles.map(t=>[t.id+m.tilesets[0].firstgid,t]));
for(const t of tiles.values()){
  const png=readFileSync(resolve(dirname(file),t.image));
  assert.equal(png.readUInt32BE(16),t.imagewidth,t.image);
  assert.equal(png.readUInt32BE(20),t.imageheight,t.image);
}
for(const l of m.layers){
  assert(!names.has(l.name),'重复层 '+l.name);
  names.add(l.name);
  assert(['imagelayer','objectgroup'].includes(l.type),'不支持的图层 '+l.name);
  if(l.image)readFileSync(resolve(dirname(file),l.image));
  for(const o of l.objects??[]){
    const label=l.name+' / '+o.name+' #'+o.id;
    assert(Number.isInteger(o.id)&&o.id>0&&o.id<m.nextobjectid&&!ids.has(o.id),label);
    ids.add(o.id);
    const x=o.x+(l.offsetx??0),y=o.y+(l.offsety??0);
    assert(Number.isFinite(x)&&Number.isFinite(y),label);
    if(o.gid){
      assert(tiles.has(o.gid)&&!o.rotation,label);
      assert(x>=0&&y>=0&&x+o.width<=width&&y+o.height<=height,'物件超出地图 '+label);
    }
    if(o.polygon)assert(o.polygon.length>=3&&o.polygon.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)),label);
    if(o.point)assert(x>=0&&y>=0&&x<=width&&y<=height,label);
  }
}
console.log('PASS town lint:',names.size,'layers,',ids.size,'objects,',tiles.size,'PNG tiles');
