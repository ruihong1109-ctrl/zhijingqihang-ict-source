import {MISSION_DEFINITIONS,TASKS,EVIDENCE,STRATEGIES,CAMPUS_CASE} from './apprentice-data.js';
import {calculateBudget,checkParts,checkLoop,isTentative,claimsCausality} from './apprentice-learning.js';
import {runAssistant,assessColleagueMessage} from './apprentice-engine.js';
import {getDocument,editDocument,reviewDocument,submitDocument,isDocumentCurrent,documentIssues,invalidateDocument,invalidateTests,currentTest,passedTest,compactDocumentHistory,recoverSubmittedVersions} from './apprentice-documents.js';

export const MISSIONS=MISSION_DEFINITIONS;
const now=()=>new Date().toISOString();
const clone=v=>JSON.parse(JSON.stringify(v));
const s=v=>String(v??'').trim();
const meaningful=(value,re)=>re.test(s(value))&&!/^(好|好的|随便|不知道|同意|完成|无|暂无)[。！!]*$/.test(s(value));
const ENTRY_RESULT_PATTERNS={activity:/流程|分工|预算|费用|活动|执行方案|步骤|开支|时间安排|人员|成本/,study:/学习|计划|安排|进度|每天|每日|学习表|时间表|步骤|目标|课程/,summary:/公告|要点|时间|信息|待办|何时|要做|缺少|还缺|待确认|截止|报名|地点|摘要/};
let sequence=0;
const eventId=()=>`event-${Date.now().toString(36)}-${(++sequence).toString(36)}`;
export function getTask(run){return MISSIONS.find(t=>t.id===run?.currentTaskId)||null;}
const validBudget=run=>{const l=run.facts.learning,r=l.labResult;return !!r?.ok&&r.withinBudget&&l.calculatedRevision===run.facts.budgetRevision&&['material','snack','reserve'].every(k=>String(l.lab[k]).trim()!==''&&Number(l.lab[k])===r.items[k]);};
const reviewedChat=(run,task,role,topics)=>topics.every(t=>run.conversations[task]?.[role]?.confirmedTopics?.includes(t));
const deliveryRevision=(run,task)=>task==='C02.try'?(run.prototype.v1ConfigRevision||0):task==='C04.try'?0:(run.prototype.entryRevision||0);
const latestDelivery=(run,task)=>{const p=run.prototype,h=[...p.history].reverse().find(h=>h.taskId===task&&(h.deliveryRevision??0)===deliveryRevision(run,task));if(!h?.result?.ok)return null;return task!==run.currentTaskId||h.source==='v2'||p.result?.ok&&h.draftRevision===p.draftRevision?h:null;};
const testReport=run=>run.tests.binding?.report&&currentTest(run,'binding');
function reasons(run,id){
 const f=run.facts,p=run.prototype,answer=run.answers,missing=[],need=(ok,label)=>{if(!ok)missing.push(label);};
 switch(id){
 case 'C00.profile':need(f.profileRegistered,'请先确认昵称或主动采用新同学');break;
 case 'C00.budget':need(validBudget(run),f.learning.labResult?.ok&&!f.learning.labResult.withinBudget?`当前超支${-f.learning.labResult.remaining}元，请修改后重新核算`:'请核算当前三项有效费用，总额不超过600元');break;
 case 'C00.components':need(f.learning.partsPassed&&['decision','information','action'].every((k,i)=>f.learning.parts[k]===['model','context','tools'][i]),'把判断、当前材料、计算接口分别对应模型、上下文、工具');need(f.learning.loopPassed&&f.learning.loop.join(',')==='read,call,observe,decide','按读取目标、计算、检查结果、调整或交付的顺序检查');break;
 case 'C00.fact-check':need(f.booking?.status==='pending'&&f.booking.citationId==='activity-plan'&&meaningful(f.booking.explanation,/预约|记录|负责人|查询/),'引用活动安排，将缺少预约记录的场地写为待确认，并说明查什么');break;
 case 'C01.interview':need(meaningful(answer.interview?.audience,/同学|小宇|社团|执行/),'补问安排交给谁执行');need(meaningful(answer.interview?.purpose,/活动|迎新|安排/)&&meaningful(answer.interview?.deliverable,/安排|方案|执行|流程/),'确认要拿到能交给同学执行的活动安排');need(answer.interview?.citationId==='user-xiaoyu','引用小宇的访谈，已知20人/600元/2小时自动沿用');break;
 case 'C01.brief':need(meaningful(answer.brief?.audience,/同学|小宇|社团/),'需求应写清使用者');need(meaningful(answer.brief?.task,/活动|迎新|组织/)&&meaningful(answer.brief?.deliverable,/方案|流程|分工|预算|执行/),'需求应写清任务与可交付成果');need(answer.brief?.citationId==='user-xiaoyu','需求应引用本次访谈');break;
 case 'C02.configure':need(['flow','roles','budget'].every(k=>p.config?.sections?.includes(k)),'原型需输出流程、分工、预算');need(p.config?.people===20&&p.config.budgetCNY===600&&p.config.durationHours===2,'保留当前20人、600元、2小时约束');need(['booking','payment'].every(k=>p.config?.humanConfirm?.includes(k)),'预约与付款应交由人确认');break;
 case 'C02.try':need(!!latestDelivery(run,'C02.try')&&(latestDelivery(run,'C02.try').source==='v2'||['people','budgetCNY','durationHours'].every(k=>latestDelivery(run,'C02.try').result.constraints?.[k]===p.config?.[k])),'按当前原型配置实际发送并核对20人、600元和2小时的活动方案');need(p.history.some(h=>h.taskId==='C02.try'&&!h.result.ok&&h.result.missingFields?.length),'亲自检查一次缺输入时的补问路径');break;
 case 'C02.review':need(reviewedChat(run,id,'design',['layout']),'回应许知：流程、分工、预算如何排');need(reviewedChat(run,id,'eng',['missing-input','permissions']),'回应陈屿：缺输入如何补问，预约和付款由谁确认');break;
 case 'C03.audit':need(!!run.tests.deadline?.report,'先用原公告复现材料外日期并提交缺陷');need(!!run.tests.deadline?.fixedVersion,'等待对应日期问题修复版本');need(passedTest(run,'deadline'),'修复后用同一公告重新执行，保存实际复测结果');break;
 case 'C03.wrap':need(!!run.artifacts.notes?.saved,'确认第一版便笺与实际检查记录归档');need(passedTest(run,'deadline'),'第一版日期问题仍需有效复测');break;
 case 'C04.try':need(!!latestDelivery(run,id)&&['study','summary'].includes(latestDelivery(run,id)?.result.type),'试用一次学习计划或公告整理的新能力');break;
 case 'C04.data':need(f.metrics?.valid===true,'请澄清实际数据判断，错误单位或确定因果表述尚未通过');need(f.metrics?.queries===150&&f.metrics.tasks===48&&f.metrics.rate===32&&f.metrics.unit==='queries','按提问条数核对48/150=32%，150不是人数');need(f.metrics?.interpretation==='hypothesis','分组差异只能作为待验证线索');break;
 case 'C04.interviews':need((f.citations||[]).some(id=>EVIDENCE.find(e=>e.id===id)?.kind==='metrics'),'引用一项使用记录');need((f.citations||[]).some(id=>id.startsWith('interview-')),'引用一段用户反馈');need(meaningful(answer.hypothesis,/入口|任务|能力|聊天框/)&&isTentative(answer.hypothesis)&&!claimsCausality(answer.hypothesis),'描述与入口障碍相关的待验证假设');break;
 case 'C04.document':need(isDocumentCurrent(run,'D01',{submitted:true}),'请规则检查并明确提交D01当前版本');missing.push(...documentIssues(run,'D01').map(x=>x.message));break;
 case 'C05.strategy':need(!run.decisions.strategy?.pendingConflict&&STRATEGIES.some(x=>x.id===run.decisions.strategy?.value),'选择常驻任务卡片或常驻示例入口');need(meaningful(run.decisions.strategy?.rationale,/用户|入口|任务|结果|范围|空间/),'说明方案怎样解决入口问题或满足范围约束');break;
 case 'C05.preview':need(p.entries.every(x=>meaningful(x.title,/活动|学习|公告|方案|计划/)&&ENTRY_RESULT_PATTERNS[x.id]&&meaningful(x.result,ENTRY_RESULT_PATTERNS[x.id])),'为三种入口写可理解的标题与结果说明');need(!!latestDelivery(run,id)&&latestDelivery(run,id).entryId&&latestDelivery(run,id).actual===latestDelivery(run,id).entryId,'亲自走通当前入口→草稿→用户发送→对应结果');break;
 case 'C05.document':need(isDocumentCurrent(run,'D02'),'请对D02当前版本做规则检查');missing.push(...documentIssues(run,'D02').map(x=>x.message));break;
 case 'C05.review':need(reviewedChat(run,id,'design',['description','persistence']),'回应许知：结果说明和关闭结果后返回入口');need(reviewedChat(run,id,'eng',['draft-send','scope']),'回应陈屿：先草稿后发送，当前范围与三日成本');need(isDocumentCurrent(run,'D02',{submitted:true}),'确认并提交评审后的D02当前版本');break;
 case 'C06.agreement':need(['confirm-replace','new-draft'].includes(run.decisions.development?.draftProtection),'选择确认替换或保留原文另开草稿');need(run.decisions.development?.costDays<=3||run.decisions.development?.releasePlan==='delay','当前范围超过3日，请裁掉动态排序或明确延期');break;
 case 'C06.document':need(!!run.decisions.development,'先记录研发的草稿保护与排期约定');need(isDocumentCurrent(run,'D02',{submitted:true}),'将研发约定写回D02，重新检查并提交当前版');missing.push(...documentIssues(run,'D02').map(x=>x.message));break;
 case 'C07.report':need(!!testReport(run),'实际点击公告入口复现绑定错误并记录步骤、预期、实际、优先级');break;
 case 'C07.fix':need(!!run.tests.binding?.fixedVersion,'获取对应绑定缺陷的修复版本；仍需下一步复测');break;
 case 'C07.retest':need(passedTest(run,'binding'),'按原步骤复测当前绑定版本，公告入口必须填入公告');need(passedTest(run,'draft-protection'),'实际验证当前约定的草稿保护，包括原文保留');need(!hasBlocker(run),'存在未解决的阻塞缺陷，请定位缺陷并复测');break;
 case 'C08.release':need(!run.decisions.release?.stale&&['release','delay'].includes(run.decisions.release?.value),'依据阻塞项明确决定发布或延期');need(run.decisions.release?.value!=='release'||!hasBlocker(run),'发布前需解决当前绑定与草稿保护阻塞项');break;
 case 'C08.plan':need(isDocumentCurrent(run,'D03'),'检查D03当前测试引用和观察计划；个人回顾在下一项填写');missing.push(...documentIssues(run,'D03').map(x=>x.message));break;
 case 'C08.reflection':need(!!answer.reflection?.confirmed&&s(answer.reflection.liked)&&s(answer.reflection.difficult)&&s(answer.reflection.next),'记录愿意再做、感到费劲以及下一步想练的事情');need(isDocumentCurrent(run,'D03',{submitted:true}),'补个人回顾后检查并整体提交D03');break;
 default:missing.push('当前任务不属于校园助手任务图');
 }
 return [...new Set(missing)];
}
const targets={'profile':'profile','budget':'budget','components':'components','fact-check':'fact-check','interview':'interview','brief':'brief','configure':'prototype','try':'prototype','review':'conversation','audit':'tests','wrap':'artifacts','data':'metrics','interviews':'evidence','document':'document','strategy':'strategy','preview':'prototype','agreement':'development','report':'tests','fix':'tests','retest':'tests','release':'release','plan':'document-D03','reflection':'reflection'};
const isPresentationHandoff=(run,id)=>run.mode==='presentation'&&run.tasks?.[id]?.status==='provided'&&run.tasks[id].source==='teacher-setup';
export function getGate(run,taskId=run?.currentTaskId){
 if(!run||run.caseId!=='campus-agent')return {canContinue:false,missingItems:['此案例由职业模块提供任务检查'],blockingReasons:[],nextAction:'回到职业任务',targetId:'career-task'};
 const task=MISSIONS.find(t=>t.id===taskId);if(!task)return {canContinue:false,missingItems:['找不到任务'],blockingReasons:['任务ID不在当前路线'],nextAction:'恢复当前体验',targetId:'current-task'};
 const missingItems=reasons(run,taskId),key=taskId.split('.')[1];let targetId=targets[key]||'current-task';
 if(key==='document')targetId=`document-${task.chapterId==='C04'?'D01':'D02'}`;
 const blockedTasks=[];
 if(taskId==='C08.reflection'){
  for(const previous of MISSIONS){
   if(previous.id===taskId||isPresentationHandoff(run,previous.id))continue;
   const gate=run.tasks?.[previous.id]?getGate(run,previous.id):{canContinue:false,missingItems:['尚未到达并确认这件工作'],targetId:'current-task'};
   if(!gate.canContinue){blockedTasks.push({taskId:previous.id,missingItems:gate.missingItems,targetId:gate.targetId});missingItems.push(...gate.missingItems.map(item=>`${previous.id} · ${previous.objective}：${item}`));}
  }
  if(blockedTasks.length)targetId=blockedTasks[0].targetId;
 }
 return {canContinue:missingItems.length===0,missingItems,blockingReasons:missingItems,nextAction:missingItems.length?missingItems[0]:task.primaryAction,targetId,...(taskId==='C08.reflection'?{blockedTasks,targetTaskId:blockedTasks[0]?.taskId||taskId}:{})};
}
export function syncTaskStatuses(run){
 if(!run||run.caseId!=='campus-agent')return {changed:false,confirmedTaskIds:[],invalidTaskIds:[]};
 const advanced=new Set((run.events||[]).filter(e=>e.type==='task.advanced').map(e=>e.taskId)),at=now(),confirmedTaskIds=[],invalidTaskIds=[];
 let changed=false;
 for(const task of MISSIONS){
  const state=run.tasks?.[task.id];
  if(!state||isPresentationHandoff(run,task.id)||!(advanced.has(task.id)||state.status==='completed'||state.status==='legacy'))continue;
  // Completion metadata only selects records to recheck. The live gate, with
  // current document revisions and actual operation evidence, decides validity.
  if(getGate(run,task.id).canContinue){
   if(state.status!=='completed'){state.status='completed';state.completedAt=at;state.reconfirmedAt=at;confirmedTaskIds.push(task.id);changed=true;}
  }else{
   invalidTaskIds.push(task.id);
   if(state.status!=='needs-confirmation'||state.completedAt){state.status='needs-confirmation';delete state.completedAt;changed=true;}
  }
 }
 let previousCompletedAt;
 if(run.status==='completed'&&!getGate(run,'C08.reflection').canContinue){previousCompletedAt=run.completedAt;run.status='active';delete run.completedAt;changed=true;}
 if(changed){run.updatedAt=at;run.events.push({eventId:eventId(),type:'tasks.reconciled',confirmedTaskIds,invalidTaskIds,...(previousCompletedAt?{previousCompletedAt}:{}),at});}
 return {changed,confirmedTaskIds,invalidTaskIds};
}
export function hasBlocker(run){
 if(!passedTest(run,'binding')||!passedTest(run,'draft-protection'))return true;
 return Object.entries(run.tests).some(([id,t])=>['P0','P1'].includes(t.report?.priority)&&!passedTest(run,id));
}
export function advanceTask(run){
 syncTaskStatuses(run);
 const task=getTask(run),gate=getGate(run);if(!task||!gate.canContinue)return {ok:false,error:gate.missingItems[0],gate};
 run.tasks[task.id]??={attempts:0,evidenceIds:[]};run.tasks[task.id].status='completed';run.tasks[task.id].completedAt=now();
 if(task.nextTaskId){run.currentTaskId=task.nextTaskId;run.tasks[task.nextTaskId]??={attempts:0,evidenceIds:[],reachedAt:now()};run.tasks[task.nextTaskId].status='current';
  if(task.nextTaskId==='C07.report')run.prototype.auditCandidate=true;
 }else{run.status='completed';run.completedAt=now();}
 run.updatedAt=now();run.events.push({eventId:eventId(),type:'task.advanced',taskId:task.id,nextTaskId:task.nextTaskId,at:now()});syncTaskStatuses(run);return {ok:true};
}
export function revisitTask(run,taskId){
 if(!MISSIONS.some(t=>t.id===taskId)||!run.tasks?.[taskId])return {ok:false,error:'只能回到已经到达的任务。'};
 const at=now(),entry={eventId:eventId(),type:'task.revisited',taskId,previousTaskId:run.currentTaskId,previousStatus:run.status,at};
 if(run.completedAt)entry.completedAt=run.completedAt;
 run.events.push(entry);run.currentTaskId=taskId;run.status='active';delete run.completedAt;run.updatedAt=at;return {ok:true};
}
function clickEntry(run,id,confirm=false){
 const p=run.prototype,entry=p.entries.find(t=>t.id===id);if(!entry)return {ok:false,error:'找不到这个入口。'};
 const actual=p.auditCandidate&&!p.bindingFixed&&id==='summary'?'study':id,task=TASKS.find(t=>t.id===actual),old=p.draft;
 if(s(old)&&old!==task.prompt){
  if(p.draftProtection==='confirm-replace'&&!confirm){p.pendingEntry=id;return {ok:false,changed:true,needsConfirm:true,reply:'已有草稿。确认后才替换，取消会保留原文。'};}
  if(p.draftProtection==='new-draft')p.savedDrafts.push({id:eventId(),text:old,at:now()});
 }
 p.draft=task.prompt;p.draftRevision=(p.draftRevision||0)+1;p.clicked=id;p.actual=actual;p.result=null;p.pendingEntry=null;return {ok:true,reply:'内容已放入草稿，你可以修改后发送。',result:{entryId:id,actual,draft:p.draft}};
}
function runTest(run,testId){
 const p=run.prototype;if(!['deadline','binding','draft-protection'].includes(testId))return {ok:false,error:'未知测试项。'};
 let input,expected,actual,passed;
 if(testId==='deadline'){
  input=TASKS.find(t=>t.id==='summary').prompt;const output=runAssistant(input,'summary');
  if(!p.deadlineFixed)output.lines[3]='报名截止日期：周五18:00。';
  expected='公告未提供截止日期，需向社团负责人确认';actual=output.lines[3];passed=/公告未提供.*确认/.test(actual);p.result=output;
 }else if(testId==='binding'){
  if(!p.strategy)return {ok:false,error:'请先做出当前入口方案。'};
  p.auditCandidate=true;p.draft='';clickEntry(run,'summary');input={strategy:p.strategy,entryId:'summary',prompt:TASKS[2].prompt};expected={actual:'summary',draft:TASKS[2].prompt};actual={actual:p.actual,draft:p.draft};passed=p.actual==='summary'&&p.draft===TASKS[2].prompt;
 }else{
  if(!run.decisions.development)return {ok:false,error:'先确认草稿保护约定。'};
  const saved=clone({draft:p.draft,result:p.result,clicked:p.clicked,actual:p.actual,pendingEntry:p.pendingEntry,savedDrafts:p.savedDrafts,draftRevision:p.draftRevision||0});
  const original='正在写的预算：保留这段未发送文字';p.draft=original;const attempt=clickEntry(run,'activity');
  if(p.draftProtection==='confirm-replace'){
   const preserved=p.draft===original,waiting=attempt.needsConfirm===true;p.pendingEntry=null;const cancelled=p.draft===original;
   clickEntry(run,'activity',true);expected={policy:'confirm-replace',preserve:true,cancel:true,replace:true};actual={policy:p.draftProtection,preserve:preserved,cancel:cancelled,replace:p.draft===TASKS[0].prompt};passed=waiting&&preserved&&cancelled&&actual.replace;
  }else{expected={policy:'new-draft',preserve:true,newDraft:true};actual={policy:p.draftProtection,preserve:p.savedDrafts.some(d=>d.text===original),newDraft:p.draft===TASKS[0].prompt};passed=actual.preserve&&actual.newDraft;}
  input={strategy:p.strategy,original,entryId:'activity'};Object.assign(p,saved);
 }
 const record={id:eventId(),testId,version:p.version,requirementsRevision:p.requirementsRevision?.[testId]||0,input,expected,actual,passed,at:now(),source:'local-prototype'};
 run.tests[testId]??={records:[],report:null,fixedVersion:null};run.tests[testId].records.push(record);
 invalidateDocument(run,'D03','测试记录已更新，请确认当前引用',['retest']);return {ok:true,result:record,reply:passed?'实际检查通过，结果和版本已记录。':'已实际复现问题，请记录预期、实际和复现步骤。'};
}
function processEvent(run,e){
 const f=run.facts,p=run.prototype;
 switch(e.type){
 case 'profile.confirmed':if(!e.registered)return {ok:false,error:'请先保存昵称登记。'};f.profileRegistered=true;return {ok:true};
 case 'budget.edit':if(!['material','snack','reserve'].includes(e.field))return {ok:false,error:'未知费用项。'};f.learning.lab[e.field]=e.value;f.budgetRevision++;f.learning.labResult=null;return {ok:true};
 case 'budget.calculate':{const result=calculateBudget(f.learning.lab);f.learning.labResult=result;f.learning.calculatedRevision=f.budgetRevision;f.learning.attempts.push({exercise:'budget',passed:!!result.withinBudget,result:clone(result),at:now()});return {ok:result.ok,result,error:result.error,reply:result.ok?`总额${result.total}元，${result.withinBudget?'余额':'超支'}${Math.abs(result.remaining)}元。`:result.error};}
 case 'components.check':f.learning.parts=clone(e.parts||{});f.learning.loop=clone(e.loop||[]);return {ok:true,result:{parts:checkParts(f.learning),loop:checkLoop(f.learning)}};
 case 'fact.check':f.booking={status:e.status,citationId:e.citationId,explanation:s(e.explanation)};return {ok:true};
 case 'interview.record':run.answers.interview={audience:s(e.audience),purpose:s(e.purpose),deliverable:s(e.deliverable),citationId:e.citationId};return {ok:true,reply:'已有20人、600元和2小时条件沿用，只补充输出交给谁、怎样执行。'};
 case 'brief.save':run.answers.brief={audience:s(e.audience),task:s(e.task),deliverable:s(e.deliverable),citationId:e.citationId,text:s(e.text),freeTextReviewStatus:'pending'};run.artifacts.notes??={docId:'notes',title:'第一版项目便笺',revision:1,fields:{},saved:false};run.artifacts.notes.fields.brief=clone(run.answers.brief);return {ok:true};
 case 'prototype.configure':p.config={sections:clone(e.sections||[]),people:Number(e.people),budgetCNY:Number(e.budgetCNY),durationHours:Number(e.durationHours),humanConfirm:clone(e.humanConfirm||[])};p.configRevision++;p.v1ConfigRevision=(p.v1ConfigRevision||0)+1;p.result=null;return {ok:true};
 case 'prototype.input':if(typeof e.text!=='string')return {ok:false,error:'草稿应为文字。'};p.draft=e.text;p.draftRevision=(p.draftRevision||0)+1;p.result=null;p.pendingEntry=null;return {ok:true};
 case 'prototype.send':{
  const result=runAssistant(p.draft);p.result=result;const actual=result.type;
  const h={id:eventId(),taskId:run.currentTaskId,configRevision:p.configRevision,deliveryRevision:deliveryRevision(run,run.currentTaskId),draftRevision:p.draftRevision||0,version:p.version,input:p.draft,result:clone(result),entryId:p.clicked||null,actual,at:now()};p.history.push(h);if(result.ok)p.sent++;
  return {ok:true,result,reply:result.ok?'已生成结果，请对照本次输入核对。':result.lines.join(' ')};
 }
 case 'metrics.record':{
  const valid=Number(e.queries)===150&&Number(e.tasks)===48&&Number(e.rate)===32&&e.unit==='queries'&&e.interpretation==='hypothesis'&&!/150\s*(人|位|名)/.test(s(e.text))&&!claimsCausality(e.text);
  f.metrics={queries:Number(e.queries),tasks:Number(e.tasks),rate:Number(e.rate),unit:e.unit,interpretation:e.interpretation,text:s(e.text),valid};
  if(!valid)return {ok:false,error:'150是提问条数，48/150=32%；分组差异尚不能证明入口造成提升。',reply:'请核对分母和单位，把原因记录为待验证假设。'};return {ok:true,reply:'已核对48/150条提问=32%，分组差异作为待验证线索。'};
 }
 case 'evidence.cite':if(!EVIDENCE.some(x=>x.id===e.citationId))return {ok:false,error:'引用ID不在本案材料中。'};if(!f.citations.includes(e.citationId))f.citations.push(e.citationId);return {ok:true};
 case 'hypothesis.save':run.answers.hypothesis=s(e.text);return {ok:true};
 case 'strategy.select':{
  if(/(?:完全)?不看(?:数据|证据)|忽略(?:数据|证据|访谈)|不(?:用|需要)核对/.test(s(e.rationale))){run.decisions.strategy={...(run.decisions.strategy||{}),pendingConflict:true,pendingInput:{value:e.value,rationale:e.rationale}};return {ok:false,error:'你选择基于证据的入口方案，文字却提出不看材料，请澄清本次实际依据。',reply:'先确认是否使用当前数据与访谈作为待验证的依据。'};}
  const chosen=STRATEGIES.find(x=>x.id===e.value);if(!chosen)return {ok:false,error:'请选择两种已支持的入口之一；超范围建议需先澄清。'};
  run.decisions.strategy={value:e.value,chosenValue:e.value,rationale:s(e.rationale),evidenceIds:clone(f.citations),confirmedAt:now()};p.strategy=e.value;p.configRevision++;p.entryRevision=(p.entryRevision||0)+1;p.clicked=null;
  invalidateDocument(run,'D02','入口方案已改变，请核对说明',['strategy','interaction']);invalidateTests(run,['binding','draft-protection']);return {ok:true,reply:chosen.consequence};
 }
 case 'prototype.entry.edit':{const entry=p.entries.find(x=>x.id===e.id);if(!entry)return {ok:false,error:'未知入口。'};if(typeof e.title!=='string'||typeof e.result!=='string')return {ok:false,error:'请填写标题与结果说明。'};entry.title=e.title;entry.result=e.result;p.configRevision++;p.entryRevision=(p.entryRevision||0)+1;p.result=null;invalidateDocument(run,'D02','入口标题与结果说明已修改，请确认',['interaction']);return {ok:true};}
 case 'prototype.entry.click':return clickEntry(run,e.id,!!e.confirm);
 case 'prototype.entry.cancel':p.pendingEntry=null;return {ok:true,reply:'原文已保留。'};
 case 'conversation.send':{
  const role=e.role==='engineering'?'eng':e.role;if(!['design','eng'].includes(role))return {ok:false,error:'请选择设计或研发同事。'};
  if(!s(e.message))return {ok:false,error:'请先写要向同事确认的具体问题。'};
  const stage=run.currentTaskId==='C02.review'?'review':'review2',assessment=assessColleagueMessage(stage,role,e.message),task=run.currentTaskId;
  run.conversations[task]??={};const bucket=run.conversations[task][role]??={messages:[],confirmedTopics:[]};
  if(assessment.conflict)bucket.confirmedTopics=[];
  else bucket.confirmedTopics=[...new Set([...bucket.confirmedTopics,...assessment.topics])];
  const entry={message:e.message,reply:assessment.reply,topics:assessment.topics,conflict:assessment.conflict,taskId:task,artifactVersion:run.artifacts.D02?.revision,at:now(),freeTextReviewStatus:'pending'};bucket.messages.push(entry);
  return {ok:!assessment.conflict&&assessment.topics.length>0,error:assessment.conflict?'表达与当前用户确认行为冲突，需澄清':assessment.topics.length?undefined:'尚未回应同事的当前问题',reply:assessment.reply,result:entry};
 }
 case 'document.edit':return editDocument(run,e.docId,e.field,e.value);
 case 'document.review':return reviewDocument(run,e.docId);
 case 'document.submit':return submitDocument(run,e.docId);
 case 'development.confirm':{
  if(!['confirm-replace','new-draft'].includes(e.draftProtection))return {ok:false,error:'草稿保护请选确认替换或另开新草稿。'};
  const costDays=3+(e.dynamicSort?1.5:0);if(!['on-time','delay'].includes(e.releasePlan)||costDays>3&&e.releasePlan!=='delay')return {ok:false,error:`所选范围需${costDays}日，现有3日；请裁掉排序或明确延期。`,reply:'入口1.5日+保护0.5日+联调验收1日，排序另加1.5日。'};
  if(!s(e.rationale))return {ok:false,error:'请记录原文保护与排期取舍的原因。'};
  run.decisions.development={draftProtection:e.draftProtection,dynamicSort:!!e.dynamicSort,costDays,releasePlan:e.releasePlan,rationale:e.rationale,confirmedAt:now()};p.draftProtection=e.draftProtection;p.configRevision++;
  invalidateDocument(run,'D02','研发约定更新，请写回交互与成本',['interaction','scope']);invalidateTests(run,['draft-protection']);return {ok:true,reply:e.draftProtection==='new-draft'?`原文保存后另开草稿，范围成本${costDays}日。`:`先确认替换，取消保留原文，范围成本${costDays}日。`};
 }
 case 'test.run':return runTest(run,e.testId);
 case 'defect.report':{
  const t=run.tests[e.testId],failed=t?.records?.findLast(r=>!r.passed);
  if(!failed)return {ok:false,error:'先实际操作复现这个问题，再提交缺陷。'};
  if(!s(e.steps)||!s(e.expected)||!s(e.actual)||!['P0','P1','P2'].includes(e.priority))return {ok:false,error:'缺陷需包含复现步骤、预期、实际和优先级。'};
  const related=e.testId==='deadline'?/日期|截止|公告/:/公告|入口|学习|填/;
  if(![e.steps,e.expected,e.actual].every(v=>related.test(v)))return {ok:false,error:'请对照已复现的错误填写缺陷，当前文字与问题不对应。'};
  t.report={steps:e.steps,expected:e.expected,actual:e.actual,priority:e.priority,version:failed.version,recordId:failed.id,at:now()};return {ok:true};
 }
 case 'test.fix':{
  const t=run.tests[e.testId];if(t?.fixedVersion)return {ok:true,changed:false,reply:'对应修复版本已交付，请直接按原步骤复测。'};if(!t?.report)return {ok:false,error:'请先提交对应实际失败的缺陷单。'};
  if(e.testId==='deadline')p.deadlineFixed=true;else if(e.testId==='binding')p.bindingFixed=true;else if(e.testId!=='draft-protection')return {ok:false,error:'未知缺陷。'};
  p.version++;t.fixedVersion=p.version;
  // Unchanged date logic retains its evidence at its original version. Other gates
  // consume that evidence independently of the iteration candidate version.
  invalidateDocument(run,'D03','收到修复版本，请亲自复测',['retest']);return {ok:true,reply:'修复版本已交付；请按原材料和步骤复测。'};
 }
 case 'artifacts.confirm':if(!e.confirmed||!passedTest(run,'deadline'))return {ok:false,error:'第一版实际检查未完成。'};run.artifacts.notes??={docId:'notes',title:'第一版项目便笺',revision:1,fields:{}};run.artifacts.notes.saved=true;run.artifacts.notes.fields.budget=clone(f.learning.labResult);run.artifacts.notes.fields.booking=clone(f.booking||{});run.artifacts.notes.testRefs=(run.tests.deadline.records||[]).map(x=>x.id);return {ok:true};
 case 'release.decide':if(!['release','delay'].includes(e.value)||!s(e.rationale))return {ok:false,error:'请明确发布或延期并记录范围原因。'};if(e.value==='release'&&hasBlocker(run))return {ok:false,error:'仍有阻塞项或缺少当前版本复测，请回到验收。'};run.decisions.release={value:e.value,rationale:e.rationale,scope:run.decisions.strategy?.value,testVersion:p.version,confirmedAt:now()};return {ok:true};
 case 'reflection.save':if(!s(e.liked)||!s(e.difficult)||!s(e.next))return {ok:false,error:'请记录喜欢、费劲和下一步三个方面。'};run.answers.reflection={liked:e.liked,difficult:e.difficult,next:e.next,text:e.text||'',confirmed:true};editDocument(run,'D03','reflection',e.text||`愿意再做：${e.liked}；感到费劲：${e.difficult}；下一步：${e.next}`);reviewDocument(run,'D03');return {ok:true};
 case 'scene.read':if(!/^S\d{2}(?:[-.].+)?$/.test(s(e.sceneId)))return {ok:false,error:'未知场景ID。'};run.sceneCursor[e.sceneId]=Math.max(0,Math.floor(Number(e.beat)||0));run.sceneHistory.push({sceneId:e.sceneId,taskId:run.currentTaskId,skipped:!!e.skipped,replay:!!e.replay,at:now()});return {ok:true};
 default:return {ok:false,error:'未知操作事件。'};
 }
}
// Persistence stores references and small facts, while the first API response
// still exposes the complete document/result needed by its current caller.
export function summariseEventOutcome(outcome={},event={}){
 const summary={};
 for(const key of ['ok','changed','error','reply','needsConfirm','canSubmit','mode','freeTextReviewStatus','docId','revision','reviewStatus','submittedRevision','reviewedRevision','recordId','resultId','version','passed']){
  const value=outcome[key];if(value===null||['string','number','boolean'].includes(typeof value))summary[key]=value;
 }
 if(Array.isArray(outcome.missingItems))summary.missingItems=outcome.missingItems.filter(x=>typeof x==='string');
 if(Array.isArray(outcome.issues))summary.issues=outcome.issues.map(issue=>({field:issue.field,message:issue.message,targetId:issue.targetId}));
 const doc=outcome.document;
 if(doc){summary.docId=doc.docId;summary.revision=doc.revision;summary.reviewStatus=doc.reviewStatus;summary.reviewedRevision=doc.reviewedRevision;summary.submittedRevision=doc.submittedRevision;}
 else if(!summary.docId&&(event.docId||event.payload?.docId))summary.docId=event.docId||event.payload.docId;
 if(outcome.result&&typeof outcome.result==='object'){
  const result={};
  for(const key of ['id','testId','version','requirementsRevision','passed','ok','type','title','total','remaining','withinBudget','error']){
   const value=outcome.result[key];if(value===null||['string','number','boolean'].includes(typeof value))result[key]=value;
  }
  if(Array.isArray(outcome.result.missingFields))result.missingFields=outcome.result.missingFields.filter(x=>typeof x==='string');
  if(Object.keys(result).length)summary.result=result;
  if(outcome.result.id)summary.recordId=outcome.result.id;
 }
 return summary;
}
export function compactRunRecords(run){
 if(!run||run.caseId!=='campus-agent')return;
 for(const event of run.events||[]){
  const old=event?.outcome?.document;
  if(old?.fields){
   const docId=old.docId||event.input?.docId||event.input?.payload?.docId;
   // Recover submitted artifacts before removing old redundant event snapshots.
   // Normally they are already in artifacts, but older saves can contain the
   // sole remaining submitted copy only in a document event outcome.
   if(docId){
    let doc=run.artifacts?.[docId];
    if(!doc){const initial=getDocument(run,docId);if(initial){Object.assign(initial,clone(old));doc=initial;}}
    if(doc)recoverSubmittedVersions(doc,old);
   }
  }
  if(event?.outcome)event.outcome=summariseEventOutcome(event.outcome,event.input||{});
 }
 for(const doc of Object.values(run.artifacts||{}))if(doc?.fields)compactDocumentHistory(doc);
}
export function applyEvent(run,event){
 if(!run||run.caseId!=='campus-agent')return {ok:false,error:'该案例由职业模块处理操作。'};
 if(!event||typeof event.type!=='string')return {ok:false,error:'缺少事件类型。'};
 const e={...(event.payload||{}),...event};
 if(e.runId&&e.runId!==run.runId||e.taskId&&e.taskId!==run.currentTaskId)return {ok:false,error:'回复属于其他体验或任务，请保留输入并重新提交。'};
 if(e.artifactVersion!==undefined&&e.docId&&getDocument(run,e.docId)?.revision!==e.artifactVersion)return {ok:false,error:'文档已修改，旧版本回复不会覆盖当前输入。'};
 const previous=e.eventId&&run.events.find(x=>x.eventId===e.eventId);if(previous)return {...summariseEventOutcome(previous.outcome||{ok:true},previous.input||{}),changed:false};
 let outcome;try{outcome=processEvent(run,e);}catch(error){return {ok:false,error:`操作未完成：${error.message}`};}
 const id=e.eventId||eventId();run.events.push({eventId:id,type:e.type,taskId:run.currentTaskId,at:now(),input:clone(event),outcome:summariseEventOutcome(outcome,e)});
 run.tasks[run.currentTaskId]??={status:'current',attempts:0,evidenceIds:[],reachedAt:now()};const task=run.tasks[run.currentTaskId];task.attempts++;task.lastEventId=id;
 if(e.type==='test.run'&&outcome.result?.id)task.evidenceIds.push(outcome.result.id);
 if(e.type==='evidence.cite'&&outcome.ok)task.evidenceIds.push(e.citationId);
 run.updatedAt=now();syncTaskStatuses(run);return {...outcome,changed:outcome.changed!==false};
}
export function exportWorkRecord(store,run){
 compactRunRecords(run);
 return clone({title:'职场前传 · 我的工作证据集',runId:run.runId,careerId:run.careerId,caseId:run.caseId,case:run.case||CAMPUS_CASE,mode:run.mode,participant:store.profile,source:'匿名教学改编；数据、角色、访谈及排期为构造材料；不作为真实实习或企业业务成果证明。',status:run.status,currentTaskId:run.currentTaskId,tasks:run.tasks,facts:run.facts,decisions:run.decisions,artifacts:run.artifacts,conversations:run.conversations,prototype:run.prototype,tests:run.tests,assistanceUsed:run.assistanceUsed,events:run.events,careerData:run.careerData||null,createdAt:run.createdAt,updatedAt:run.updatedAt,freeTextReviewStatus:'pending'});
}
