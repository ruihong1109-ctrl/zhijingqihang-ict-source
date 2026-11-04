import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const engineURL = new URL('./dist/cases/career-engine.js', import.meta.url);
const engine = existsSync(engineURL) ? await import(engineURL) : null;
const catalogURL = new URL('./dist/careers.js', import.meta.url);
const catalog = existsSync(catalogURL) ? await import(catalogURL) : null;
function api() { assert.ok(engine, '职业业务引擎尚未实现'); return engine; }
function run(id='flowdesk-design') {
  const r={runId:'test-'+id,caseId:id,careerId:id.slice(9),currentTaskId:'',updatedAt:0};
  api().initializeCareerRun(r); return r;
}
function goodDecision(r,choiceId) {
  const t=api().getCareerTask(r);
  return api().applyCareerEvent(r,{type:'decision',choiceId:choiceId||t.choices.find(c=>c.viable).id,
    citationIds:[t.materials[0].id],reason:t.materials[0].text+'。先核对材料，再按本次范围验证。'});
}
test('六职业七案例，49个旧节点与九类模板完整保留',()=>{
  assert.ok(catalog,'职业元数据尚未实现');assert.equal(catalog.CAREERS.length,6);assert.equal(catalog.CASES.length,7);
  const cases=catalog.CASES.filter(c=>c.id!=='campus-agent').map(c=>catalog.getCase(c.id));
  assert.deepEqual(cases.map(c=>c.tasks.length),[9,8,8,8,8,8]);
  assert.equal(cases.flatMap(c=>c.tasks).length,49);assert.equal(Object.keys(api().CAREER_TEMPLATES).length,9);
  assert.equal(catalog.CAREER_MIGRATION_MAP.length,49);
  assert.equal(catalog.getCaseHref('campus-agent'),'apprentice.html');
  assert.equal(catalog.getCaseHref('flowdesk-dev'),'career-route.html?case=flowdesk-dev');
  cases.forEach(c=>c.tasks.forEach((t,i)=>{assert.equal(t.source.sceneIndex,i);assert.equal(t.source.routeId,c.careerId)}));
});
test('部分损坏的操作输入和决定引用可恢复，保留可读字段并撤销不可靠的通过状态',()=>{
  const e=api(),r=run('flowdesk-ops'),t=e.getCareerTask(r);
  r.careerData.operations[t.id]={revision:2,checkedRevision:2,input:{groups:null,plans:{activation:{owner:'保留客户运营'},escalation:null}},check:{ok:true,result:null}};
  r.careerData.decisions[t.id]={choiceId:t.choices[0].id,reason:'保留原解释',citationIds:{bad:true},accepted:true};
  r.careerData.completedAt='2026-10-08T00:00:00.000Z';
  r.careerData.recovery='损坏的恢复记录';
  assert.doesNotThrow(()=>e.initializeCareerRun(r));
  assert.equal(r.careerData.operations[t.id].input.plans.activation.owner,'保留客户运营');
  assert.deepEqual(r.careerData.operations[t.id].input.groups,{a:'',b:'',c:''});
  assert.equal(r.careerData.operations[t.id].check,null);
  assert.equal(r.careerData.decisions[t.id].reason,'保留原解释');
  assert.deepEqual(r.careerData.decisions[t.id].citationIds,[]);
  assert.equal(r.careerData.decisions[t.id].accepted,false);
  assert.equal(r.careerData.completedAt,null);
  assert.equal(e.getCareerGuidance(r).stage,'operation');
  assert.equal(r.careerData.recovery['operation-'+t.id].input.plans.activation.owner,'保留客户运营');
});
test('连续选第一项无法取得49节点放行；合理替代取舍产生不同交接',()=>{
  api();const cases=catalog.CASES.filter(c=>c.id!=='campus-agent').map(c=>catalog.getCase(c.id));
  assert.ok(cases.flatMap(c=>c.tasks).some(t=>!t.choices[0].viable));
  const a=run(),b=run();const task=api().getCareerTask(a);const viable=task.choices.filter(c=>c.viable);
  assert.ok(viable.length>=2);assert.equal(goodDecision(a,viable[0].id).ok,true);assert.equal(goodDecision(b,viable[1].id).ok,true);
  assert.notEqual(a.careerData.handoff,b.careerData.handoff);
});
test('无关解释及与决定矛盾的解释不放行，保存输入',()=>{
  const r=run();const t=api().getCareerTask(r),choice=t.choices.find(c=>c.viable);
  const bad=api().applyCareerEvent(r,{type:'decision',choiceId:choice.id,citationIds:[t.materials[0].id],reason:'苹果很好吃，我今天出去散步。'});
  assert.equal(bad.ok,false);assert.equal(api().getCareerGate(r).canContinue,false);
  const conflict=api().applyCareerEvent(r,{type:'decision',choiceId:choice.id,citationIds:[t.materials[0].id],reason:'完全不看数据，不核对材料，直接上线。'});
  assert.equal(conflict.ok,false);assert.match(conflict.reply,/矛盾|核对|澄清/);
  assert.equal(r.careerData.decisions[t.id].reason,'完全不看数据，不核对材料，直接上线。');
});
test('设计的真实排列预览：确认在权限范围之后；修改后旧预览失效',()=>{
  const e=api();assert.equal(e.evaluateOperation('design',{order:['confirm','scope','role','preview']}).ok,false);
  assert.equal(e.evaluateOperation('design',{order:['role','scope','preview','confirm']}).ok,true);
  const r=run();goodDecision(r);
  e.applyCareerEvent(r,{type:'operation-edit',input:{order:['role','scope','preview','confirm']}});
  e.applyCareerEvent(r,{type:'operation-run'});assert.equal(e.getCareerGate(r).canContinue,true);
  e.applyCareerEvent(r,{type:'operation-edit',input:{order:['confirm','role','scope','preview']}});
  assert.equal(e.getCareerGate(r).canContinue,false);
});
test('研发运行空值、权限、停用和正常用例；按钮或修复文字不能伪造测试',()=>{
  const e=api();const bad=e.evaluateOperation('dev',{condition:"user.permissions.includes('create')"});
  assert.equal(bad.ok,false);assert.ok(bad.result.tests.some(t=>!t.passed));
  const fixed=e.evaluateOperation('dev',{condition:"user?.permissions?.includes('create') && user.active === true"});
  assert.equal(fixed.ok,true);assert.equal(fixed.result.tests.length,5);
  const r=run('flowdesk-dev');goodDecision(r);e.applyCareerEvent(r,{type:'operation-edit',input:{condition:"user?.permissions?.includes('create') && user.active === true"}});
  assert.equal(e.getCareerGate(r).canContinue,false);assert.equal(e.applyCareerEvent(r,{type:'operation-run'}).ok,true);
  assert.equal(e.getCareerGate(r).canContinue,true);
});
test('运营分组需有针对性的跟进责任人；HR筛选与排期依据岗位材料',()=>{
  const e=api();assert.equal(e.evaluateOperation('ops',{groups:{},plans:{}}).ok,false);
  assert.equal(e.evaluateOperation('ops',{groups:{a:'activation',b:'escalation',c:'renewal'},plans:{activation:{owner:'客户成功',action:'培训',day:2},escalation:{owner:'研发',action:'升级',day:1},renewal:{owner:'商务',action:'复盘',day:3}}}).ok,true);
  assert.equal(e.evaluateOperation('hr',{selected:['B'],slot:'wed-10',reason:'名校背景'}).ok,false);
  assert.equal(e.evaluateOperation('hr',{selected:['A'],slot:'thu-14',reason:'A有客户问题记录和表格分析实例，按岗位标准确认本人动作。'}).ok,true);
});
test('市场预算真实计算，渠道UTM不同且完整；企业分母与事件次数不能混用',()=>{
  const e=api();assert.equal(e.evaluateOperation('brand',{budget:{media:90000,search:1000,email:0},utm:{}}).ok,false);
  const input={budget:{media:30000,search:40000,email:10000},utm:{media:'industry',search:'search',email:'crm'},campaign:'flowdesk-pilot',headline:'跨门店工单可追踪，预约演示'};
  assert.equal(e.evaluateOperation('brand',input).ok,true);
  assert.equal(e.evaluateOperation('brand',{...input,headline:'节省50%人工成本'}).ok,false);
  assert.equal(e.evaluateOperation('pm',{numerator:118,denominator:240,unit:'企业'}).ok,false);
  assert.equal(e.evaluateOperation('pm',{numerator:101,denominator:240,unit:'企业'}).result.rate,42.083333333333336);
});
test('无关四栏文档不能提交；改稿失效、引用绑定当前节点',()=>{
  const e=api(),r=run();const t=e.getCareerTask(r);
  e.applyCareerEvent(r,{type:'document-edit',docId:t.templateId,fields:{goal:'苹果散步',evidence:'苹果散步',action:'苹果散步',verification:'苹果散步'},citationIds:[t.materials[0].id]});
  assert.equal(e.reviewCareerDocument(r,t.templateId).ok,false);
  assert.equal(e.applyCareerEvent(r,{type:'document-submit',docId:t.templateId}).ok,false);
  const text=t.materials[0].text;
  e.applyCareerEvent(r,{type:'document-edit',docId:t.templateId,fields:{goal:text+'确认用户问题',evidence:text,action:text+'按权限流程调整并预览',verification:text+'复测权限并由负责人确认'},citationIds:[t.materials[0].id]});
  assert.equal(e.reviewCareerDocument(r,t.templateId).ok,true);
  assert.equal(e.applyCareerEvent(r,{type:'document-submit',docId:t.templateId}).ok,true);
  e.applyCareerEvent(r,{type:'document-edit',docId:t.templateId,fields:{goal:'苹果散步'}});
  assert.equal(r.careerData.documents[t.templateId].status,'draft');assert.equal(e.reviewCareerDocument(r,t.templateId).ok,false);
});
test('两次体验隔离，重复事件幂等，成果只导出本次记录',()=>{
  const e=api(),a=run(),b=run('flowdesk-hr');b.runId='other';goodDecision(a);
  const task=e.getCareerTask(a);const evt={id:'once',type:'scene-next'};e.applyCareerEvent(a,evt);const cursor=a.careerData.sceneCursor[task.id];e.applyCareerEvent(a,evt);
  assert.equal(a.careerData.sceneCursor[task.id],cursor);assert.deepEqual(b.careerData.decisions,{});
  const report=e.exportCareerRecord({profile:{name:'测试昵称'},runs:{[a.runId]:a,[b.runId]:b}},a);
  assert.equal(report.runId,a.runId);assert.equal(report.playerName,'测试昵称');assert.equal(report.caseId,'flowdesk-design');assert.ok(!report.score);
});
test('自然意译可表达材料依据，不要求复制原句',()=>{
  const r=run(),e=api(),t=e.getCareerTask(r);
  const response=e.applyCareerEvent(r,{type:'decision',choiceId:t.choices.find(c=>c.viable).id,citationIds:[t.materials[0].id],reason:'我想先跟管理员一起走一遍操作，看看复制权限的入口在哪，再对照客服反馈。'});
  assert.equal(response.ok,true,response.reply);
});
test('完成后修改已交付文档，相关完成状态立即撤销',()=>{
  const r=run(),e=api();r.careerData.completedAt='2026-10-08T00:00:00Z';
  const t=e.getCareerTask(r);e.applyCareerEvent(r,{type:'document-edit',docId:t.templateId,fields:{goal:'已改稿'}});
  assert.equal(r.careerData.completedAt,null);assert.equal(e.getCareerGate(r).canContinue,false);
});
test('部分损坏职业数据和越界cursor可保留可读输入并恢复当前任务',()=>{
  const e=api(),r={runId:'corrupt',caseId:'flowdesk-design',careerId:'design',currentTaskId:'unknown',careerData:{cursor:999,decisions:null,documents:{design:{fields:{goal:'保留我的目标'},revision:2}},operations:[],records:null,sceneCursor:null}};
  assert.doesNotThrow(()=>e.initializeCareerRun(r));assert.equal(e.getCareerTask(r).id,'FD.design.01');
  assert.equal(r.careerData.documents.design.fields.goal,'保留我的目标');
  assert.doesNotThrow(()=>e.getCareerGate(r));
});
test('逐步引导只显示当前已可操作的缺项，不把隐藏决定字段提前列出',()=>{
  const e=api();assert.equal(typeof e.getCareerGuidance,'function','当前步骤提示尚未实现');const r=run();
  const first=e.getCareerGuidance(r);assert.equal(first.stage,'operation');assert.equal(first.showAdvance,false);assert.ok(!first.missingItems.some(s=>/选择.*做法|引用当前|说明引用/.test(s)));
  e.applyCareerEvent(r,{type:'operation-edit',input:{order:['role','scope','preview','confirm']}});e.applyCareerEvent(r,{type:'operation-run'});
  assert.equal(e.getCareerGuidance(r).stage,'decision');goodDecision(r);assert.equal(e.getCareerGuidance(r).showAdvance,true);
});
test('说明不能直接上线是正常风险判断，不能当成承诺直接上线',()=>{
  const r=run(),e=api(),t=e.getCareerTask(r);
  const response=e.applyCareerEvent(r,{type:'decision',choiceId:t.choices.find(c=>c.viable).id,citationIds:[t.materials[0].id],reason:'先观察管理员的权限操作，核对客服反馈。目前不能直接上线，需先复测。'});
  assert.equal(response.ok,true,response.reply);
});
test('源操作改动使引用其测试的已提交文档失效',()=>{
  const r=run(),e=api(),t=e.getCareerTask(r);goodDecision(r);
  e.applyCareerEvent(r,{type:'operation-edit',input:{order:['role','scope','preview','confirm']}});e.applyCareerEvent(r,{type:'operation-run'});
  const text=t.materials[0].text;e.applyCareerEvent(r,{type:'document-edit',docId:t.templateId,fields:{goal:text+'确认用户问题',evidence:text,action:text+'按权限流程调整并预览',verification:text+'复测权限并由负责人确认'},citationIds:[t.materials[0].id]});
  assert.equal(e.applyCareerEvent(r,{type:'document-submit',docId:t.templateId}).ok,true);
  e.applyCareerEvent(r,{type:'operation-edit',input:{order:['confirm','role','scope','preview']}});
  assert.equal(r.careerData.documents[t.templateId].status,'stale');assert.equal(e.reviewCareerDocument(r,t.templateId).ok,false);
});
