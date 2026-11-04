import {EVIDENCE} from './apprentice-data.js';
import {isTentative,claimsCausality,unnegated} from './apprentice-learning.js';
const template=(id,title,chapterId,fields)=>({id,docId:id,title,chapterId,fields,requiredFields:fields});
export const DOCUMENT_TEMPLATES=[
 template('D01','问题分析','C04',['observations','evidence','hypothesis','validation']),
 template('D02','需求说明','C05',['goal','strategy','interaction','scope','acceptance']),
 template('D03','验收与复盘','C08',['defects','retest','releaseDecision','measurementPlan','reflection']),
 ...Object.entries({metric:['指标与目标','数据与计算','判断与建议','风险与验证'],interview:['对象与目标','事实与原话','问题与假设','后续跟进'],prd:['背景与目标','方案与范围','流程与异常','验收与风险'],design:['用户与卡点','方案与原则','关键状态','走查与交付'],bug:['环境与现象','复现与日志','修复与边界','回归与回滚'],operations:['客户现状','诉求与影响','执行与负责人','指标与复核'],hr:['岗位标准','事实与判断','协作与进度','结果复核'],marketing:['受众与目标','渠道与主张','计划与依赖','归因与预算'],summary:['目标与范围','事实与完成','取舍与遗留','下一步验证']}).map(([id,fields])=>template(id,{metric:'数据分析',interview:'访谈记录',prd:'需求文档',design:'设计说明',bug:'缺陷记录',operations:'运营计划',hr:'招聘记录',marketing:'营销计划',summary:'工作总结'}[id],null,fields))
];
const clone=v=>JSON.parse(JSON.stringify(v));
const text=v=>Array.isArray(v)?v.join('\n'):v&&typeof v==='object'?JSON.stringify(v,null,2):String(v??'');
const ids=v=>Array.isArray(v)?v:text(v).split(/[\s,，;；]+/).filter(Boolean);
export const DOCUMENT_HISTORY_POLICY=Object.freeze({draftCheckpointInterval:20,draftCheckpointLimit:12,submittedVersions:'all',editInputs:'events',currentInput:'fields'});
const versionKey=snapshot=>JSON.stringify([snapshot.revision,snapshot.fields,snapshot.citations||[],snapshot.decisionRefs||[]]);
function versionSnapshot(doc,checkpoint){
 return {revision:doc.revision,fields:clone(doc.fields),citations:clone(doc.citations||[]),decisionRefs:clone(doc.decisionRefs||[]),dependencies:clone(doc.dependencies||{}),reviewStatus:doc.reviewStatus,reviewedRevision:doc.reviewedRevision,freeTextReviewStatus:doc.freeTextReviewStatus||'pending',submitted:doc.submittedRevision===doc.revision,checkpoint,at:new Date().toISOString()};
}
export function compactDocumentHistory(doc){
 if(!doc||!doc.fields)return;
 const history=Array.isArray(doc.history)?doc.history:[],submitted=new Map(),drafts=[];
 let oldDraftCount=0;
 for(let i=0;i<history.length;i++){
  const snapshot=history[i];if(!snapshot||!snapshot.fields)continue;
  if(snapshot.submitted){
   const key=versionKey(snapshot),existing=submitted.get(key);
   // A repeated submission/edit snapshot is the same artifact. Distinct contents
   // with the same revision are retained as separate archives for recovery.
   if(!existing||existing.checkpoint!=='submitted'&&snapshot.checkpoint==='submitted')submitted.set(key,snapshot);
  }else{
   oldDraftCount++;
   if(snapshot.checkpoint||snapshot.reviewStatus==='reviewed'||snapshot.revision%DOCUMENT_HISTORY_POLICY.draftCheckpointInterval===0||i===history.length-1)drafts.push(snapshot);
  }
 }
 const selected=drafts.slice(-DOCUMENT_HISTORY_POLICY.draftCheckpointLimit);
 doc.history=[...submitted.values(),...selected].sort((a,b)=>a.revision-b.revision);
 doc.historyPolicy={...DOCUMENT_HISTORY_POLICY};
 doc.historySummary??={coalescedDraftCheckpoints:0};
 doc.historySummary.coalescedDraftCheckpoints+=oldDraftCount-selected.length;
}
function rememberVersion(doc,checkpoint){
 doc.history??=[];
 const snapshot=versionSnapshot(doc,checkpoint);
 if(!snapshot.submitted&&checkpoint==='latest-draft'){
  const count=doc.history.filter(h=>!h.submitted&&h.checkpoint==='latest-draft').length;
  doc.history=doc.history.filter(h=>h.submitted||h.checkpoint!=='latest-draft');
  doc.historySummary??={coalescedDraftCheckpoints:0};doc.historySummary.coalescedDraftCheckpoints+=count;
 }
 const key=versionKey(snapshot),existing=doc.history.findIndex(h=>versionKey(h)===key);
 if(existing<0)doc.history.push(snapshot);
 else if(!doc.history[existing].submitted)doc.history[existing]=snapshot;
 compactDocumentHistory(doc);
}
export function recoverSubmittedVersions(doc,previous){
 if(!doc?.fields||!previous?.fields)return;
 const candidates=(previous.history||[]).filter(h=>h?.submitted&&h.fields);
 if(previous.submittedRevision===previous.revision)candidates.push(versionSnapshot(previous,'submitted'));
 const keys=new Set((doc.history||[]).filter(h=>h.submitted).map(versionKey));
 doc.history??=[];
 for(const snapshot of candidates){const key=versionKey(snapshot);if(!keys.has(key)){doc.history.push(clone(snapshot));keys.add(key);}}
}
export function getDocument(run,docId){
 const t=DOCUMENT_TEMPLATES.find(t=>t.id===docId);if(!run||!t)return null;
 run.artifacts??={};return run.artifacts[docId]??= {docId,runId:run.runId,chapterId:t.chapterId,title:t.title,revision:1,fields:Object.fromEntries(t.fields.map(f=>[f,''])),citations:[],decisionRefs:[],reviewedRevision:null,reviewStatus:'draft',submittedRevision:null,history:[],historyPolicy:{...DOCUMENT_HISTORY_POLICY},historySummary:{coalescedDraftCheckpoints:0},freeTextReviewStatus:'pending',dependencies:{}};
}
export function reopenTasks(run,taskIds){
 for(const id of taskIds){if(run.tasks?.[id]){run.tasks[id].status='needs-confirmation';delete run.tasks[id].completedAt;}}
 if(run.status==='completed'){run.status='active';delete run.completedAt;const reached=taskIds.find(id=>run.tasks?.[id]);if(reached)run.currentTaskId=reached;}
}
export function invalidateDocument(run,docId,reason,fields=[]){
 const doc=run.artifacts?.[docId];if(!doc)return;
 doc.reviewedRevision=null;doc.reviewStatus='stale';doc.staleReason=reason;doc.pendingFields=[...new Set([...(doc.pendingFields||[]),...fields])];
}
export function invalidateTests(run,testIds){
 run.prototype.requirementsRevision??={};
 for(const id of testIds)run.prototype.requirementsRevision[id]=(run.prototype.requirementsRevision[id]||0)+1;
 invalidateDocument(run,'D03','验收约定已更新，需要引用对应的新复测',['retest']);
 reopenTasks(run,['C07.retest','C08.release','C08.plan','C08.reflection']);if(run.decisions.release)run.decisions.release.stale=true;
}
export function editDocument(run,docId,field,value){
 const doc=getDocument(run,docId),t=DOCUMENT_TEMPLATES.find(t=>t.id===docId);
 if(!doc||!t.fields.includes(field))return {ok:false,error:'找不到这个文档字段。'};
 if(typeof value!=='string'&&!(Array.isArray(value)&&value.every(v=>typeof v==='string')))return {ok:false,error:'文档字段应为文字或文字数组。'};
 if(JSON.stringify(doc.fields[field])===JSON.stringify(value))return {ok:true,changed:false,document:doc};
 rememberVersion(doc,doc.submittedRevision===doc.revision?'submitted':doc.reviewedRevision===doc.revision?'reviewed':doc.revision%DOCUMENT_HISTORY_POLICY.draftCheckpointInterval===0?'interval':'latest-draft');
 doc.fields[field]=clone(value);doc.revision++;doc.reviewedRevision=null;doc.reviewStatus=doc.submittedRevision?'stale':'draft';doc.freeTextReviewStatus='pending';
 if(field==='evidence')doc.citations=ids(value);
 if(docId==='D01'){invalidateDocument(run,'D02','问题或依据已修改，请重新确认目标与范围',['goal','scope']);reopenTasks(run,['C04.document','C05.document','C05.review','C06.document','C08.plan','C08.reflection']);invalidateDocument(run,'D03','上游问题已更新，请确认发布范围',['releaseDecision']);}
 if(docId==='D02'){reopenTasks(run,['C05.document','C05.review','C06.document','C08.plan','C08.reflection']);if(['strategy','interaction','acceptance'].includes(field))invalidateTests(run,['binding','draft-protection']);}
 if(docId==='D03')reopenTasks(run,['C08.plan','C08.reflection']);
 run.updatedAt=new Date().toISOString();return {ok:true,changed:true,document:doc};
}
export function currentTest(run,id){
 const block=run.tests?.[id],records=block?.records||[],rev=run.prototype?.requirementsRevision?.[id]||0;
 return [...records].reverse().find(r=>(id==='deadline'?r.version>=(block.fixedVersion||1):r.version===run.prototype.version&&(r.requirementsRevision||0)===rev))||null;
}
export function passedTest(run,id){const t=currentTest(run,id);return !!(t?.passed&&(run.tests[id].report||id==='draft-protection'));}
export function documentIssues(run,docId,{final=false}={}){
 const doc=getDocument(run,docId);if(!doc)return [{field:'document',message:'找不到文档。',targetId:`document-${docId}`}];
 const f=doc.fields,issues=[],add=(field,message)=>issues.push({field,message,targetId:`document-${docId}-${field}`});
 const t=DOCUMENT_TEMPLATES.find(t=>t.id===docId);
 for(const field of t.requiredFields){if(docId==='D03'&&field==='reflection'&&!final)continue;if(!text(f[field]).trim())add(field,'请补充这一项；对应事实和决定在当前任务材料中。');}
 const prose=Object.entries(f).filter(([k])=>!['evidence','strategy','retest'].includes(k)).map(([,v])=>text(v).trim()).filter(Boolean);
 if(prose.length>1&&new Set(prose).size===1)add(t.fields[0],'各字段重复同一句话，请分别记录事实、决定与验证。');
 if(docId==='D01'){
  const citations=ids(f.evidence),known=citations.map(id=>EVIDENCE.find(e=>e.id===id)).filter(Boolean),used=run.facts.citations||[];
  if(!known.some(e=>e.kind==='metrics'))add('evidence','引用一项使用记录，如metrics-total：48/150条提问。');
  if(!known.some(e=>e.kind==='interview'&&e.id.startsWith('interview-')))add('evidence','引用一段本章访谈，说明入口障碍的出处。');
  if(citations.some(id=>!used.includes(id)))add('evidence','有未在材料中选取的来源，请先回到证据页引用。');
  const whole=Object.values(f).map(text).join('\n');
  if(/150\s*(人|位|名)/.test(whole))add('observations','150的单位是提问条数，请修改人数口径。');
  if([...whole.matchAll(/(\d+(?:\.\d+)?)\s*%/g)].some(m=>![32,68,14].includes(Number(m[1]))))add('evidence','比例与材料不一致，总体为48/150=32%，分组为34/50、14/100。');
  if(!/入口|聊天框|任务|能力|活动/.test(text(f.observations)))add('observations','描述用户在校园助手中的具体障碍，例如未发现任务入口。');
  if(!isTentative(text(f.hypothesis)))add('hypothesis','请把未被证据证实的原因标为假设或待验证。');
  if(claimsCausality(text(f.hypothesis)))add('hypothesis','分组差异不能证明因果，请记录待验证的原因。');
  if(!/用户|发起|任务|可用|失败/.test(text(f.validation))||!/比较|验证|观察|访谈|测试/.test(text(f.validation)))add('validation','说明怎样比较用户行为或访谈验证该假设。');
 }else if(docId==='D02'){
  if(run.artifacts.D01&&!isDocumentCurrent(run,'D01',{submitted:true}))add('goal','上游D01已修改，请先检查并提交其当前版本，再确认目标与范围。');
  if(!/用户|任务|入口|活动/.test(text(f.goal)))add('goal','目标需对应用户发现能力或发起任务的障碍。');
  if(f.strategy!==run.decisions.strategy?.value||f.strategy!==run.prototype.strategy)add('strategy','文档方案须与当前可操作原型一致。');
  const interaction=text(f.interaction);
  if(!/草稿|输入框/.test(interaction)||!/用户|自己/.test(interaction)||!/发送/.test(interaction))add('interaction','写清点击放入草稿、用户修改后发送的行为。');
  if(unnegated(interaction,/(?:直接|自动|立即)(?:发|发送)/))add('interaction','直接自动发送与已约定的用户确认发送冲突。');
  const agreement=run.decisions.development;
  if(agreement){
   if(agreement.draftProtection==='confirm-replace'&&!/确认替换|确认后.*替换/.test(interaction))add('interaction','研发约定为确认替换，请写清原文、确认和取消的行为。');
   if(agreement.draftProtection==='new-draft'&&!/另开|新草稿/.test(interaction))add('interaction','研发约定为保留原文另开草稿，请更新此字段。');
  }
  const scope=text(f.scope),cost=agreement?.costDays||3;
  if(!/范围|只做|本期|不做/.test(scope)||!(new RegExp(`${cost}\\s*(?:日|天)`)).test(scope))add('scope',`说明本期范围和同一成本表：入口1.5日+草稿保护0.5日+联调验收1日，共${cost}日。`);
  if(agreement?.dynamicSort&&(!/排序/.test(scope)||!/延期|4\.5/.test(scope)))add('scope','动态排序另需1.5日，请写明4.5日与延期。');
  const criteria=Array.isArray(f.acceptance)?f.acceptance:text(f.acceptance).split(/[\n;；]+/).filter(Boolean);
  if(new Set(criteria.map(x=>x.trim())).size<2)add('acceptance','至少记录两条不同的可操作验收标准。');
  if(criteria.filter(x=>/点击|发送|缺|草稿|取消|关闭|输入/.test(x)&&/填|得|补问|保留|返回|确认|可|仍/.test(x)).length<2)add('acceptance','验收应包含操作与可观察结果，例如点击公告填入公告、缺输入时补问。');
 }else if(docId==='D03'){
  const refs=ids(f.retest),records=Object.values(run.tests||{}).flatMap(x=>x.records||[]),release=run.decisions.release;
  if(refs.some(id=>!records.some(r=>r.id===id)))add('retest','引用实际测试记录ID，不能填写未执行的复测。');
  if(release?.value==='release'&&(!passedTest(run,'binding')||!passedTest(run,'draft-protection')))add('retest','绑定和草稿保护需按当前约定实际复测通过。');
  for(const id of ['binding','draft-protection']){
   const latest=currentTest(run,id);if(release?.value==='release'&&(!latest||!refs.includes(latest.id)))add('retest',`请引用当前${id}复测记录。`);
  }
  if(!release)add('releaseDecision','先根据阻塞项明确选择发布或延期。');
  if(release?.value==='delay'&&/已发布|全部通过|全部解决/.test(text(f.releaseDecision)))add('releaseDecision','当前决定是延期，请写明仍待处理的阻塞项。');
  if(!/绑定|公告|草稿|缺陷/.test(text(f.defects)))add('defects','记录当前实际缺陷及其优先级或影响。');
  const plan=text(f.measurementPlan);
  if(!/发起|点击|发送/.test(plan)||!/交付|可用|结果/.test(plan)||!/失败/.test(plan))add('measurementPlan','观察计划需包括任务发起、交付可用和失败情况。');
  if(/已(?:增长|提升)|增长了|提升了|提高了/.test(plan))add('measurementPlan','目前没有上线观测结果，请把增长写为待验证指标。');
 }else{
  const topics={metric:/数据|指标|比例|分母/,interview:/访谈|用户|原话/,prd:/需求|用户|范围/,design:/用户|流程|权限|界面/,bug:/报错|空值|复现|缺陷/,operations:/客户|分组|跟进/,hr:/岗位|候选|面试/,marketing:/渠道|预算|活动|线索/,summary:/完成|工作|目标|验证/};
  if(!topics[docId]?.test(Object.values(f).map(text).join('\n')))add(t.fields[0],'请引用本职业实际操作和相关材料。');
 }
 return issues;
}
export function reviewDocument(run,docId){
 const doc=getDocument(run,docId);if(!doc)return {ok:false,canSubmit:false,missingItems:['找不到文档'],issues:[]};
 const issues=documentIssues(run,docId);doc.reviewedRevision=issues.length?null:doc.revision;doc.reviewStatus=issues.length?'needs_revision':'reviewed';doc.freeTextReviewStatus='pending';doc.issues=issues;
 if(!issues.length){doc.pendingFields=[];doc.staleReason=null;doc.dependencies={d01Revision:run.artifacts.D01?.revision,prototypeRevision:run.prototype.configRevision,development:JSON.stringify(run.decisions.development||{})};rememberVersion(doc,'reviewed');}
 return {ok:true,canSubmit:!issues.length,missingItems:issues.map(x=>x.message),issues,document:doc,mode:'local-rules',freeTextReviewStatus:'pending'};
}
export function isDocumentCurrent(run,docId,{submitted=false}={}){
 const doc=getDocument(run,docId);return !!doc&&doc.reviewedRevision===doc.revision&&(!submitted||doc.submittedRevision===doc.revision)&&doc.reviewStatus!=='stale'&&documentIssues(run,docId).length===0;
}
export function submitDocument(run,docId){
 const doc=getDocument(run,docId);if(!doc)return {ok:false,error:'找不到文档。'};
 const issues=documentIssues(run,docId,{final:docId==='D03'});
 if(issues.length||doc.reviewedRevision!==doc.revision||doc.reviewStatus==='stale')return {ok:false,error:'当前版本仍需规则检查或修改。',missingItems:issues.length?issues.map(x=>x.message):['请对当前版本重新做规则检查'],document:doc};
 if(doc.submittedRevision===doc.revision&&doc.reviewStatus==='submitted')return {ok:true,changed:false,document:doc};
 doc.submittedRevision=doc.revision;doc.reviewStatus='submitted';rememberVersion(doc,'submitted');
 return {ok:true,changed:true,document:doc};
}
const esc=v=>text(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FIELD_LABELS={observations:'观察到的现象',evidence:'证据与来源',hypothesis:'原因假设',validation:'验证方法',goal:'目标',strategy:'入口方案',interaction:'交互与边界',scope:'范围与成本',acceptance:'验收标准',defects:'缺陷与影响',retest:'修复与复测',releaseDecision:'发布决定',measurementPlan:'后续观察计划',reflection:'个人回顾',brief:'用户需求',problem:'问题记录',budget:'费用核算',booking:'场地预约核验'};
const exportFields=fields=>Object.entries(fields).map(([key,value])=>`<h3>${esc(FIELD_LABELS[key]||(/\p{Script=Han}/u.test(key)?key:'补充说明'))}</h3><p>${esc(value)}</p>`).join('');
const exportReferences=doc=>`<p>引用：${esc(doc.citations||[])}<br>决策引用：${esc(doc.decisionRefs||[])}</p>`;
export function exportDocumentsHTML(store,run){
 return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>职场前传工作文档</title><style>body{max-width:900px;margin:40px auto;font:16px/1.7 sans-serif;color:#183e32}section{margin-bottom:40px}p{white-space:pre-wrap}article{border-top:1px solid #ddd;margin-top:24px}</style><h1>职场前传 · ${esc(store.profile.name)}的工作文档</h1><p>本次体验：${esc(run.runId)}；案例：${esc(run.case?.productName||run.caseId)}；教学构造材料。</p>${Object.values(run.artifacts||{}).filter(d=>d.fields).map(d=>{
  compactDocumentHistory(d);
  const archive=d.history.filter(h=>h.submitted);
  return `<section><h2>${esc(d.title||d.docId)} · 当前 v${d.revision}</h2><p>规则状态：${esc(d.reviewStatus||'draft')}；自由文本待进一步审阅</p>${exportFields(d.fields)}${exportReferences(d)}<h2>已提交版本（${archive.length}份，完整保留）</h2><p>草稿按检查点合并，最多保留${DOCUMENT_HISTORY_POLICY.draftCheckpointLimit}份；当前原文、检查点和已记录操作见JSON工作记录。</p>${archive.map(h=>`<article data-document-revision="${esc(h.revision)}"><h2>已提交版本 v${esc(h.revision)}</h2><p>归档时间：${esc(h.at||'')}；规则状态：${esc(h.reviewStatus||'submitted')}</p>${exportFields(h.fields)}${exportReferences(h)}</article>`).join('')}</section>`;
 }).join('')}</html>`;
}
