// Workspace-only state and evidence helpers. No network, DOM or completion facts.
export const ROLE_IDS = ['manager','developer','designer','business','mentor','user'];
export const DOC_KEYS = ['brief','research','prd','review','retro'];
const copy = value => value === undefined ? undefined : structuredClone(value);
const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const text = value => typeof value === 'string' ? value : '';
const object = value => value && typeof value === 'object' && !Array.isArray(value);
export function workspaceState(raw={}) {
  const strings = (keys,source) => Object.fromEntries(keys.map(k=>[k,text(source?.[k])]));
  return {schemaVersion:1,activeDay:Math.max(1,Math.min(5,Number(raw.activeDay)||1)),
    lessonIds:Array.isArray(raw.lessonIds)?raw.lessonIds.filter(v=>typeof v==='string'):[],
    docs:strings(DOC_KEYS,raw.docs),
    agentConfig:{systemPrompt:text(raw.agentConfig?.systemPrompt),enabledTools:(raw.agentConfig?.enabledTools||[]).filter(t=>['search_knowledge','read_notice','build_checklist'].includes(t))},
    decisions:strings(['scope','priority','release','rationale'],raw.decisions),
    board:Array.isArray(raw.board)?copy(raw.board):[],notes:text(raw.notes),
    journey:{intent:raw.journey?.intent==='explore'?'explore':'improve',orientationSeen:raw.journey?.orientationSeen===true,
      sceneSeen:Array.isArray(raw.journey?.sceneSeen)?[...new Set(raw.journey.sceneSeen.filter(v=>typeof v==='string'))]:[],
      exploration:strings(['observation','question','proposal','reflection'],raw.journey?.exploration),
      activities:object(raw.journey?.activities)?copy(raw.journey.activities):{},portfolio:text(raw.journey?.portfolio)},
    chatDrafts:strings(ROLE_IDS,raw.chatDrafts),
    evaluationCases:Array.isArray(raw.evaluationCases)?copy(raw.evaluationCases):[],
    feedbackItems:Array.isArray(raw.feedbackItems)?copy(raw.feedbackItems):[],
    entryPrototype:strings(['title','description','example','resultHint'],raw.entryPrototype)};
}
export function readField(state,path){return path.split('.').reduce((value,key)=>value?.[key],state);}
export function writeField(state,path,value){
  const keys=path.split('.');let node=state;
  for(const key of keys.slice(0,-1))node=node[key]??=( {} );
  node[keys.at(-1)]=copy(value);
}
export function editablePaths(...states){
  const result=new Set();
  const visit=(value,path)=>{
    if(object(value)&&Object.keys(value).length){for(const [key,item] of Object.entries(value))visit(item,path?`${path}.${key}`:key);}
    else if(path!=='schemaVersion'&&path!=='journey.activities')result.add(path);
  };
  states.forEach(state=>visit(state,''));return [...result];
}
// Send only edits. In particular, a workspace scene preference never writes C's
// exploration, activities, portfolio or entry orientation back from an old copy.
export function workspacePatch(base,local){
  const patch={};
  for(const path of editablePaths(local))if(!equal(readField(base,path),readField(local,path)))writeField(patch,path,readField(local,path));
  return patch;
}
export function mergeWorkspace(base,local,remote,choices={}){
  const merged=copy(remote),conflicts=[];
  for(const path of editablePaths(base,local,remote)){
    const before=readField(base,path),here=readField(local,path),there=readField(remote,path);
    if(equal(here,before))continue;
    if(path==='journey.sceneSeen'){
      writeField(merged,path,[...new Set([...(there||[]),...(here||[])])]);continue;
    }
    if(!equal(there,before)&&!equal(here,there)){
      conflicts.push(path);if(choices[path]!=='local')continue;
    }
    writeField(merged,path,here);
  }
  return {state:merged,conflicts};
}
export function sameConfig(a,b){
  return text(a?.systemPrompt)===text(b?.systemPrompt)&&equal([...(a?.enabledTools||[])].sort(),[...(b?.enabledTools||[])].sort());
}
export function validRun(run,mode,input){
  return !!run?.id&&run.mode===mode&&run.input===input.trim()&&run.status==='succeeded'&&!run.stale&&typeof run.configVersion==='string'&&run.configVersion.length>0;
}
export function matchingPair(runs,input,localConfig,savedConfig){
  const baseline=runs.find(r=>validRun(r,'baseline',input));
  const candidate=sameConfig(localConfig,savedConfig)?runs.find(r=>validRun(r,'candidate',input)):undefined;
  return {baseline,candidate,ready:!!baseline&&!!candidate};
}
export function matchingAttempts(runs,input,localConfig,savedConfig){
  const matches=(r,mode)=>r.id&&r.mode===mode&&r.input===input.trim()&&!r.stale&&['succeeded','failed'].includes(r.status);
  // API records can share a timestamp. The persisted project revision orders
  // attempts within that timestamp without changing successful-pair selection.
  const latest=mode=>runs.filter(r=>matches(r,mode)).sort((a,b)=>(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0)||(Number(b.revision)||0)-(Number(a.revision)||0))[0];
  const baseline=latest('baseline');
  const candidate=sameConfig(localConfig,savedConfig)?latest('candidate'):undefined;
  return {baseline,candidate,ready:!!baseline&&!!candidate};
}
export function caseEvidence(item,runs,localConfig,savedConfig){
  const baseline=runs.find(r=>r.id===item.baselineRunId),candidate=runs.find(r=>r.id===item.candidateRunId);
  const matches=(r,mode)=>r?.id&&r.mode===mode&&r.input===item.input.trim()&&!r.stale&&['succeeded','failed'].includes(r.status);
  const paired=!!(matches(baseline,'baseline')&&matches(candidate,'candidate')&&sameConfig(localConfig,savedConfig));
  const canPass=paired&&validRun(baseline,'baseline',item.input)&&validRun(candidate,'candidate',item.input);
  const failed=[baseline,candidate].some(r=>r?.status==='failed');
  const checked=paired&&item.verdict!=='pending'&&!!item.notes?.trim()&&(item.verdict!=='pass'||canPass);
  return {baseline,candidate,paired,canPass,checked,passed:checked&&canPass&&item.verdict==='pass',
    label:!paired?(failed?'执行失败 · 配对不完整':'未完成有效配对'):!checked?(failed?'执行失败 · 待核查':'已运行 · 待核查'):(failed?'已核查 · 执行失败 · ':'已核查 · ')+({pass:'通过',revise:'待修订',blocked:'阻塞'})[item.verdict]};
}
