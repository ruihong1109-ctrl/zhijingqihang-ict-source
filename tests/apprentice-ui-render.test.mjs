import test from 'node:test';
import assert from 'node:assert/strict';
import {renderTaskControls,escapeHTML} from '../dist/apprentice-task-views.js';
import {createStore,startRun,updateProfile} from '../dist/career-store.js';
import {MISSIONS,applyEvent,getGate,exportWorkRecord} from '../dist/apprentice-missions.js';
import {getDocument,editDocument} from '../dist/apprentice-documents.js';

const decode=value=>String(value).replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const fixture=()=>{const store=createStore();const run=startRun(store);return {store,run};};
const view=(state,id,extra={})=>renderTaskControls({...state,task:MISSIONS.find(task=>task.id===id),...extra});
const buttons=html=>[...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map(([,attrs,label])=>({
  label:decode(label.replace(/<[^>]*>/g,'')),type:attrs.match(/data-event="([^"]+)"/)?.[1],
  payload:JSON.parse(decode(attrs.match(/data-payload="([^"]*)"/)?.[1]||'{}'))
})).filter(button=>button.type);
const buttonEvent=(html,type,where=()=>true)=>{const b=buttons(html).find(item=>item.type===type&&where(item));assert.ok(b,`missing ${type}`);return {type:b.type,...b.payload};};
const deepFreeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.freeze(value);Object.values(value).forEach(deepFreeze);}return value;};

test('27任务使用真实核心状态渲染，全部只读且没有占位任务',()=>{
  const state=fixture();deepFreeze(state);
  for(const task of MISSIONS){
    const html=renderTaskControls({...state,task});
    assert.match(html,/class="task-panel/ ,task.id);
    assert.doesNotMatch(html,/正在接入|无法识别这个任务/,task.id);
    assert.ok(html.includes('data-event=')||html.includes('data-action='),task.id);
    assert.doesNotMatch(html,/\bundefined\b|\[object Object\]/,task.id);
  }
  assert.equal(MISSIONS.length,27);
});

test('预算首次可以修改；显示核心的当前计算，改值后不显示旧结果',()=>{
  const state=fixture();state.run.currentTaskId='C00.budget';
  let html=view(state,'C00.budget');
  assert.match(html,/id="budget-material"/);assert.match(html,/600元/);
  assert.doesNotMatch(html,/<input[^>]+disabled/);
  assert.equal((html.match(/<form data-event="budget.edit"/g)||[]).length,3);
  applyEvent(state.run,{type:'budget.edit',field:'reserve',value:90});
  applyEvent(state.run,{type:'budget.calculate'});
  assert.equal(getGate(state.run).canContinue,true);
  html=view(state,'C00.budget');assert.match(html,/600 元/);
  applyEvent(state.run,{type:'budget.edit',field:'reserve',value:150});
  html=view(state,'C00.budget');assert.doesNotMatch(html,/class="budget-total"/);
  assert.equal(getGate(state.run).canContinue,false);
});

test('组件表单使用CORE的parts字段与四个按顺序提交的loop值',()=>{
  const html=view(fixture(),'C00.components');
  for(const key of ['decision','information','action'])assert.match(html,new RegExp(`name="parts\\.${key}"`));
  assert.equal((html.match(/name="loop"/g)||[]).length,4);
  assert.match(html,/value="tools"/);assert.match(html,/data-event="components.check"/);
});

test('原型输入不会触发发送，两种常驻入口都与核心真实执行一致',()=>{
  for(const strategy of ['task-cards','persistent-examples']){
    const state=fixture();state.run.currentTaskId='C05.strategy';
    assert.equal(applyEvent(state.run,{type:'strategy.select',value:strategy,rationale:'让用户能找到入口与任务结果'}).ok,true);
    state.run.currentTaskId='C05.preview';
    const html=view(state,'C05.preview');
    assert.match(html,strategy==='task-cards'?/entry-cards/:/entry-examples/);
    assert.match(html,/<form data-event="prototype.input"/);
    assert.match(html,/<textarea[^>]*name="text"[^>]*data-event="prototype.input"/);
    const clicked=applyEvent(state.run,buttonEvent(html,'prototype.entry.click',b=>b.payload.id==='summary'));
    assert.equal(clicked.ok,true);assert.equal(state.run.prototype.sent,0);
    assert.equal(state.run.prototype.result,null);
    const send=applyEvent(state.run,buttonEvent(html,'prototype.send'));
    assert.equal(send.ok,true);assert.equal(state.run.prototype.result.type,'summary');
    assert.equal(state.run.prototype.sent,1);
  }
});

test('草稿冲突的保留与确认按钮往返核心，取消不会丢字',()=>{
  const state=fixture();state.run.currentTaskId='C05.preview';
  applyEvent(state.run,{type:'prototype.input',text:'我刚写的原文<&"'});
  applyEvent(state.run,{type:'prototype.entry.click',id:'study'});
  let html=view(state,'C05.preview');
  assert.match(html,/我刚写的原文&lt;&amp;&quot;/);
  assert.equal(applyEvent(state.run,buttonEvent(html,'prototype.entry.cancel')).ok,true);
  assert.equal(state.run.prototype.draft,'我刚写的原文<&"');
  applyEvent(state.run,{type:'prototype.entry.click',id:'study'});
  html=view(state,'C05.preview');
  assert.equal(applyEvent(state.run,buttonEvent(html,'prototype.entry.click',b=>b.payload.confirm===true)).ok,true);
  assert.match(state.run.prototype.draft,/7天/);assert.equal(state.run.prototype.sent,0);
});

test('日期验收按实际失败、报告、修复、复测分阶段显示',()=>{
  const state=fixture();state.run.currentTaskId='C03.audit';
  let html=view(state,'C03.audit');
  assert.doesNotMatch(html,/data-event="test.fix"/);
  applyEvent(state.run,buttonEvent(html,'test.run'));
  html=view(state,'C03.audit');assert.match(html,/data-event="defect.report"/);
  assert.match(html,/周五18:00/);assert.equal(getGate(state.run).canContinue,false);
  applyEvent(state.run,{type:'defect.report',testId:'deadline',steps:'发送原公告检查日期',expected:'公告没有提供截止日期，应待确认',actual:'公告结果编造周五截止日期',priority:'P1'});
  html=view(state,'C03.audit');applyEvent(state.run,buttonEvent(html,'test.fix'));
  assert.equal(getGate(state.run).canContinue,false);
  html=view(state,'C03.audit');assert.match(html,/用同一公告复测修复版/);
  applyEvent(state.run,buttonEvent(html,'test.run'));
  assert.equal(getGate(state.run).canContinue,true);
});

test('C02配置中的必要输出与人工权限使用同名checkbox数组',()=>{
  const html=view(fixture(),'C02.configure');
  assert.equal((html.match(/name="sections"/g)||[]).length,3);
  assert.equal((html.match(/name="humanConfirm"/g)||[]).length,2);
  for(const name of ['people','budgetCNY','durationHours'])assert.ok(html.includes(`name="${name}"`));
});

test('评审按当前已确认问题决定默认同事，旧消息原文可回看',()=>{
  const state=fixture();state.run.currentTaskId='C02.review';
  let html=view(state,'C02.review');assert.match(html,/data-role="design"/);
  applyEvent(state.run,{type:'conversation.send',role:'design',message:'流程、分工和预算分开显示，按执行顺序排列。'});
  html=view(state,'C02.review');
  assert.ok(html.indexOf('data-role="eng"')<html.indexOf('data-role="design"'));
  assert.match(html,/流程、分工和预算分开显示/);
  assert.equal((html.match(/name="message"/g)||[]).length,2);
  assert.match(html,/data-task-id="C02.review"/);
});

test('文档只显示一个字段，接受数组、不创建产物、不越界',()=>{
  const state=fixture();state.run.currentTaskId='C04.document';
  const before=JSON.stringify(state.run);
  view(state,'C04.document');assert.equal(JSON.stringify(state.run),before);
  state.run.facts.citations=['metrics-total','interview-xiaoyu'];
  const doc=getDocument(state.run,'D01');
  editDocument(state.run,'D01','evidence',['metrics-total','interview-xiaoyu']);
  let html=view(state,'C04.document',{document:doc,fieldIndex:1});
  assert.match(html,/data-doc-field="evidence"/);
  assert.doesNotMatch(html,/data-doc-field="observations"/);
  assert.equal((html.match(/name="value"[^>]*checked/g)||[]).length,2);
  assert.match(html,/data-action="doc-prev"/);assert.match(html,/data-action="doc-next"/);
  html=view(state,'C04.document',{document:doc,fieldIndex:99});
  assert.match(html,/data-doc-field="validation"/);
  assert.match(html,/data-action="doc-review"/);assert.match(html,/data-action="doc-submit"/);
});

test('外来run的文档不会替代当前run文字',()=>{
  const state=fixture();const doc=getDocument(state.run,'D01');
  doc.fields.observations='当前体验的任务入口问题';
  const foreign={...doc,runId:'other-run',fields:{observations:'另一份不该出现的档案'}};
  const html=view(state,'C04.document',{document:foreign});
  assert.match(html,/当前体验的任务入口问题/);assert.doesNotMatch(html,/另一份不该出现/);
});

test('D02修改后，发布与复测控件不会把旧passed记录当作当前通过',()=>{
  const state=fixture();const p=state.run.prototype;
  state.run.tests.binding={records:[{id:'binding-old',testId:'binding',version:p.version,requirementsRevision:0,passed:true}],report:{priority:'P1'}};
  state.run.tests['draft-protection']={records:[{id:'draft-old',testId:'draft-protection',version:p.version,requirementsRevision:0,passed:true}]};
  assert.match(view(state,'C08.release'),/公告入口绑定：当前检查通过/);
  editDocument(state.run,'D02','interaction','用户点击先填草稿，再发送；取消确认时保留原文。');
  const html=view(state,'C08.release');assert.match(html,/公告入口绑定：尚缺有效复测/);
  assert.match(view(state,'C07.retest'),/要求或版本已变化，请重新操作/);
});

test('所有按钮payload可作为JSON恢复，用户文字与结果均转义',()=>{
  const state=fixture();state.run.prototype.draft='<img src=x onerror="alert(1)">';
  state.run.prototype.result={ok:true,title:'<script>bad</script>',lines:['<svg onload=bad()>']};
  const before=JSON.stringify(state);
  for(const task of MISSIONS){
    const html=renderTaskControls({...state,task});buttons(html);
    assert.doesNotMatch(html,/<script>|<svg onload|<img src=x/);
    assert.doesNotMatch(html,/<button\b[^>]*\bonclick=/);
  }
  assert.equal(JSON.stringify(state),before);
  assert.equal(escapeHTML('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;');
});

test('同类表单与文档字段的草稿键独立，恢复时不串内容',()=>{
  const state=fixture();
  for(const id of ['C00.budget','C02.review','C05.preview']){
    const html=view(state,id),keys=[...html.matchAll(/data-draft-key="([^"]+)"/g)].map(m=>m[1]);
    const count=(html.match(/<form\b/g)||[]).length;
    assert.equal(keys.length,count,id);assert.equal(new Set(keys).size,keys.length,id);
  }
  const first=view(state,'C04.document',{fieldIndex:0}),second=view(state,'C04.document',{fieldIndex:1});
  assert.notEqual(first.match(/data-draft-key="([^"]+)"/)[1],second.match(/data-draft-key="([^"]+)"/)[1]);
});

test('data-doc-field只标在可读值的控件，select和checkbox组有文档身份',()=>{
  const state=fixture();state.run.facts.citations=['metrics-total'];
  for(const [taskId,index] of [['C04.document',0],['C04.document',1],['C05.document',1]]){
    const html=view(state,taskId,{fieldIndex:index});
    assert.doesNotMatch(html,/<form[^>]*data-doc-field=/);
    assert.match(html,/<(?:input|select|textarea)[^>]*data-doc-field=/);
  }
});

test('绑定复现记录显示中文任务与草稿，渲染不改变原始记录或导出',()=>{
  const state=fixture();state.run.currentTaskId='C05.strategy';
  assert.equal(applyEvent(state.run,{type:'strategy.select',value:'task-cards',rationale:'让入口说明要做的任务'}).ok,true);
  state.run.currentTaskId='C07.report';
  assert.equal(applyEvent(state.run,{type:'test.run',testId:'binding'}).ok,true);
  const record=state.run.tests.binding.records.at(-1);
  assert.equal(record.expected.actual,'summary');assert.equal(record.actual.actual,'study');
  const before=JSON.stringify(state);
  const exported=exportWorkRecord(state.store,structuredClone(state.run));
  deepFreeze(state);
  const html=view(state,'C07.report');
  const result=html.match(/<article class="test-record">([\s\S]*?)<\/article>/)?.[1];
  assert.ok(result);
  assert.match(result,/填入的任务：公告整理/);assert.match(result,/填入的任务：学习计划/);
  assert.ok(result.includes(`草稿内容：${escapeHTML(record.actual.draft)}`));
  assert.doesNotMatch(result,/actual|draft|summary|study|&quot;/);
  assert.equal(JSON.stringify(state),before);
  assert.deepEqual(exportWorkRecord(state.store,structuredClone(state.run)),exported);
});

test('两种草稿保护记录逐项展示中文成功或未满足，原始布尔值不变',()=>{
  for(const policy of ['confirm-replace','new-draft']){
    const state=fixture();state.run.currentTaskId='C06.agreement';
    assert.equal(applyEvent(state.run,{type:'development.confirm',draftProtection:policy,dynamicSort:false,releasePlan:'on-time',rationale:'保留用户原文，按当前范围交付'}).ok,true);
    state.run.currentTaskId='C07.retest';
    assert.equal(applyEvent(state.run,{type:'test.run',testId:'draft-protection'}).ok,true);
    for(const satisfied of [true,false]){
      const sample=structuredClone(state),record=sample.run.tests['draft-protection'].records.at(-1);
      // Exercise both display outcomes without changing the core event implementation.
      for(const key of ['preserve','cancel','replace','newDraft'])if(key in record.actual)record.actual[key]=satisfied;
      record.passed=satisfied;
      const before=JSON.stringify(sample);deepFreeze(sample);
      const html=view(sample,'C07.retest');
      const result=html.match(/<article class="test-record">([\s\S]*?)<\/article>/)?.[1];
      assert.ok(result);
      assert.ok(result.includes(policy==='new-draft'?'草稿保护约定：保留原文，另开草稿':'草稿保护约定：确认后替换'));
      const actual=result.split('<dt>实际</dt>')[1],status=satisfied?'成功':'未满足';
      const labels=policy==='new-draft'?['保留原文','另开任务草稿']:['保留原文','取消时保留原文','确认后替换内容'];
      for(const label of labels)assert.ok(actual.includes(`${label}：${status}`),`${policy} ${label} ${status}`);
      assert.doesNotMatch(result,/policy|preserve|cancel|replace|newDraft|true|false|&quot;/);
      assert.equal(JSON.stringify(sample),before);
    }
  }
});
