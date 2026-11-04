import {freshProfile,normaliseProfile,validateName,AVATARS} from './apprentice-narrative.js';
import {assessColleagueMessage} from './apprentice-engine.js';
import {compactRunRecords} from './apprentice-missions.js';
import {freshLearning} from './apprentice-learning.js';
import {STEPS,TASKS,KNOWN_FACTS,CAMPUS_CASE,MISSION_DEFINITIONS} from './apprentice-data.js';

export const STORE_KEY='first-shift-careers-v3';
export const LEGACY_KEY='first-shift-apprentice-v2';
const stamp=()=>new Date().toISOString();
const copy=value=>JSON.parse(JSON.stringify(value));
const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
let sequence=0;
const uid=()=>globalThis.crypto?.randomUUID?.()||`run-${Date.now().toString(36)}-${(++sequence).toString(36)}-${Math.random().toString(36).slice(2)}`;
export function createStore(){return {schemaVersion:3,profile:freshProfile(),preferences:{motion:'system',sound:false,dialoguePace:'manual',guidanceLevel:1},activeRunId:null,runs:{},migration:null};}
export function startRun(store,{careerId='pm',caseId='campus-agent',mode='learner'}={}){
 const runId=uid(),campus=caseId==='campus-agent',at=stamp();
 const run={runId,careerId,caseId,caseVersion:'v09',case:campus?copy(CAMPUS_CASE):{id:caseId,careerId},mode:mode==='presentation'?'presentation':'learner',status:'active',currentTaskId:campus?'C00.profile':null,tasks:{},answers:{},facts:campus?{...copy(KNOWN_FACTS),profileRegistered:!!store.profile?.registered,citations:[],learning:freshLearning(),budgetRevision:0}: {},decisions:{},artifacts:{},conversations:{},prototype:{draft:'',result:null,sent:0,version:1,configRevision:0,entries:copy(TASKS),config:null,strategy:null,draftProtection:'confirm-replace',savedDrafts:[],history:[],pendingEntry:null,deadlineFixed:false,bindingFixed:false,auditCandidate:false},tests:{},sceneHistory:[],sceneCursor:{},assistanceUsed:[],events:[],createdAt:at,updatedAt:at};
 if(campus)run.tasks['C00.profile']={status:'current',reachedAt:at,attempts:0,evidenceIds:[]};
 store.runs??={};store.runs[runId]=run;store.activeRunId=runId;return run;
}
export function getActiveRun(store){return store?.runs?.[store.activeRunId]||null;}
export function setActiveRun(store,runId){if(!Object.hasOwn(store.runs||{},runId))return {ok:false,error:'找不到这次体验，请选择已有记录。'};store.activeRunId=runId;return {ok:true};}
export function updateProfile(store,raw={}){
 const name=validateName(raw.name??store.profile?.name);if(!name.ok)return name;
 if(raw.registered===false)return {ok:false,error:'请明确确认称呼。'};
 if(raw.avatar!==undefined&&!AVATARS.some(a=>a.id===raw.avatar))return {ok:false,error:'请选择已有工牌图案。'};
 store.profile={name:name.name,avatar:raw.avatar||store.profile?.avatar||'leaf',registered:true};
 for(const run of Object.values(store.runs||{})){run.facts??={};run.facts.profileRegistered=true;}
 return {ok:true};
}
function normaliseStore(raw){
 if(!object(raw)||raw.schemaVersion!==3||!object(raw.runs))throw new Error('存档结构不正确；原始内容保留在原存储键。');
 const store={...createStore(),...raw,profile:normaliseProfile(raw.profile),preferences:{...createStore().preferences,...raw.preferences},runs:{}};
 for(const [id,value] of Object.entries(raw.runs)){
  if(!object(value)||value.runId!==id){store.migration={...(raw.migration||{}),error:'部分体验字段异常，已阻止覆盖原始存档供恢复。',recoveryKey:STORE_KEY,rawText:JSON.stringify(raw),blockedWrite:true};continue;}
  const seed=createStore();seed.profile=store.profile;const base=startRun(seed,{careerId:value.careerId,caseId:value.caseId,mode:value.mode});
  const run={...base,...value};
  for(const key of ['tasks','answers','facts','decisions','artifacts','conversations','prototype','tests','sceneCursor'])run[key]=object(value[key])?{...base[key],...value[key]}:base[key];
  for(const key of ['sceneHistory','assistanceUsed','events'])run[key]=Array.isArray(value[key])?value[key]:[];
  if(run.caseId==='campus-agent'&&!MISSION_DEFINITIONS.some(t=>t.id===run.currentTaskId)){run.currentTaskId='C00.profile';run.recovery={error:'任务位置异常，原有文字与产物已保留。'};}
  compactRunRecords(run);store.runs[id]=run;
 }
 if(!Object.hasOwn(store.runs,store.activeRunId))store.activeRunId=Object.keys(store.runs)[0]||null;
 return store;
}
const LEGACY_MAP={welcome:'C00.profile',role:'C00.profile','ai-basics':'C00.fact-check','agent-parts':'C00.components','agent-loop':'C00.components','agent-lab':'C00.budget',need:'C01.interview',brief:'C01.brief',boundary:'C02.configure',prototype:'C02.try','agent-framework':'C02.review',review:'C02.review',test:'C03.audit',release:'C03.wrap',bridge:'C04.try',metrics:'C04.data',interviews:'C04.interviews',solution:'C05.strategy',panel:'C05.preview',review2:'C05.review',development:'C06.agreement',audit:'C07.report',validation:'C08.plan',finish:'C08.reflection'};
function migrateV2(raw,sourceText){
 if(!object(raw)||raw.version!==2)throw new Error('旧档版本或结构不正确；请保留原始存档。');
 const store=createStore();store.profile=normaliseProfile(raw.profile);const run=startRun(store);
 run.legacy={sourceKey:LEGACY_KEY,sourceVersion:2,raw:copy(raw),rawText:sourceText,requiresSupplement:true};
 const index=Math.min(STEPS.length-1,Math.max(0,Math.floor(Number(raw.index)||0))),unlocked=Math.max(index,Math.min(STEPS.length-1,Math.max(0,Math.floor(Number(raw.unlocked)||0))));
 run.currentTaskId=LEGACY_MAP[STEPS[index].id];
 const high=MISSION_DEFINITIONS.findIndex(t=>t.id===LEGACY_MAP[STEPS[unlocked].id]);
 MISSION_DEFINITIONS.slice(0,high+1).forEach(t=>{run.tasks[t.id]={status:t.id===run.currentTaskId?'current':'legacy',reachedAt:stamp(),attempts:0,evidenceIds:[],source:'v2'};});
 run.answers=object(raw.answers)?copy(raw.answers):{};
 run.facts.learning={...freshLearning(),...(object(raw.learning)?copy(raw.learning):{})};
 run.sceneHistory=(raw.story?.seen||[]).map(sceneId=>({sceneId,source:'v2'}));run.sceneCursor=copy(raw.story?.cursor||{});
 run.conversations.legacy=copy(raw.chats||{});
 for(const [step,taskId] of [['review','C02.review'],['review2','C05.review']]){
  run.conversations[taskId]={};
  for(const role of ['design','eng']){
   const messages=(Array.isArray(raw.chats?.[step]?.[role])?raw.chats[step][role]:[]).filter(m=>m&&typeof m.message==='string').map(m=>({...copy(m),...assessColleagueMessage(step,role,m.message),source:'v2',taskId,freeTextReviewStatus:'pending'}));
   run.conversations[taskId][role]={messages,confirmedTopics:[...new Set(messages.filter(m=>!m.conflict).flatMap(m=>m.topics))]};
  }
 }
 const lab=run.facts.learning;
 if(lab.labResult?.ok&&['material','snack','reserve'].every(k=>String(lab.lab[k]).trim()!==''&&Number(lab.lab[k])===lab.labResult.items?.[k]))lab.calculatedRevision=run.facts.budgetRevision;
run.events=Array.isArray(raw.events)?copy(raw.events):[];
 Object.assign(run.prototype,copy(raw.prototype||{}));
 if(raw.labels?.length===3)run.prototype.entries.forEach((t,i)=>{t.title=String(raw.labels[i]);});
 if(raw.answers?.solution==='panel'){run.decisions.strategy={value:'task-cards',rationale:'旧版任务面板',source:'v2'};run.prototype.strategy='task-cards';}
 if(raw.answers?.development==='confirm'){run.decisions.development={draftProtection:'confirm-replace',costDays:3,releasePlan:'on-time',dynamicSort:false,source:'v2'};run.prototype.draftProtection='confirm-replace';}
 run.artifacts.notes={docId:'notes',revision:1,fields:{brief:raw.answers?.brief||'',problem:raw.answers?.problem||'',reflection:raw.reflection||''},source:'v2',legacyChecks:copy(raw.checks||{}),legacyAudit:copy(raw.audit||{}),saved:!!raw.checks?.deadlineRetested};
 const checks=raw.checks||{},audit=raw.audit||{};
 if(checks.deadlineReported&&checks.deadlineFixed&&checks.deadlineRetested){
  run.prototype.deadlineFixed=true;
  run.tests.deadline={records:[{id:'legacy-deadline',testId:'deadline',source:'v2',version:run.prototype.version,legacyVerification:true,passed:true,input:TASKS[2].prompt,expected:'截止日期来源于公告；缺失则待确认',actual:'旧版记录：已按原公告复测通过',evidenceRaw:copy(checks),at:stamp()}],report:{source:'v2',steps:'旧版日期问题报告',priority:'P1'},fixedVersion:run.prototype.version};
 }
 if(audit.reported&&audit.fixed&&audit.retested&&(!audit.actual||audit.actual==='summary')){
  run.prototype.bindingFixed=true;
  run.tests.binding={records:[{id:'legacy-binding',testId:'binding',source:'v2',version:run.prototype.version,legacyVerification:true,passed:true,input:audit.draft||null,expected:'公告入口绑定公告任务',actual:audit.actual||'旧版记录：公告入口复测通过',evidenceRaw:copy(audit),at:stamp()}],report:{source:'v2',steps:'旧版公告入口报告',priority:'P1'},fixedVersion:run.prototype.version};
 }
 if(raw.prototype?.result?.ok&&raw.prototype?.lastStep==='prototype')run.prototype.history.push({id:'legacy-prototype',source:'v2',taskId:'C02.try',configRevision:0,version:1,result:copy(raw.prototype.result),input:raw.prototype.draft||'',at:stamp()});
 if(raw.prototype?.result?.ok&&raw.prototype?.lastStep==='bridge')run.prototype.history.push({id:'legacy-capability',source:'v2',taskId:'C04.try',configRevision:0,version:1,result:copy(raw.prototype.result),input:raw.prototype.draft||'',at:stamp()});
 // Legacy facts remain available as explicit evidence; no invented content review or new test pass.
 run.facts.legacyChecks=copy(raw.checks||{});run.facts.legacyAudit=copy(raw.audit||{});
 store.migration={sourceVersion:2,sourceKey:LEGACY_KEY,status:'pending',recoveryKey:LEGACY_KEY,completedAt:null};return store;
}
function storageOrDefault(storage){if(storage)return storage;try{return globalThis.localStorage;}catch{return null;}}
export function saveStore(store,storage){
 if(store?.migration?.blockedWrite)return {ok:false,error:'原始存档需要恢复，已阻止自动覆盖；请先导出当前输入与原始备份。'};
 const target=storageOrDefault(storage);if(!target)return {ok:false,error:'当前环境无法保存；请导出工作记录保留输入。'};
 try{for(const run of Object.values(store.runs||{}))compactRunRecords(run);const serialized=JSON.stringify(store);target.setItem(STORE_KEY,serialized);if(target.getItem(STORE_KEY)!==serialized)throw new Error('写入后核对不一致');return {ok:true};}catch(error){return {ok:false,error:`存档未写入，当前输入仍保留：${error.message}`};}
}
export function loadStore(storage){
 let recoveryKey=STORE_KEY,rawText=null;
 const target=storageOrDefault(storage);if(!target){const s=createStore();s.migration={error:'无法读取浏览器存档。',recoveryKey:STORE_KEY};return s;}
 try{
  const current=target.getItem(STORE_KEY);rawText=current;if(current)return normaliseStore(JSON.parse(current));
  recoveryKey=LEGACY_KEY;const previous=target.getItem(LEGACY_KEY);rawText=previous;if(!previous)return createStore();
  const store=migrateV2(JSON.parse(previous),previous),saved=saveStore(store,target);
  if(saved.ok){store.migration.status='completed';store.migration.completedAt=stamp();const verified=saveStore(store,target);if(!verified.ok){store.migration.status='pending';store.migration.error=verified.error;}}
  else store.migration.error=saved.error;
  return store;
 }catch(error){const s=createStore();s.migration={status:'recovery-needed',error:`读取失败：${error.message}`,recoveryKey,rawText,blockedWrite:true};return s;}
}
