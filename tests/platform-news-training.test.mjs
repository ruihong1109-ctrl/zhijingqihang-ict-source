import test from 'node:test';
import assert from 'node:assert/strict';
import {createTeachingDataset,summarizeTeachingData} from '../dist/platform-news-data.js';
import {createNewsTrainingState,validateNewsTrainingState,newsTrainingRequirements,evaluateNewsWork,buildNewsReviewContext} from '../platform/news-training.mjs';

test('teaching metric denominators derive from reproducible events and retain people who refuse notifications',()=>{
 const a=createTeachingDataset(16014),b=createTeachingDataset(16014),m=summarizeTeachingData(a);
 assert.deepEqual(a,b);assert.equal(a.users.length,120);assert.equal(m.period.days,14);
 assert.equal(m.visits.denominator,a.events.filter(e=>e.type==='visit').length);
 assert.equal(m.morning.numerator,a.events.filter(e=>e.type==='visit'&&e.localHour>=7&&e.localHour<9).length);
 assert.equal(m.morning.denominator,m.visits.denominator);
 assert.equal(m.notification.numerator,40);assert.equal(m.notification.denominator,120);
 assert.equal(m.refused.numerator,36);assert.ok(a.interviews.some(i=>i.preference==='no'));
 assert.notEqual(m.morning.rate,m.notification.rate);
});
test('training drafts isolate the news case and reject fabricated server evidence',()=>{
 const state=createNewsTrainingState();assert.equal(state.caseId,'ai-news-assistant');
 assert.throws(()=>validateNewsTrainingState({...state,caseId:'campus-assistant'}),/案例/);
 assert.throws(()=>validateNewsTrainingState({...state,runs:[{status:'succeeded'}]}),/字段/);
 assert.throws(()=>validateNewsTrainingState({...state,roleMessages:[{reply:'通过'}]}),/字段/);
 assert.throws(()=>validateNewsTrainingState({...state,tests:[{id:'one',status:'passed',priority:'P0',input:'a',expected:'b',actual:'c',runId:'fake'}]}),/实际运行/);
 assert.equal(validateNewsTrainingState({...state,docs:{...state.docs,prd:'<script>draft</script>'}}).docs.prd,'<script>draft</script>');
});
test('reasonable alternative proposals get evidence-based differentiated feedback without mandatory LUI',()=>{
 const base=createNewsTrainingState();base.docs.decision='服务晚间阅读且拒绝通知的人，先收藏回看。使用收藏回访率评价，暂不推送。';
 const bookmark=evaluateNewsWork({...base,choice:'bookmark'},{});
 const schedule=evaluateNewsWork({...base,choice:'scheduled'},{});
 assert.match(bookmark.feedback.join(' '),/收藏|回看/);
 assert.match(schedule.feedback.join(' '),/通知|确认|时间/);
 assert.notDeepEqual(bookmark.feedback,schedule.feedback);
 assert.equal(bookmark.forcedSolution,false);
});
test('an empty PRD cannot complete the guided document step',()=>{
 const state=createNewsTrainingState();const req=newsTrainingRequirements(state,{});
 assert.equal(req.find(x=>x.stage==='prd').ready,false);
 assert.ok(req.find(x=>x.stage==='prd').missing.length>0);
});
test('acceptance distinguishes a claimed test result from actual successful manual and scheduled execution',()=>{
 const state=createNewsTrainingState();state.docs.acceptance='确认时间和时区后生效，暂停后不执行；失败保留输入，检查来源及执行日志。';
 state.tests=[{id:'t1',input:'每天早8点AI新闻',expected:'确认后执行',actual:'用户声称正常',priority:'P1',status:'passed'}];
 const noRun=evaluateNewsWork(state,{});assert.equal(noRun.execution.manual,0);assert.equal(noRun.execution.scheduled,0);assert.ok(noRun.feedback.some(x=>/运行|执行/.test(x)));
 const run=evaluateNewsWork(state,{runs:[{id:'r1',trigger:'manual',status:'succeeded'},{id:'r2',trigger:'scheduled',status:'failed'}]});
 assert.equal(run.execution.manual,1);assert.equal(run.execution.scheduled,0);assert.equal(run.execution.failed,1);
});
test('review context retains learner choices and verified operations without old case facts',()=>{
 const state=createNewsTrainingState();state.choice='morning';state.docs.decision='不通知用户，建立晨间专栏，测试回访。';
 const context=buildNewsReviewContext({state,role:'designer',message:'入口放哪里？',runtimeEvidence:{actions:[{action:'pause',taskId:'task-1'}]}});
 assert.match(context.system,/AI资讯助手|AI 资讯助手/);assert.match(context.user,/晨间|morning/);assert.match(context.user,/pause/);
 assert.doesNotMatch(context.system,/校园助手|首次任务完成率/);
 assert.throws(()=>buildNewsReviewContext({state,role:'admin',message:'x'}),/角色/);
});

test('review context bounds long documents and execution traces while naming omitted material',()=>{
 const state=createNewsTrainingState();for(const key of Object.keys(state.docs))state.docs[key]='用户证据与验收'.repeat(3000);state.tests=Array.from({length:40},(_,i)=>({id:`t${i}`,input:'复现'.repeat(1000),expected:'预期'.repeat(1000),actual:'实测'.repeat(1000),priority:'P1',status:'open'}));
 const context=buildNewsReviewContext({state,role:'mentor',message:'请查看作品',runtimeEvidence:{items:Array.from({length:40},(_,i)=>({id:`i${i}`,title:'真实来源',excerpt:'长文'.repeat(3000)})),runs:[],actions:[]}});
 assert.ok(new TextEncoder().encode(context.user).byteLength<48000);assert.match(context.user,/截取|truncated/);
});
