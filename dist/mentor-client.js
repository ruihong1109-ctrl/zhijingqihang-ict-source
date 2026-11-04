// Optional model enhancement. This module never writes a run or a document.
let sequence=0;
const newRequestId=()=>globalThis.crypto?.randomUUID?.()??`request-${Date.now()}-${++sequence}-${Math.random().toString(16).slice(2)}`;
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const association=c=>({requestId:c.requestId,runId:c.runId,caseId:c.caseId,caseVersion:c.caseVersion,
  taskId:c.taskId,artifactVersion:c.document?.revision??0,prototypeVersion:c.prototypeVersion??c.prototype?.version??0});
const same=(left,right)=>Object.entries(left).every(([key,value])=>right?.[key]===value);
const error=(code,message)=>Object.assign(new Error(message),{code});
const fallback=(binding,code,message)=>({ok:false,mode:'local-rules',...binding,error:{code,message}});
const actionIds=new Set(['inspect_evidence','edit_prototype','ask_colleague','write_field','confirm_decision','run_test','review_artifact','none']);
const stringIds=value=>Array.isArray(value)&&value.length<=16&&value.every(id=>typeof id==='string'&&id.length<=120);
const fieldText=value=>Array.isArray(value)?value.join('\n'):value;
const serializeDocument=d=>d?{...d,fields:object(d.fields)?Object.fromEntries(Object.entries(d.fields).map(([key,value])=>[key,fieldText(value)])):d.fields}:d;
const decisionTasks={strategy:'C05.strategy',development:'C06.agreement',release:'C08.release',interview:'C01.interview',brief:'C01.brief'};

// Snapshot A's public schema without calling getDocument or editing its state.
export function buildModelContext(store,run,{roleId='mentor',message='',docId,document,helpLevel=1,issueIds=[]}={}){
  if(!object(run))throw new TypeError('run is required');
  const taskId=run.currentTaskId;
  const selectedId=docId??(/^C04\./.test(taskId)?'D01':/^C0[56]\./.test(taskId)?'D02':/^C0[78]\./.test(taskId)?'D03':undefined);
  const documentVisible=selectedId==='D01'?(taskId==='C04.document'||/^C0[5-8]\./.test(taskId)):
    selectedId==='D02'?(['C05.document','C05.review'].includes(taskId)||/^C0[6-8]\./.test(taskId)):
    selectedId==='D03'?['C08.plan','C08.reflection'].includes(taskId):selectedId==='NOTE';
  const currentDocument=document??(selectedId&&documentVisible?run.artifacts?.[selectedId]:undefined);
  const decisions=Object.entries(run.decisions??{}).filter(([,d])=>object(d)&&d.source!=='model')
    .map(([id,d])=>({id,taskId:d.taskId??decisionTasks[id],chosenValue:typeof d.chosenValue==='string'?d.chosenValue:
      typeof d.value==='string'?d.value:JSON.stringify({draftProtection:d.draftProtection,releasePlan:d.releasePlan,dynamicSort:d.dynamicSort,costDays:d.costDays}),
      rationale:d.rationale??'',confirmedAt:d.confirmedAt??d.at??'local-record',evidenceIds:d.evidenceIds??[]}));
  const history=[];
  for(const [key,block] of Object.entries(run.conversations??{})){
    const rows=Array.isArray(block)?block:object(block)?block[roleId]:null;
    for(const row of Array.isArray(rows)?rows:[]){
      if(!object(row))continue;
      const owner=row.roleId??row.speakerId??roleId;
      if(owner!==roleId&&row.public!==true)continue;
      const common={runId:run.runId,caseId:run.caseId,taskId:row.taskId??key,roleId:owner,public:row.public===true};
      if(typeof row.message==='string')history.push({...common,role:'user',content:row.message});
      if(typeof row.reply==='string')history.push({...common,role:'assistant',content:row.reply});
      if(['user','assistant'].includes(row.role)&&typeof row.content==='string')history.push({...common,role:row.role,content:row.content});
    }
  }
  const tests=[];
  for(const [testId,block] of Object.entries(run.tests??{}))for(const row of block?.records??[]){
    if(!object(row))continue;tests.push({id:row.id,taskId:row.taskId??(testId==='deadline'?'C03.audit':'C07.report'),
      runId:run.runId,caseId:run.caseId,version:row.version,expected:row.expected,actual:row.actual,eventId:row.eventId??row.id});
  }
  const prototype=run.prototype??{};
  const result={runId:run.runId,caseId:run.caseId,caseVersion:run.caseVersion??'v09',taskId,roleId,
    playerName:store?.profile?.name??'',message,helpLevel,issueIds,decisions,history,tests,
    prototypeVersion:prototype.version??0,prototype:{strategy:prototype.strategy,draftProtection:prototype.draftProtection,
      draft:prototype.draft,labels:prototype.entries?.map(e=>({title:e.title,result:e.result})),
      outputStructure:prototype.config?.sections?.join('\n'),humanConfirmation:prototype.config?.humanConfirm?.join('\n')},
    document:serializeDocument(currentDocument)};
  return JSON.parse(JSON.stringify(result));
}
function readSuccess(data,snapshot,kind){
  const bind=association(snapshot);
  if(!same(bind,data))throw error('STALE_RESPONSE','回复属于另一任务或版本，已忽略。');
  const allowed=[...Object.keys(bind),'ok','mode','text',...(kind==='chat'?['addressedIssueIds','clarificationNeeded','suggestedAction','evidenceIds']:['feedback'])];
  if(data.ok!==true||data.mode!=='live'||Object.keys(data).some(k=>!allowed.includes(k))||typeof data.text!=='string'||!data.text.trim()||data.text.length>1800)
    throw error('INVALID_MODEL_RESPONSE','模型回复结构无效，已忽略。');
  if(kind==='chat'){
    if(!stringIds(data.addressedIssueIds)||!stringIds(data.evidenceIds)||typeof data.clarificationNeeded!=='boolean'||!actionIds.has(data.suggestedAction))
      throw error('INVALID_MODEL_RESPONSE','模型回复结构无效，已忽略。');
    return {ok:true,mode:'live',...bind,text:data.text,addressedIssueIds:data.addressedIssueIds,
      clarificationNeeded:data.clarificationNeeded,suggestedAction:data.suggestedAction,evidenceIds:data.evidenceIds};
  }
  if(!Array.isArray(data.feedback)||data.feedback.length>12)throw error('INVALID_MODEL_RESPONSE','审阅反馈结构无效。');
  const feedback=data.feedback.map(item=>{
    if(!object(item)||Object.keys(item).some(k=>!['fieldId','kind','quote','evidenceIds','reason'].includes(k))||
      !Object.hasOwn(snapshot.document?.fields??{},item.fieldId)||!['error','missing','suggestion'].includes(item.kind)||
      typeof item.quote!=='string'||item.quote.length>600||!snapshot.document.fields[item.fieldId].includes(item.quote)||
      typeof item.reason!=='string'||!item.reason.trim()||item.reason.length>1200||!stringIds(item.evidenceIds))
      throw error('INVALID_MODEL_RESPONSE','审阅反馈与当前文档不一致。');
    return {fieldId:item.fieldId,kind:item.kind,quote:item.quote,evidenceIds:item.evidenceIds,reason:item.reason};
  });
  return {ok:true,mode:'live',...bind,text:data.text,feedback};
}

export function createMentorClient({baseUrl='',fetchImpl=globalThis.fetch,timeoutMs=25000}={}){
  const base=baseUrl.replace(/\/$/,'');const active=new Set();
  const duration=Number.isFinite(timeoutMs)&&timeoutMs>0?Math.min(timeoutMs,60000):25000;
  const localOnly=()=>!base&&globalThis.location?.protocol==='file:';
  async function perform(route,context={},options={}){
    let snapshot,binding={},key,ownsRequest=false,sourceFingerprint;
    try{
      if(route!=='status'){
        if(!object(context))throw error('INVALID_REQUEST','请求上下文无效。');
        // No requestId or draft mutations on the caller's object.
        sourceFingerprint=JSON.stringify(context);
        snapshot=JSON.parse(JSON.stringify({...context,document:serializeDocument(context.document),requestId:context.requestId||newRequestId()}));
        binding=association(snapshot);
        key=`${route}:${JSON.stringify({...snapshot,requestId:undefined})}`;
        if(active.has(key))return fallback(binding,'REQUEST_IN_PROGRESS','这条消息仍在处理。');
      }
      if(localOnly())return fallback(binding,'OFFLINE','离线体验使用本地规则；开放文字待进一步审阅。');
      if(typeof fetchImpl!=='function')return fallback(binding,'OFFLINE','模型服务不可用，可以继续本地规则练习。');
      if(options.signal?.aborted)return fallback(binding,'CANCELLED','请求已取消，输入已保留。');
      if(key){active.add(key);ownsRequest=true;}
      const controller=new AbortController();let timer,externalCancel;
      const cancelled=new Promise((_resolve,reject)=>{
        externalCancel=()=>{controller.abort();reject(error('CANCELLED','请求已取消，输入已保留。'));};
        options.signal?.addEventListener('abort',externalCancel,{once:true});
        timer=setTimeout(()=>{controller.abort();reject(error('MODEL_TIMEOUT','模型请求超时，输入已保留，可重试。'));},duration);
      });
      try{
        const operation=(async()=>{
          const response=await fetchImpl(`${base}/api/apprentice/${route}`,{
            method:route==='status'?'GET':'POST',headers:route==='status'?undefined:{'content-type':'application/json'},
            body:route==='status'?undefined:JSON.stringify(snapshot),signal:controller.signal,cache:'no-store'
          });
          const raw=await response.text();if(raw.length>65536)throw error('INVALID_MODEL_RESPONSE','服务回复过长。');
          let data;try{data=JSON.parse(raw);}catch{throw error('INVALID_MODEL_RESPONSE','服务回复格式无效。');}
          if(!object(data))throw error('INVALID_MODEL_RESPONSE','服务回复格式无效。');
          if(!response.ok||data.ok!==true){
            return fallback(binding,typeof data.error?.code==='string'?data.error.code:'MODEL_UNAVAILABLE',
              typeof data.error?.message==='string'?data.error.message.slice(0,600):'模型服务暂不可用，可继续规则练习。');
          }
          if(route==='status'){
            if(typeof data.configured!=='boolean'||typeof data.live!=='boolean'||typeof data.contentReviewAvailable!=='boolean')
              throw error('INVALID_MODEL_RESPONSE','模型状态格式无效。');
            return {ok:true,mode:data.configured?'live':'local-rules',configured:data.configured,live:data.live,
              contentReviewAvailable:data.contentReviewAvailable,lastSuccessAt:data.lastSuccessAt??null,promptVersion:data.promptVersion};
          }
          if(JSON.stringify(context)!==sourceFingerprint)
            throw error('STALE_RESPONSE','任务或文档已变化，迟到的回复已忽略。');
          return readSuccess(data,snapshot,route);
        })();
        return await Promise.race([operation,cancelled]);
      }finally{clearTimeout(timer);options.signal?.removeEventListener('abort',externalCancel);}
    }catch(e){return fallback(binding,e.code||'MODEL_UNAVAILABLE',e.code?e.message:'模型服务暂不可用，输入已保留，可继续规则练习。');}
    finally{if(ownsRequest)active.delete(key);}
  }
  return {getModelStatus:()=>perform('status'),askColleague:(context,options={})=>perform('chat',context,options),
    requestDocumentReview:(context,options={})=>perform('review',context,options)};
}
const defaultClient=createMentorClient();
export const getModelStatus=()=>defaultClient.getModelStatus();
export const askColleague=(context,{signal}={})=>defaultClient.askColleague(context,{signal});
export const requestDocumentReview=(context,{signal}={})=>defaultClient.requestDocumentReview(context,{signal});
