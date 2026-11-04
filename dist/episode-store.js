export const EPISODE_KEY='first-shift-episode-v11';
const blank=()=>({schema:11,activeId:null,runs:{}});
function localStorageOrNull(){try{return globalThis.localStorage;}catch{return null;}}
export function readEpisodes(storage=localStorageOrNull()){
  try{
    if(!storage)return {...blank(),error:'浏览器未开放本机存储。操作可以继续，请用“项目文档”导出结果。',blocked:true};
    const raw=storage?.getItem(EPISODE_KEY);if(!raw)return blank();
    const value=JSON.parse(raw);
    if(value?.schema!==11||!value.runs||typeof value.runs!=='object'||Array.isArray(value.runs))throw new Error('存档格式不完整');
    return value;
  }catch(error){return {...blank(),error:`本机记录暂时无法读取：${error.message}`,blocked:true};}
}
export function saveEpisode(record,storage=localStorageOrNull()){
  const shelf=readEpisodes(storage);if(shelf.blocked)return {ok:false,error:shelf.error};
  try{
    record.updatedAt=new Date().toISOString();
    shelf.runs[record.state.id]=record;shelf.activeId=record.state.id;
    const serialized=JSON.stringify(shelf);storage.setItem(EPISODE_KEY,serialized);
    if(storage.getItem(EPISODE_KEY)!==serialized)throw new Error('写入后未能读回');
    return {ok:true};
  }catch(error){return {ok:false,error:`这次操作还没有存到本机：${error.message}。请导出记录，暂时保留此页面。`};}
}
export function existingName(storage=localStorageOrNull()){
  try{const shelf=readEpisodes(storage),record=shelf.runs[shelf.activeId];return record?.state?.name||(()=>{const old=JSON.parse(storage.getItem('first-shift-episode-v10')||'null');return old?.runs?.[old.activeId]?.state?.name||'';})()||JSON.parse(storage.getItem('first-shift-careers-v3')||'null')?.profile?.name||'';}catch{return '';}
}
export function episodeSummaries(storage=localStorageOrNull()){
  return Object.values(readEpisodes(storage).runs).filter(r=>r?.state?.schema===11).map(r=>({id:r.state.id,name:r.state.name,phase:r.state.phase,finished:r.state.finished,updatedAt:r.updatedAt})).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
}
