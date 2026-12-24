import {eastDeck} from './eastDeck.mjs';
import {southDeck} from './southDeck.mjs';
import bay from '../src/town/sandBay.json' with {type:'json'};
import layout from '../src/town/townLayout.json' with {type:'json'};
import district from '../src/town/catalogDistrict.json' with {type:'json'};
import catalog from '../src/town/catalogGeometry.json' with {type:'json'};
import treads from '../src/town/nativePortTreadGround.json' with {type:'json'};

const STATIC_PROPS=new Set(['southWestFence','southSouthPot','fountain']);
const staticProp=id=>STATIC_PROPS.has(id);
// Existing visible grass and doorstep lanes which used to be blanketed by coarse zoning.
// Coordinates are local to the catalog frame in logical map pixels. House/tree masks are still separate.
const catalogDoorGround=[
 // 南侧绿屋到石桥的草地，不封死石板尽头。
 [[265,205],[376,205],[376,218],[265,218]],
 // 钟楼后方到北桥的草坡，以及广场东沿。只开放原地形标记为草地的部分。
 [[124,22],[385,22],[385,55],[124,55]],
 [[369,62],[401,62],[401,158],[369,158]],
 // 西街与小馆门前石路的交界，树根仍使用独立遮罩。
 [[0,141],[35,141],[35,167],[0,167]],
 // 门南横街与排屋之间确实画着干地，从左右巷口连成一条，
 // 不在看得到的草坪上放一面比阿柚还高的隐形墙。
 [[16,150],[46,150],[72,150],[111,150],[146,151],[148,162],[134,171],[115,180],
  [104,176],[87,170],[69,171],[50,176],[36,174],[23,168],[17,162]],
 // 白屋西侧接原巷口，右侧院落连接穿过树冠的窄草路。
 [[20,160],[29,159],[37,165],[43,173],[39,187],[35,193],[30,187],[25,179]],
 [[87,163],[105,165],[112,174],[113,183],[108,197],[101,204],[94,200],[90,189],[86,179]],
 // 中间院落和露台现有地面；不出梯口，也不把外围河面纳入。
 [[159,152],[180,151],[203,151],[221,149],[251,151],[251,169],[241,177],
  [238,192],[235,204],[223,209],[217,203],[215,187],[207,171],[185,165],[163,165]],

 // 青帘町屋前沿：两块铺地和门槛前的菜篮边。
 [[245,72],[253,69],[268,70],[278,74],[280,80],[270,87],[253,86],[245,81]],
 // 西南蓝门院：草边从门前窄道两侧进入，保持边缘贴原画。
 [[43,194],[51,190],[66,194],[76,197],[84,203],[79,209],[69,214],[67,217],[48,217],[40,213],[40,207]],
 [[37,178],[45,172],[50,181],[48,195],[52,204],[45,209],[38,204],[36,192]],
 [[75,178],[85,174],[95,178],[97,187],[92,201],[82,207],[75,203]],
 [[31,166],[40,163],[49,166],[51,176],[45,190],[39,199],[32,192],[31,181]],
 // 蓝瓦天窗织屋两边和小树四周确实画着草地，树冠只是遮挡。
 [[168,174],[179,165],[194,169],[202,179],[201,192],[207,201],[204,211],[195,215],[181,210],[173,200]],
 [[226,166],[237,165],[250,172],[251,185],[245,195],[241,201],[234,210],[227,211],[224,205],[227,199]],
 [[107,171],[123,169],[136,174],[141,184],[140,201],[134,207],[117,211],[107,203],[103,192]],
 // 溪南吊脚楼：只开门旁石路和原画的小庭，不触碰水岸。
 [[306,198],[312,195],[325,196],[333,199],[334,206],[330,211],[326,214],[311,214],[307,210]],
 // 吊脚楼侧面实画草台，最东端仍以原地形判崖/水。
 [[335,176],[346,169],[356,172],[361,182],[359,195],[356,203],[350,211],[340,212],[333,206],[335,193]],
 // 天窗织屋右侧敞角与北排蓝瓦宅西侧原石路。
 [[239,180],[247,176],[253,179],[252,191],[248,203],[244,211],[238,207],[239,196]],
 [[119,47],[126,43],[132,47],[133,56],[130,68],[132,77],[127,84],[120,82],[116,72],[118,63]],
];

/** 东侧连片森林已经绘在底图上，不能按独立树的树干碰撞处理。
 * 轮廓以东北地块左上角为原点，向南连续到东南地块，单位为底图像素。 */
const edge = [
  [763,853],[783,838],[807,808],[830,823],[850,803],[850,791],
  [811,774],[825,745],[829,723],[843,698],[861,680],[879,689],
  [888,706],[903,686],[931,675],[944,680],[962,661],[959,651],
  [929,636],[933,619],[950,610],[966,578],[980,568],[994,579],
  [1037,523],[1052,525],[1087,566],[1097,569],[1118,549],[1130,551],
  [1151,561],[1171,544],[1178,522],[1207,510],[1246,536],[1298,500],
  [1328,523],[1374,485],[1409,490],[1458,424],[1585,408],
  [1585,1140],[1400,1154],[1358,1190],[1246,1199],[1255,1158],
  [1250,1116],[1181,1093],[1137,1068],[1094,1081],[1055,1030],
  [963,996],[920,974],[884,963],[850,933],[826,917],[798,903],
  [764,894],[775,862],
];

function polygon(name, points, local=false, metadata={}) {
  const [u,v]=local?district.origin:[0,0];
  const [a,b]=points[0], s=layout.scale/2;
  return {name,type:'',visible:true,rotation:0,width:0,height:0,x:(a+u)*s,y:(b+v)*s,
    polygon:points.map(([x,y])=>({x:(x-a)*s,y:(y-b)*s})),
    properties:Object.entries(metadata).map(([name,value])=>({name,type:typeof value==='number'?'int':'string',value}))};
}

function group(name,color,objects) {
  return {name,type:'objectgroup',color,visible:false,opacity:1,x:0,y:0,draworder:'index',objects};
}

// 码头数据以世界坐标记录，转成 Tiled 原图矩形。优先级高的先判，空地表代表禁行。
function box(name,x,y,right,bottom,priority,surface='',openRight=false) {
  return {name,type:'',visible:true,rotation:0,x:x/2,y:y/2,width:(right-x)/2,height:(bottom-y)/2,
    properties:[{name:'priority',type:'int',value:priority},{name:'surface',type:'string',value:surface},
      {name:'openRight',type:'bool',value:openRight}]};
}

// 水域为陆地轮廓外的默认区域，不再复制一条可能与陆地脱节的水线。
export function groundLayers() {
  return [
    group('陆地与水岸','#3b9979',layout.land.map(({id,points,level})=>polygon(id,points,false,{level}))),
    group('楼梯与桥面','#e7ac4c',layout.stairs.map(({id,points,kind,from,to})=>polygon(id,points,false,{kind,from,to}))),
    group('地形阻挡','#ce4455',layout.blocked.filter(r=>!r.id.startsWith('tree-')).map(r=>polygon(r.id,r.points))),
    group('出镇道路','#d9a957',district.roads.map(r=>polygon(r.id,r.outline))),
    group('街区边界','#a58adb',[polygon('catalog-quarter',district.footprint,true)]),
    group('街区通路','#f2b056',catalog.walk.map((points,i)=>polygon('lane-'+(i+1),points,true))),
    group('街区草地','#82b95b',catalogDoorGround.map((points,i)=>polygon('grass-'+(i+1),points,true))),
    group('街区固定阻挡','#d95750',catalog.solids.filter(r=>staticProp(r.id)).map(r=>polygon(r.id,r.outline,true))),
    group('码头木阶','#c08443',[polygon('port-03-visible-wooden-treads',treads.logical)]),
    group('东部林缘','#337453',[polygon('east-forest',edge.map(([x,y])=>[(1585+x)/2,y/2]))]),
    group('岸边与码头','#d98044',[
      polygon('cabin-sand',[[1142,3732],[1212,3732],[1218,3758],[1236,3766],[1236,3786],
        [1186,3786],[1176,3792],[1100,3792],[1100,3766],[1138,3758]].map(([x,y])=>[x/4,y/4]),
        false,{priority:60,surface:'cabin-sand'}),
      box('wharf-steps',4612,2856,4768,3000,50,'wharf-steps'),
      box('wharf-anchor',4480,3028,4528,3046,40),
      box('wharf-west',4374,3030,4410,3046,40,'',true),
      box('wharf-post-1',4540,3030,4580,3046,40),
      box('wharf-post-2',4710,3030,4750,3046,40),
      box('wharf-east',4880,3030,4898,3046,40),
      box('wharf-deck',4374,2992,4898,3046,30,'wharf-deck'),
      box('wharf-water',4362,2976,4928,3116,20),
      box('wharf-west-bank',4404,2910,4612,2976,20),
      box('wharf-east-bank',4768,2938,4928,2976,20),
      box('east',4640,1616,4816,1804,10,'east'),
    ]),
    group('南岸花坛与草地','#6ca859',[
      polygon('garden-bed',[[104,210],[108,207],[112,208],[114,210],[143,210.5],[145,213.5],
        [144,215],[114,215],[111,214],[107,214],[104,212]],true,{priority:20,surface:''}),
      polygon('port-03-existing-dry-grass-landing',[[1018,845],[1046,845],[1046,851],[1043,854.5],
        [1039,855.5],[1017,855.5],[1017,849]],false,{priority:10,surface:'port-03-existing-dry-grass-landing'}),
    ]),
  ];
}

export function extraCoast(){
  const sand=[...bay.back,...bay.tide.slice().reverse()].map(([x,y])=>[x/4,y/4]);
  return [polygon('west-sand-bay',sand,false,{priority:61,surface:'west-sand-bay'}),...eastDeck(box),...southDeck(box)];
}
