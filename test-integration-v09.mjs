import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore,startRun} from './dist/career-store.js';
import {applyEvent,getGate} from './dist/apprentice-missions.js';
import {editDocument,reviewDocument} from './dist/apprentice-documents.js';
import {getScene} from './dist/apprentice-director.js';

const fresh=()=>startRun(createStore());
const emit=(run,type,payload={})=>applyEvent(run,{type,...payload});
const lines=(run,id)=>getScene(id,{profile:{name:'阿宁'},run}).beats.map(b=>b.text).join('\n');

test('a rejected causal statement does not silently satisfy the metrics gate',()=>{
  const run=fresh();
  const result=emit(run,'metrics.record',{queries:150,tasks:48,rate:32,unit:'queries',interpretation:'hypothesis',text:'这已经证明入口改版一定会提升效果。'});
  assert.equal(result.ok,false);
  assert.equal(getGate(run,'C04.data').canContinue,false);
});

test('natural uncertainty and an explicit denial of causal proof remain valid hypotheses',()=>{
  const run=fresh();
  for(const citationId of ['metrics-total','interview-xiaoyu'])emit(run,'evidence.cite',{citationId});
  const fields={observations:'150条提问中只有48条任务请求，用户访谈提到不知道入口能做什么。',evidence:['metrics-total','interview-xiaoyu'],validation:'找同类新用户比较任务发起、结果可用和失败情况。'};
  for(const [key,value] of Object.entries(fields))editDocument(run,'D01',key,value);
  for(const hypothesis of ['我猜入口没有说清能交付什么，让新用户不知道该怎样发起任务；这还需要验证。','现有数据不能证明因果，入口不清楚只是一个待验证假设。']){
    editDocument(run,'D01','hypothesis',hypothesis);
    const result=reviewDocument(run,'D01');
    assert.equal(result.canSubmit,true,JSON.stringify(result.issues));
  }
});

test('budget dialogue reflects the real calculation and a later edit invalidates the statement',()=>{
  const run=fresh();
  emit(run,'budget.edit',{field:'material',value:230});
  emit(run,'budget.edit',{field:'reserve',value:90});
  emit(run,'budget.calculate');
  assert.match(lines(run,'S03'),/590/);
  emit(run,'budget.edit',{field:'reserve',value:150});
  assert.doesNotMatch(lines(run,'S03'),/这次合计590/);
});

test('an unconfirmed default draft policy is not presented as the learner decision',()=>{
  const run=fresh();
  assert.doesNotMatch(lines(run,'S11'),/你已经约定/);
  emit(run,'development.confirm',{draftProtection:'new-draft',dynamicSort:true,releasePlan:'delay',rationale:'保留原文，排序需额外一天半，告知团队延期。'});
  assert.match(lines(run,'S11'),/保留原文/);
  assert.match(lines(run,'S11'),/一点五日|1.5/);
});

test('release dialogue uses real test records and becomes pending after requirements change',()=>{
  const run=fresh();
  emit(run,'strategy.select',{value:'persistent-examples',rationale:'给用户常驻入口'});
  emit(run,'development.confirm',{draftProtection:'new-draft',dynamicSort:false,releasePlan:'on-time',rationale:'保留用户原文'});
  assert.match(lines(run,'S13'),/还需要复测/);
  emit(run,'test.run',{testId:'binding'});
  emit(run,'defect.report',{testId:'binding',steps:'点击公告入口',expected:'填入公告内容',actual:'入口填入学习计划',priority:'P1'});
  emit(run,'test.fix',{testId:'binding'});
  assert.match(lines(run,'S13'),/还需要复测/);
  emit(run,'test.run',{testId:'binding'});
  emit(run,'test.run',{testId:'draft-protection'});
  assert.match(lines(run,'S13'),/两项复测都有当前版本/);
  editDocument(run,'D02','interaction','入口填草稿，由用户确认发送；已有原文时另开新草稿。');
  assert.match(lines(run,'S13'),/还需要复测/);
});

test('ordinary document editing does not repeatedly embed the entire revision history in the save',()=>{
  const store=createStore(),run=startRun(store);
  const sentence='入口先填草稿，由用户修改后确认发送，已有原文时先确认替换，取消后保留原文。';
  const edit=i=>emit(run,'document.edit',{docId:'D02',field:'interaction',value:sentence.repeat(10)+i});
  for(let i=0;i<100;i++)edit(i);
  const first=Buffer.byteLength(JSON.stringify(store));
  assert.ok(first<1000000,`100 edits used ${first} bytes`);
  for(let i=100;i<300;i++)edit(i);
  const later=Buffer.byteLength(JSON.stringify(store));
  assert.ok(later<first*4,`revision history grew superlinearly: ${first} -> ${later}`);
  assert.equal(run.artifacts.D02.fields.interaction,sentence.repeat(10)+'299');
});
