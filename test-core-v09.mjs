import test from 'node:test';
import assert from 'node:assert/strict';
import {freshState,canAdvance,colleagueReply,assessColleagueMessage} from './dist/apprentice-engine.js';
import {calculateBudget} from './dist/apprentice-learning.js';

// These regressions fail if a successful first calculation still requires a prior failure,
// or unrelated conversation is accepted as an agreement.
test('legacy budget accepts a correct first tool execution',()=>{
 const s=freshState();s.learning.lab={material:240,snack:270,reserve:90};s.learning.labResult=calculateBudget(s.learning.lab);
 assert.equal(canAdvance(s,'agent-lab'),true);
});
test('legacy review does not accept unrelated chat as a design agreement',()=>{
 const s=freshState();colleagueReply(s,'review','design','午饭吃什么比较好');colleagueReply(s,'review','eng','我今天想吃面条');
 assert.equal(canAdvance(s,'review'),false);
});
for(const message of [
 '流程放在最上方，接着是分工，最后是预算，方便同学拿来执行。',
 '先看流程，再看分工，最后核对预算',
 '先列出费用，然后展示流程，最后说明分工',
 '流程放在顶部，分工放在中间，预算放在底部',
 '流程、分工和预算分开排列',
])test(`design review accepts an explicit layout: ${message}`,()=>{
 const assessment=assessColleagueMessage('review','design',message);
 assert.equal(assessment.conflict,false);assert.deepEqual(assessment.topics,['layout']);
 const s=freshState();colleagueReply(s,'review','eng','缺少人数和预算先补问；预约和付款由用户确认');
 assert.equal(canAdvance(s,'review'),false);
 assert.equal(colleagueReply(s,'review','design',message).confirmed,true);
 assert.equal(canAdvance(s,'review'),true);
});
for(const message of [
 '流程、分工、预算',
 '好的',
 '先吃饭，再散步，最后回家',
 '流程、分工、预算。先吃饭，再散步，最后回家',
 '先看流程，分工和预算也要有',
 '先看流程，最后核对预算',
 '先看分工，最后核对预算',
 '先看流程，再看分工',
])test(`design review keeps an incomplete layout unconfirmed: ${message}`,()=>{
 assert.equal(assessColleagueMessage('review','design',message).topics.includes('layout'),false);
 const s=freshState();colleagueReply(s,'review','eng','缺少人数和预算先补问；预约和付款由用户确认');
 colleagueReply(s,'review','design',message);assert.equal(canAdvance(s,'review'),false);
});
const storeModule=await import('./dist/career-store.js').catch(()=>({}));
const missions=await import('./dist/apprentice-missions.js').catch(()=>({}));
const docs=await import('./dist/apprentice-documents.js').catch(()=>({}));
const {createStore,startRun,loadStore,saveStore,getActiveRun,updateProfile,setActiveRun,STORE_KEY}=storeModule;
const {applyEvent,getGate,advanceTask,revisitTask,exportWorkRecord,MISSIONS}=missions;
const {editDocument,reviewDocument,submitDocument,getDocument,exportDocumentsHTML}=docs;
const memoryStorage=(initial={})=>{const data=new Map(Object.entries(initial));return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),data};};
const makeRun=()=>{assert.equal(typeof createStore,'function','v3 store API must exist');const store=createStore();updateProfile(store,{name:'阿宁',avatar:'leaf',registered:true});return {store,run:startRun(store)};};
const ev=(run,type,p={})=>applyEvent(run,{type,...p});
const move=(run,id)=>{assert.equal(run.currentTaskId,id);const g=getGate(run);assert.equal(g.canContinue,true,JSON.stringify(g));assert.equal(advanceTask(run).ok,true);};
const fillDoc=(run,id,fields)=>{for(const [field,value] of Object.entries(fields))assert.equal(editDocument(run,id,field,value).ok,true);};
function firstVersion(run){
 move(run,'C00.profile');ev(run,'budget.edit',{field:'reserve',value:90});ev(run,'budget.calculate');move(run,'C00.budget');
 ev(run,'components.check',{parts:{decision:'model',information:'context',action:'tools'},loop:['read','call','observe','decide']});move(run,'C00.components');
 ev(run,'fact.check',{status:'pending',citationId:'activity-plan',explanation:'没有预约记录，应查询场地预约记录并由负责人确认'});move(run,'C00.fact-check');
 ev(run,'interview.record',{audience:'小宇和执行活动的同学',purpose:'组织社团迎新活动',deliverable:'能发给同学执行的活动安排',citationId:'user-xiaoyu'});move(run,'C01.interview');
 ev(run,'brief.save',{audience:'小宇和社团同学',task:'组织迎新活动',deliverable:'含流程分工预算的执行方案',citationId:'user-xiaoyu',text:'帮助社团同学做一份可执行的迎新活动方案'});move(run,'C01.brief');
 ev(run,'prototype.configure',{sections:['flow','roles','budget'],people:20,budgetCNY:600,durationHours:2,humanConfirm:['booking','payment']});move(run,'C02.configure');
 ev(run,'prototype.input',{text:'帮我策划活动'});assert.equal(ev(run,'prototype.send').result.ok,false);
 ev(run,'prototype.input',{text:'帮我策划活动，20人，预算600元，2小时'});assert.equal(ev(run,'prototype.send').result.ok,true);move(run,'C02.try');
 ev(run,'conversation.send',{role:'design',message:'将流程、分工、预算分开，方便同学执行'});
 ev(run,'conversation.send',{role:'eng',message:'缺少人数预算时先补问；预约和付款由人确认，不能自动执行'});move(run,'C02.review');
 assert.equal(ev(run,'test.run',{testId:'deadline'}).result.passed,false);
 ev(run,'defect.report',{testId:'deadline',steps:'同一市集公告运行后检查截止日期',expected:'公告未提供截止日期，应待确认',actual:'输出材料外的周五截止日期',priority:'P1'});
 ev(run,'test.fix',{testId:'deadline'});assert.equal(getGate(run).canContinue,false);
 assert.equal(ev(run,'test.run',{testId:'deadline'}).result.passed,true);move(run,'C03.audit');
 ev(run,'artifacts.confirm',{confirmed:true});move(run,'C03.wrap');
}
function problem(run){
 ev(run,'prototype.input',{text:'做一份7天的产品经理入门学习计划，每天1小时'});ev(run,'prototype.send');move(run,'C04.try');
 ev(run,'metrics.record',{queries:150,tasks:48,rate:32,unit:'queries',interpretation:'hypothesis'});move(run,'C04.data');
 ev(run,'evidence.cite',{citationId:'metrics-total'});ev(run,'evidence.cite',{citationId:'interview-xiaoyu'});
 ev(run,'hypothesis.save',{text:'假设入口不清楚让用户不知道可以发起活动任务，需进一步验证'});move(run,'C04.interviews');
 fillDoc(run,'D01',{observations:'用户面对聊天框不知道入口和活动任务能力',evidence:['metrics-total','interview-xiaoyu'],hypothesis:'假设入口不清楚使用户不知道能做活动方案，待验证',validation:'比较同类用户的任务发起、结果可用与失败情况'});
 assert.equal(reviewDocument(run,'D01').canSubmit,true);assert.equal(submitDocument(run,'D01').ok,true);move(run,'C04.document');
}
function strategy(run,value,protection){
 ev(run,'strategy.select',{value,rationale:'让新用户看清可做的任务和结果，控制三天范围'});move(run,'C05.strategy');
 for(const id of ['activity','study','summary'])ev(run,'prototype.entry.edit',{id,title:{activity:'做活动方案',study:'排学习计划',summary:'整理公告要点'}[id],result:{activity:'流程分工与预算',study:'每天的学习安排',summary:'公告时间地点与待确认信息'}[id]});
 ev(run,'prototype.input',{text:''});ev(run,'prototype.entry.click',{id:'summary'});ev(run,'prototype.send');move(run,'C05.preview');
 fillDoc(run,'D02',{goal:'让用户理解入口并发起活动、学习、公告任务',strategy:value,interaction:'点击入口填入草稿，由用户修改并确认发送；草稿保护待研发确认',scope:'只做三种入口和草稿保护，不做动态排序；1.5+0.5+1=3日',acceptance:['点击公告入口填入公告草稿，发送得到公告要点','缺输入时补问，入口关闭结果后仍能找到']});
 assert.equal(reviewDocument(run,'D02').canSubmit,true);move(run,'C05.document');
 ev(run,'conversation.send',{role:'design',message:'入口有标题和结果说明，手机可见，关闭结果后仍可返回入口'});
 ev(run,'conversation.send',{role:'eng',message:'点击填草稿，用户修改后确认发送；缺参数补问，本期三天不做动态排序'});
 assert.equal(submitDocument(run,'D02').ok,true);move(run,'C05.review');
 ev(run,'development.confirm',{draftProtection:protection,dynamicSort:false,releasePlan:'on-time',rationale:'保留原文避免覆盖，三天先做入口和草稿保护'});move(run,'C06.agreement');
 editDocument(run,'D02','interaction',protection==='confirm-replace'?'点击入口先填草稿，由用户确认发送；已有原文时确认替换，取消保留原文':'点击入口填草稿，用户确认发送；已有原文时保留原文另开新草稿');
 assert.equal(reviewDocument(run,'D02').canSubmit,true);assert.equal(submitDocument(run,'D02').ok,true);move(run,'C06.document');
}
function audit(run){
 assert.equal(ev(run,'test.run',{testId:'binding'}).result.passed,false);
 ev(run,'defect.report',{testId:'binding',steps:'点击公告入口，查看填入内容',expected:'应填入市集公告',actual:'填入学习计划',priority:'P1'});move(run,'C07.report');
 ev(run,'test.fix',{testId:'binding'});move(run,'C07.fix');assert.equal(getGate(run).canContinue,false);
 assert.equal(ev(run,'test.run',{testId:'binding'}).result.passed,true);assert.equal(getGate(run).canContinue,false);
 assert.equal(ev(run,'test.run',{testId:'draft-protection'}).result.passed,true);move(run,'C07.retest');
}
test('v3 fresh run, isolated histories, foreign cases and name change retain work',()=>{
 const {store,run}=makeRun();run.answers.note='我的工作';const other=startRun(store,{careerId:'design',caseId:'flowdesk-design'});other.careerData={draft:'设计稿',nodes:[1]};
 assert.notEqual(run.runId,other.runId);assert.equal(setActiveRun(store,run.runId).ok,true);updateProfile(store,{name:'雨桐',avatar:'sun',registered:true});assert.equal(run.answers.note,'我的工作');assert.equal(run.profile,undefined);
 const storage=memoryStorage();assert.equal(saveStore(store,storage).ok,true);const resumed=loadStore(storage);assert.deepEqual(resumed.runs[other.runId].careerData,other.careerData);assert.equal(getActiveRun(resumed).runId,run.runId);
 assert.equal(exportWorkRecord(resumed,resumed.runs[run.runId]).participant.name,'雨桐');
});
test('v2 migration retains original raw input, valid chapters and malformed storage recovery',()=>{
 const old=freshState();old.index=17;old.unlocked=17;old.answers.problem='入口难找';old.learning.lab.reserve=90;old.story.seen=['welcome'];
 const raw=JSON.stringify(old),storage=memoryStorage({'first-shift-apprentice-v2':raw});const store=loadStore(storage),run=getActiveRun(store);
 assert.equal(run.currentTaskId,'C05.strategy');assert.equal(run.answers.problem,'入口难找');assert.equal(storage.getItem('first-shift-apprentice-v2'),raw);assert.equal(store.migration.sourceKey,'first-shift-apprentice-v2');assert.ok(storage.getItem(STORE_KEY));
 const broken=loadStore(memoryStorage({[STORE_KEY]:'{invalid'}));assert.ok(broken.migration.error);
 const failing={getItem:k=>k==='first-shift-apprentice-v2'?raw:null,setItem:()=>{throw new Error('quota');}};const recovered=loadStore(failing);assert.equal(getActiveRun(recovered).answers.problem,'入口难找');assert.equal(recovered.migration.status,'pending');
});
test('budget invalidates stale result, rejects illegal values and tolerates duplicate events',()=>{
 const {run}=makeRun();ev(run,'budget.edit',{field:'reserve',value:90});ev(run,'budget.calculate');assert.equal(getGate(run,'C00.budget').canContinue,true);
 ev(run,'budget.edit',{field:'reserve',value:150});assert.equal(getGate(run,'C00.budget').canContinue,false);
 ev(run,'budget.edit',{field:'reserve',value:-1});assert.equal(ev(run,'budget.calculate').ok,false);
 const e={type:'budget.edit',field:'reserve',value:90,eventId:'one'};assert.equal(applyEvent(run,e).changed,true);assert.equal(applyEvent(run,e).changed,false);
 assert.equal(applyEvent(run,{type:'budget.calculate',runId:'another'}).ok,false);assert.equal(revisitTask(run,'C08.reflection').ok,false);
});
test('metrics people/causal claims and unrelated prose cannot receive local document approval',()=>{
 const {run}=makeRun();assert.equal(ev(run,'metrics.record',{queries:150,tasks:48,rate:32,unit:'people',interpretation:'causal'}).ok,false);assert.equal(getGate(run,'C04.data').canContinue,false);
 fillDoc(run,'D01',{observations:'今天天气很好',evidence:['fake'],hypothesis:'今天天气很好',validation:'今天天气很好'});const reviewed=reviewDocument(run,'D01');assert.equal(reviewed.canSubmit,false);assert.ok(reviewed.issues.some(x=>x.field==='evidence'));assert.equal(submitDocument(run,'D01').ok,false);
});
test('semantic dialogue refuses direct send and contradictory draft overwrite',()=>{
 const {run}=makeRun();firstVersion(run);problem(run);ev(run,'strategy.select',{value:'persistent-examples',rationale:'入口清楚'});
 run.currentTaskId='C05.review';assert.equal(ev(run,'conversation.send',{role:'eng',message:'点入口后直接自动发送，不让用户修改'}).ok,false);assert.equal(getGate(run).canContinue,false);
});
for(const [choice,protection] of [['task-cards','confirm-replace'],['persistent-examples','new-draft']])test(`full 27-task route uses ${choice} and ${protection}, repair alone never passes`,()=>{
 const {store,run}=makeRun();firstVersion(run);problem(run);strategy(run,choice,protection);
 ev(run,'prototype.input',{text:'我刚写的预算不可丢'});const click=ev(run,'prototype.entry.click',{id:'activity'});
 if(protection==='confirm-replace'){assert.equal(click.needsConfirm,true);assert.equal(run.prototype.draft,'我刚写的预算不可丢');ev(run,'prototype.entry.click',{id:'activity',confirm:true});}
 else assert.ok(run.prototype.savedDrafts.some(x=>x.text==='我刚写的预算不可丢'));
 audit(run);ev(run,'release.decide',{value:'release',rationale:'当前范围三种入口，绑定和草稿保护均复测通过'});move(run,'C08.release');
 const retest=Object.values(run.tests).flatMap(x=>x.records||[]).filter(x=>x.passed&&x.version===run.prototype.version).map(x=>x.id);
 fillDoc(run,'D03',{defects:'公告入口绑定错误P1已修复，并检查草稿保护',retest,releaseDecision:'按三种入口和草稿保护范围发布，阻塞已复测解决',measurementPlan:'比较同类新用户任务发起、发送、交付可用、失败率和等待时间'});
 assert.equal(reviewDocument(run,'D03').canSubmit,true,'reflection is introduced on the next task');move(run,'C08.plan');
 ev(run,'reflection.save',{liked:'找入口问题和亲自复测',difficult:'和研发确认边界',next:'想继续练设计'});assert.equal(submitDocument(run,'D03').ok,true);assert.equal(getGate(run).canContinue,true);
 assert.equal(advanceTask(run).ok,true);assert.equal(run.status,'completed');assert.equal(MISSIONS.length,27);
 for(const task of MISSIONS){assert.equal(getGate(run,task.id).canContinue,true,task.id);assert.equal(run.tasks[task.id].status,'completed',task.id);}assert.equal(exportWorkRecord(store,run).runId,run.runId);
 assert.ok(exportDocumentsHTML(store,run).includes('阿宁'));
});
test('changing D02 invalidates matching gate and tests, changing D01 preserves unrelated work',()=>{
 const {run}=makeRun();firstVersion(run);problem(run);strategy(run,'task-cards','confirm-replace');audit(run);
 const deadline=structuredClone(run.tests.deadline);editDocument(run,'D02','acceptance',['点击公告必须填正确公告并由用户发送','已有草稿必须确认替换，取消保留']);
 assert.equal(getGate(run,'C06.document').canContinue,false);assert.equal(getGate(run,'C07.retest').canContinue,false);assert.deepEqual(run.tests.deadline,deadline);
 editDocument(run,'D01','hypothesis','假设入口结果说明不清楚影响任务发起，需要验证');assert.equal(getDocument(run,'D02').reviewStatus,'stale');assert.equal(run.tasks['C00.budget'].status,'completed');
});
test('dynamic sorting needs explicit delay and release cannot bypass unresolved blocker',()=>{
 const {run}=makeRun();assert.equal(ev(run,'development.confirm',{draftProtection:'new-draft',dynamicSort:true,releasePlan:'on-time',rationale:'全部做完'}).ok,false);
 assert.equal(ev(run,'development.confirm',{draftProtection:'new-draft',dynamicSort:true,releasePlan:'delay',rationale:'延期1.5天并告知团队'}).ok,true);assert.equal(run.decisions.development.costDays,4.5);
 assert.equal(ev(run,'release.decide',{value:'release',rationale:'直接发布'}).ok,false);assert.equal(ev(run,'release.decide',{value:'delay',rationale:'等待绑定和草稿复测'}).ok,true);
});
test('storage denial never throws, corrupt v3 cannot overwrite the only original',()=>{
 const denied={getItem:()=>{throw new Error('SecurityError');},setItem:()=>{throw new Error('SecurityError');}};
 assert.doesNotThrow(()=>loadStore(denied));
 const storage=memoryStorage({[STORE_KEY]:'{broken-original'}),store=loadStore(storage);
 startRun(store);const saved=saveStore(store,storage);assert.equal(saved.ok,false);assert.equal(storage.getItem(STORE_KEY),'{broken-original');
});
test('halfway and completed legacy runs reuse actual recorded retests and request only new requirements',()=>{
 const old=freshState();old.index=12;old.unlocked=12;old.checks={deadlineReported:true,deadlineFixed:true,deadlineRetested:true};old.prototype={draft:'旧输入',result:{ok:true,type:'activity',lines:['旧结果']},lastStep:'prototype',sent:1};
 let run=getActiveRun(loadStore(memoryStorage({'first-shift-apprentice-v2':JSON.stringify(old)})));
 assert.equal(run.currentTaskId,'C03.audit');assert.equal(getGate(run,'C03.audit').canContinue,true);assert.equal(run.tests.deadline.records[0].source,'v2');
 const complete=freshState();complete.index=23;complete.unlocked=23;complete.checks=old.checks;complete.audit={reported:true,fixed:true,retested:true,actual:'summary',draft:'旧公告草稿'};complete.answers={development:'confirm',solution:'panel'};complete.reflection='喜欢走查，沟通很费劲';
 run=getActiveRun(loadStore(memoryStorage({'first-shift-apprentice-v2':JSON.stringify(complete)})));
 assert.equal(run.currentTaskId,'C08.reflection');assert.ok(run.tests.binding.records[0].passed);assert.equal(run.tests['draft-protection'],undefined,'legacy never tested this newly required behavior');
 assert.equal(getGate(run,'C07.report').canContinue,true);assert.equal(getGate(run,'C07.retest').canContinue,false);assert.ok(getGate(run,'C07.retest').missingItems.some(x=>/草稿/.test(x)));
});
test('prototype success must match known constraints and negated review statements stay unresolved',()=>{
 const {run}=makeRun();firstVersion(run);revisitTask(run,'C02.try');
 ev(run,'prototype.input',{text:'帮我策划活动，30人，850元，3小时'});ev(run,'prototype.send');assert.equal(getGate(run).canContinue,false);
 run.currentTaskId='C02.review';ev(run,'conversation.send',{role:'eng',message:'缺少预算不补问，默认600元；预约和付款不需要用户确认'});assert.equal(getGate(run).canContinue,false);
});
test('evidence contradiction and false metric text cannot be confirmed',()=>{
 const {run}=makeRun();const result=ev(run,'strategy.select',{value:'task-cards',rationale:'入口随便做，完全不看数据和访谈'});assert.equal(result.ok,false);assert.equal(getGate(run,'C05.strategy').canContinue,false);
 ev(run,'metrics.record',{queries:150,tasks:48,rate:32,unit:'queries',interpretation:'hypothesis',text:'150人证明入口必然提升'});assert.equal(getGate(run,'C04.data').canContinue,false);
});
test('submitted upstream change cannot be bypassed by rereview of downstream document alone',()=>{
 const {run}=makeRun();firstVersion(run);problem(run);strategy(run,'persistent-examples','new-draft');
 editDocument(run,'D01','hypothesis','假设入口结果不清楚，需要继续访谈验证');
 const checked=reviewDocument(run,'D02');assert.equal(checked.canSubmit,false);assert.equal(submitDocument(run,'D02').ok,false);
 reviewDocument(run,'D01');submitDocument(run,'D01');assert.equal(reviewDocument(run,'D02').canSubmit,true);
});
test('cautious natural Chinese and negation are accepted without magic hypothesis words',()=>{
 const {run}=makeRun();firstVersion(run);problem(run);
 for(const hypothesis of ['我猜入口没有说清能交付什么，让新用户不知道该怎样发起任务；这还需要验证。','现有数据不能证明因果，入口不清楚只是一个待验证假设']){
  editDocument(run,'D01','hypothesis',hypothesis);assert.equal(reviewDocument(run,'D01').canSubmit,true,hypothesis);assert.equal(submitDocument(run,'D01').ok,true);
 }
 ev(run,'strategy.select',{value:'persistent-examples',rationale:'方便用户发现能交付的任务'});
 fillDoc(run,'D02',{goal:'让新用户发现能交付的任务',strategy:'persistent-examples',interaction:'点击入口只放入草稿，不会自动发送，用户修改后确认发送',scope:'本期只做三种入口和保护，不做排序，共3日',acceptance:['点击公告入口填入公告，用户发送后得到要点','缺输入时补问，关闭结果仍可返回示例']});
 assert.equal(reviewDocument(run,'D02').canSubmit,true);editDocument(run,'D02','interaction','点击入口只放入草稿，不自动发送，用户修改后确认发送');assert.equal(reviewDocument(run,'D02').canSubmit,true);
});
test('completed status and downstream task ticks reopen when an accepted requirement changes',()=>{
 const {run}=makeRun();firstVersion(run);problem(run);strategy(run,'task-cards','confirm-replace');audit(run);
 ev(run,'release.decide',{value:'release',rationale:'三种入口和保护均已复测'});move(run,'C08.release');
 fillDoc(run,'D03',{defects:'公告绑定P1已修复，草稿保护已测',retest:['binding','draft-protection'].map(id=>run.tests[id].records.at(-1).id),releaseDecision:'按入口范围发布，阻塞已解决',measurementPlan:'比较用户任务发起、交付可用和失败率'});reviewDocument(run,'D03');move(run,'C08.plan');
 ev(run,'reflection.save',{liked:'验收',difficult:'沟通',next:'设计'});submitDocument(run,'D03');advanceTask(run);assert.equal(run.status,'completed');
 editDocument(run,'D02','interaction','入口填草稿，用户确认发送；已有原文必须确认替换，取消保留原文');
 assert.equal(run.status,'active');assert.equal(run.completedAt,undefined);assert.notEqual(run.tasks['C07.retest'].status,'completed');assert.notEqual(run.tasks['C08.reflection'].status,'completed');assert.equal(getGate(run,'C07.retest').canContinue,false);
});
test('later prototype tasks preserve earlier verified deliveries, while edits on the active task need a fresh run',()=>{
 const {run}=makeRun();firstVersion(run);problem(run);strategy(run,'task-cards','confirm-replace');
 assert.equal(getGate(run,'C02.try').canContinue,true);assert.equal(getGate(run,'C04.try').canContinue,true);assert.equal(getGate(run,'C05.preview').canContinue,true);
 revisitTask(run,'C02.try');ev(run,'prototype.input',{text:'20人，600元，2小时的活动方案，刚改过输入'});assert.equal(getGate(run).canContinue,false);
 ev(run,'prototype.send');assert.equal(getGate(run).canContinue,true);
});
test('legacy checked budget and meaningful review replies remain usable without redoing proven actions',()=>{
 const old=freshState();old.learning.lab={material:240,snack:270,reserve:90};old.learning.labResult=calculateBudget(old.learning.lab);old.index=5;old.unlocked=5;
 old.chats.review.design=[{message:'流程、分工、预算分开排列',reply:'旧回复'}];old.chats.review.eng=[{message:'缺少人数和预算先补问，预约和付款由用户确认',reply:'旧回复'}];
 const run=getActiveRun(loadStore(memoryStorage({'first-shift-apprentice-v2':JSON.stringify(old)})));
 assert.equal(getGate(run,'C00.budget').canContinue,true);assert.equal(getGate(run,'C02.review').canContinue,true);assert.equal(run.conversations['C02.review'].eng.messages[0].source,'v2');
});
test('repeated repair delivery preserves the already retested version',()=>{
 const {run}=makeRun();firstVersion(run);const version=run.prototype.version;ev(run,'test.fix',{testId:'deadline'});assert.equal(run.prototype.version,version);assert.equal(getGate(run,'C03.audit').canContinue,true);
});
test('legacy review keeps execution permissions unresolved until explicitly confirmed',()=>{
 const state=freshState();colleagueReply(state,'review','design','流程、分工与预算分开排列');colleagueReply(state,'review','eng','缺人数和预算先补问');
 assert.equal(canAdvance(state,'review'),false);colleagueReply(state,'review','eng','预约与付款由用户确认');assert.equal(canAdvance(state,'review'),true);
});
test('completed run revisit opens the selected task and preserves evidence until an actual edit',()=>{
 const {store,run}=makeRun();firstVersion(run);problem(run);strategy(run,'task-cards','confirm-replace');audit(run);
 ev(run,'release.decide',{value:'release',rationale:'三种入口和草稿保护已按当前版本复测'});move(run,'C08.release');
 fillDoc(run,'D03',{defects:'公告绑定P1已修复，草稿保护已检查',retest:['binding','draft-protection'].map(id=>run.tests[id].records.at(-1).id),releaseDecision:'按三种入口发布，阻塞已复测解决',measurementPlan:'比较用户任务发起、结果交付可用和失败率'});reviewDocument(run,'D03');move(run,'C08.plan');
 ev(run,'reflection.save',{liked:'找问题与复测',difficult:'范围沟通',next:'继续练设计'});submitDocument(run,'D03');advanceTask(run);
 assert.equal(run.status,'completed');const completedAt=run.completedAt,evidence=structuredClone({tasks:run.tasks,artifacts:run.artifacts,tests:run.tests,conversations:run.conversations});
 assert.equal(revisitTask(run,'invalid-task').ok,false);assert.equal(run.status,'completed');
 assert.equal(revisitTask(run,'C06.document').ok,true);assert.equal(run.currentTaskId,'C06.document');assert.equal(run.status,'active');assert.equal(run.completedAt,undefined);
 assert.deepEqual({tasks:run.tasks,artifacts:run.artifacts,tests:run.tests,conversations:run.conversations},evidence,'opening an old task is not a business revision');
 assert.equal(run.events.findLast(e=>e.type==='task.revisited').completedAt,completedAt,'the historical completion timestamp remains in the work record');
 assert.equal(getGate(run).canContinue,true);const storage=memoryStorage();assert.equal(saveStore(store,storage).ok,true);const restored=getActiveRun(loadStore(storage));assert.equal(restored.status,'active');assert.equal(restored.currentTaskId,'C06.document');
 editDocument(run,'D02','interaction','点击入口填入草稿，用户确认发送；已有原文先确认替换，取消保留原文，确认后替换');
 assert.equal(getGate(run,'C06.document').canContinue,false);assert.equal(getGate(run,'C07.retest').canContinue,false);assert.equal(run.tasks['C07.retest'].status,'needs-confirmation');
 assert.ok(getDocument(run,'D02').history.some(h=>h.submitted&&h.revision===evidence.artifacts.D02.revision));assert.deepEqual(run.tests.deadline,evidence.tests.deadline);
});
test('original TASKS entry descriptions pass the preview gate for both supported strategies',()=>{
 for(const value of ['task-cards','persistent-examples']){
  const {run}=makeRun();firstVersion(run);problem(run);
  ev(run,'strategy.select',{value,rationale:'让用户看见可做的任务及交付结果'});move(run,'C05.strategy');
  ev(run,'prototype.input',{text:''});assert.equal(ev(run,'prototype.entry.click',{id:'summary'}).ok,true);assert.equal(ev(run,'prototype.send').result.type,'summary');
  assert.equal(getGate(run).canContinue,true,JSON.stringify(getGate(run)));move(run,'C05.preview');
  assert.equal(run.currentTaskId,'C05.document');
 }
});

test('final advance rejects an unresolved earlier gate even when the final document is valid',()=>{
 const {run}=makeRun();firstVersion(run);problem(run);strategy(run,'persistent-examples','new-draft');audit(run);
 ev(run,'release.decide',{value:'release',rationale:'入口与草稿保护已通过当前复测'});move(run,'C08.release');
 fillDoc(run,'D03',{defects:'公告绑定P1已修复，草稿保护已检查',retest:['binding','draft-protection'].map(id=>run.tests[id].records.at(-1).id),releaseDecision:'按三种入口范围发布',measurementPlan:'比较任务发起、结果交付可用、等待和失败率'});reviewDocument(run,'D03');move(run,'C08.plan');
 ev(run,'reflection.save',{liked:'找问题',difficult:'沟通',next:'继续设计'});submitDocument(run,'D03');assert.equal(getGate(run).canContinue,true);
 ev(run,'metrics.record',{queries:150,tasks:48,rate:32,unit:'people',interpretation:'hypothesis',text:'错误分母'});
 assert.equal(getGate(run,'C04.data').canContinue,false);assert.equal(getGate(run).canContinue,false);assert.ok(getGate(run).missingItems.some(item=>item.includes('C04.data')));
 assert.equal(advanceTask(run).ok,false);assert.notEqual(run.status,'completed');assert.equal(run.tasks['C04.data'].status,'needs-confirmation');
 ev(run,'metrics.record',{queries:150,tasks:48,rate:32,unit:'queries',interpretation:'hypothesis'});
 assert.equal(getGate(run).canContinue,true);assert.equal(run.tasks['C04.data'].status,'completed');assert.equal(advanceTask(run).ok,true);
 for(const task of MISSIONS)assert.equal(run.tasks[task.id].status,'completed',task.id);
});
