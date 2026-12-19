/** Isolated, renderer-independent catalogue. Relative URLs are resolved at the manifest, not the game root. */
export interface Timing { frames: number; fps: number; durationsMs?: number[] }
export interface MotionClip extends Timing { id: string; name: string; file: string; src: string; textureKey: string; animationKey: string }
export interface MotionCharacter { id: string; name: string; frameWidth: number; frameHeight: number; footX: number; footY: number; clips: MotionClip[] }
export interface MotionLibrary { characters: MotionCharacter[] }
export type InlineSheets = Record<string,string>;

function obj(data: unknown, label:string):Record<string,unknown> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(label+' 必须是对象');
  return data as Record<string,unknown>;
}
function group(value:unknown,label:string):unknown[] {
  if (!Array.isArray(value)||value.length<1||value.length>512) throw new Error(label+' 数量无效');
  return value;
}
function label(value:unknown,field:string){
  if (typeof value!=='string'||!value.trim()||value.length>128) throw new Error('缺少 '+field);
  return value.trim();
}
function id(value:unknown, taken:Set<string>){
  const text=label(value,'id');
  if(!/^[\p{L}\p{N}._-]+$/u.test(text)||taken.has(text))throw new Error('名称重复或无效：'+text);
  taken.add(text);
  return text;
}
function numeric(v:unknown,min:number,max:number,field:string,integer=true):number {
  if (typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isInteger(v))) throw new Error(field+' 数值无效');
  return v;
}
function safeFile(v:unknown) {
  const path=label(v,'file');
  if(!/\.png$/i.test(path)||path.split('/').some(p=>!p||p==='.'||p==='..'||/[\\%?#:\0-\x1f]/.test(p))) throw new Error('仅支持目录内的 PNG：'+path);
  return path;
}
export function readCatalog(input: unknown, manifestUrl:string, assets?:InlineSheets, namespace='siji.v1'):MotionLibrary {
 const data=obj(input,'清单');
 const seen=new Set<string>();
 const characters=group(data.characters,'人物').map(c=>{
    const actor=obj(c,'人物');
    const key=id(actor.id,seen), name=label(actor.name,'人物名');
    const frameWidth=numeric(actor.frameWidth,1,4096,'frameWidth'),frameHeight=numeric(actor.frameHeight,1,4096,'frameHeight');
    const footX=numeric(actor.footX,0,frameWidth,'footX',false), footY=numeric(actor.footY,0,frameHeight,'footY',false);
    const actions=new Set<string>();
    const clips=group(actor.clips,name+' 动作').map(item=>{
      const clip=obj(item,'动作');
      const action=id(clip.id,actions), file=safeFile(clip.file);
      const frames=numeric(clip.frames,1,1024,'frames'), fps=numeric(clip.fps,.1,120,'fps',false);
      const duration=clip.durationsMs;
      let durationsMs:number[]|undefined;
      if(duration!==undefined){
        if (!Array.isArray(duration)||duration.length!==frames) throw new Error('逐帧时间表不匹配：'+file);
        durationsMs=duration.map(d=>numeric(d,1,60000,'durationsMs',false));
      }
      const src=assets ? assets[file] : new URL(file,manifestUrl).href;
      if(assets&&!src?.startsWith('data:image/png;base64,')) throw new Error('离线素材缺失：'+file);
      const prefix=namespace+':'+key+':'+action;
      return { id:action, name:label(clip.name,'动作名'), frames,fps,file,src,durationsMs,textureKey:prefix+':sheet',animationKey:prefix+':anim' };
    });
    return {id:key,name,frameWidth,frameHeight,footX,footY,clips};
 });
 return {characters};
}

export async function fetchMotionLibrary(manifestUrl:string,namespace='siji.v1'):Promise<MotionLibrary>{
 const url=new URL(manifestUrl,document.baseURI);
 const response=await fetch(url.href,{cache:'no-cache'});
 if(!response.ok) throw new Error('清单加载失败：HTTP '+response.status);
 return readCatalog(await response.json(),response.url,undefined,namespace);
}
