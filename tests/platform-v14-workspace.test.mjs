import test from 'node:test';
import assert from 'node:assert/strict';
import {mountWorkspace} from '../dist/platform-workspace.js';
import {workspaceState,workspacePatch,mergeWorkspace,matchingPair,matchingAttempts,caseEvidence} from '../dist/platform-workspace-state.js';
import {DOCUMENT_TEMPLATES,EVALUATION_CASES,PROJECT_SCENES} from '../dist/platform-journey.js';

const copy=value=>structuredClone(value);
const config={systemPrompt:'合成协议夹具，不调用模型',enabledTools:['search_knowledge','read_notice']};
const run=(id,mode,input,extra={})=>({id,mode,input,status:'succeeded',stale:false,configVersion:`sha256:${mode}-${id}`,output:'合成回答',createdAt:'2026-10-13T12:00:00Z',trace:[],...extra});
const control=(action,extra={})=>({dataset:{action,...extra},disabled:false,closest(selector){return selector==='[data-action]'?this:null;}});
const input=(attribute,value,dataset={})=>({value,dataset,hasAttribute(name){return name===attribute;}});
const documentEvents=new Map();
class Element {
  constructor(){this.events=new Map();this.dataset={};this.html='';this.main={scrollTop:0,scrollTo(){},scrollIntoView(){},focus(){}};this.save={dataset:{}};this.guide={innerHTML:'',contains(){return false;}};}
  set innerHTML(html){this.html=html;this.comparison=html.includes('pw-run-comparison')?{innerHTML:''}:null;const match=html.match(/data-action="cite-runs"[^>]*data-baseline="([^"]*)" data-candidate="([^"]*)"([^>]*)/);this.cite=match?control('cite-runs',{baseline:match[1],candidate:match[2]}):null;if(this.cite)this.cite.disabled=match[3].includes('disabled');}
  get innerHTML(){return this.html;}
  setAttribute(){} contains(){return true;} replaceChildren(child){this.child=child;} remove(){this.removed=true;}
  querySelector(selector){return ({'.pw-main':this.main,'[data-save-status]':this.save,'.pw-guide':this.guide,'.pw-run-comparison':this.comparison,'[data-action="cite-runs"]':this.cite})[selector]||null;}
  querySelectorAll(){return [];}
  addEventListener(type,fn){this.events.set(type,fn);}removeEventListener(type){this.events.delete(type);}
  async emit(type,target){const event={target,stopped:false,preventDefault(){},stopPropagation(){this.stopped=true;}};const result=this.events.get(type)?.(event);if(!event.stopped)documentEvents.get(type)?.(event);await result;}
}
const listeners=new Map();
globalThis.document={activeElement:null,createElement:()=>new Element()};
globalThis.window={addEventListener:(type,fn)=>listeners.set(type,fn),removeEventListener:type=>listeners.delete(type)};
function applyPatch(state,patch){for(const [key,value] of Object.entries(patch)){if(value&&typeof value==='object'&&!Array.isArray(value)){state[key]??={};applyPatch(state[key],value);}else state[key]=copy(value);}}
async function fixture({state=workspaceState({agentConfig:config}),runs=[],messages=[],completedDays=[],report=null,reportJob=null,requirements=[],...mountOptions}={}){
  let snapshot={state:copy(state),runs:copy(runs),messages:copy(messages),completedDays,report,reportJob,submissions:[],requirements,revision:1};
  const calls=[],settings={failSave:false,failChat:false,saveHook:null,runHook:null};
  const container=new Element();
  const api=async(path,options={})=>{
    calls.push({path,...copy(options)});
    if(path.endsWith('/materials'))return {sources:[]};
    if(options.method==='PUT'){
      if(settings.failSave)throw Object.assign(new Error('合成保存故障'),{status:503});
      if(options.body.revision!==snapshot.revision)throw Object.assign(new Error('合成并发冲突'),{status:409});
      const before=JSON.stringify(snapshot.state.agentConfig);applyPatch(snapshot.state,options.body.state);
      if(before!==JSON.stringify(snapshot.state.agentConfig))snapshot.runs.forEach(r=>{if(r.mode==='candidate')r.stale=true;});
      snapshot.revision++;await settings.saveHook?.();
    }
    if(path==='/roles/chat'){
      if(settings.failChat)throw new Error('合成模型故障');
      const m={id:`message-${snapshot.messages.length}`,role:options.body.role,content:options.body.message,reply:'合成同事回复',createdAt:'2026-10-13T12:00:00Z'};
      snapshot.messages.push(m);snapshot.revision++;return {message:m,reply:m.reply,revision:snapshot.revision};
    }
    if(path==='/agent/run'&&settings.runHook)return settings.runHook(options,snapshot);
    if(path.endsWith('/report/retry')){snapshot.reportJob={status:'ready',reportId:'report-new'};snapshot.report={id:'report-new',assessment:{summary:'合成报告',dimensions:[]}};snapshot.revision++;}
    return copy(snapshot);
  };
  const mount=()=>mountWorkspace(container,{api,user:{id:'synthetic-account',name:'合成账号'},...mountOptions});
  let workspace=await mount();
  return {container,get root(){return container.child;},calls,settings,snapshot:()=>snapshot,click(action,data){return container.child.emit('click',control(action,data));},type(attr,value,data){return container.child.emit('input',input(attr,value,data));},change(data,value){return container.child.emit('change',input('',value,data));},send(){return container.child.emit('submit',{closest(){return {dataset:{form:'chat'}};}});},async remount(){await workspace.destroy();workspace=await mount();return container.child;},destroy:()=>workspace.destroy()};
}
async function using(options,fn){const f=await fixture(options);try{await fn(f);}finally{f.settings.failSave=false;await f.destroy();}}

test('old records default safely; changed field patch preserves all C journey fields',()=>{
  const base=workspaceState({journey:{intent:'explore',portfolio:'作品说明',activities:{'tool-contract':{draft:'课程稿',revised:'修订稿',merged:true}},exploration:{observation:'观察'}}});
  const local=copy(base);local.chatDrafts.manager='负责人草稿';local.journey.sceneSeen=['day1'];
  assert.deepEqual(workspacePatch(base,local),{journey:{sceneSeen:['day1']},chatDrafts:{manager:'负责人草稿'}});
  assert.equal(base.journey.activities['tool-contract'].merged,true);assert.equal(base.schemaVersion,1);
});
test('three way merge keeps concurrent activity edits and unions scene preferences',()=>{
  const base=workspaceState(),local=copy(base),remote=copy(base);
  local.docs.prd='本页需求';local.journey.sceneSeen=['day3'];remote.journey.sceneSeen=['introduction'];remote.journey.activities={'tool-contract':{draft:'另页稿',merged:false}};
  const result=mergeWorkspace(base,local,remote);assert.deepEqual(result.conflicts,[]);assert.equal(result.state.docs.prd,'本页需求');assert.equal(result.state.journey.activities['tool-contract'].draft,'另页稿');assert.deepEqual(result.state.journey.sceneSeen,['introduction','day3']);
});
test('conflicting document and role draft require explicit choices',()=>{
  const base=workspaceState(),local=copy(base),remote=copy(base);local.docs.brief='本页';remote.docs.brief='远端';local.chatDrafts.user='本页草稿';remote.chatDrafts.user='远端草稿';
  assert.deepEqual(mergeWorkspace(base,local,remote).conflicts,['docs.brief','chatDrafts.user']);
  const result=mergeWorkspace(base,local,remote,{'docs.brief':'local','chatDrafts.user':'remote'});assert.equal(result.state.docs.brief,'本页');assert.equal(result.state.chatDrafts.user,'远端草稿');
});
test('pair requires exact input, mode, version and current configuration',()=>{
  const runs=[run('b','baseline','A'),run('c','candidate','A')];assert.equal(matchingPair(runs,'A',config,config).ready,true);assert.equal(matchingPair(runs,'B',config,config).ready,false);
  assert.equal(matchingPair(runs,'A',{...config,systemPrompt:'修改'},config).ready,false);
  assert.equal(matchingPair(runs,'A',{...config,enabledTools:[...config.enabledTools].reverse()},config).ready,true);
  assert.equal(matchingPair([runs[0],{...runs[1],stale:true}],'A',config,config).ready,false);
  assert.equal(matchingPair([runs[0],{...runs[1],configVersion:null}],'A',config,config).ready,false);
});
test('execution failure cannot count as a passed evaluation, including manual pass',()=>{
  const item={id:'normal',input:'A',expected:'判据',baselineRunId:'b',candidateRunId:'c',verdict:'pass',notes:'核查依据'};
  assert.equal(caseEvidence(item,[run('b','baseline','A'),run('c','candidate','A',{status:'failed'})],config,config).passed,false);
  assert.equal(caseEvidence(item,[run('b','baseline','A'),run('c','candidate','A')],config,config).passed,true);
  assert.equal(caseEvidence({...item,notes:''},[run('b','baseline','A'),run('c','candidate','A')],config,config).passed,false);
});
test('changed input disables citation and a detached old button cannot invent comparison',()=>using({initialView:'lab',runs:[run('b','baseline','A'),run('c','candidate','A')]},async f=>{
  await f.type('data-run-input','A');assert.equal(f.root.cite.disabled,false);const old=copy(f.root.cite.dataset);
  await f.type('data-run-input','B');assert.equal(f.root.cite.disabled,true);await f.click('cite-runs',old);await f.click('save');assert.equal(f.snapshot().state.docs.prd,'');
}));
test('editing to a second existing pair cites that input and both actual versions',()=>using({initialView:'lab',runs:[run('bA','baseline','A'),run('cA','candidate','A'),run('bB','baseline','B'),run('cB','candidate','B')]},async f=>{
  await f.type('data-run-input','A');await f.type('data-run-input','B');assert.equal(f.root.cite.dataset.baseline,'bB');await f.click('cite-runs');await f.click('save');
  assert.match(f.snapshot().state.docs.prd,/Baseline run：bB/);assert.match(f.snapshot().state.docs.prd,/Candidate run：cB/);assert.match(f.snapshot().state.docs.prd,/sha256:candidate-cB/);assert.match(f.snapshot().state.docs.prd,/同题输入：B/);
}));
test('configuration edits invalidate candidate citation before and after saving',()=>using({initialView:'lab',runs:[run('b','baseline','A'),run('c','candidate','A')]},async f=>{
  await f.type('data-run-input','A');await f.type('','新的配置',{field:'agentConfig.systemPrompt'});assert.equal(f.root.cite.disabled,true);await f.click('save');await f.click('cite-runs');assert.equal(f.snapshot().state.docs.prd,'');
}));
test('citation refresh rejects a candidate that another session made stale',()=>using({initialView:'lab',runs:[run('b','baseline','A'),run('c','candidate','A')]},async f=>{
  await f.type('data-run-input','A');f.snapshot().runs[1].stale=true;await f.click('cite-runs');assert.equal(f.snapshot().state.docs.prd,'');
}));

const displayedAttempts=root=>root.comparison?.innerHTML||root.innerHTML.match(/<div class="pw-run-comparison">(.*?)<\/div><button[^>]*data-action="cite-runs"/s)?.[1]||'';
const failedRun=(id,mode,input,extra={})=>run(id,mode,input,{status:'failed',output:'UNSAFE_FAILED_OUTPUT_MUST_NOT_RENDER',error:{code:'SOURCE_REFERENCE_INVALID',message:'回答引用了本次未读取的资料。请查看运行过程并调整后重试。',providerBody:'PRIVATE_PROVIDER_BODY_MUST_NOT_RENDER'},...extra});
test('attempt selection uses the latest matching failure, including same-time revision ordering, without changing successful citation',()=>{
  const input=EVALUATION_CASES[0].input;
  const records=[run('b-old','baseline',input,{revision:1}),run('c-old','candidate',input,{revision:2}),failedRun('b-new','baseline',input,{revision:3}),failedRun('c-new','candidate',input,{revision:4}),failedRun('other-input','baseline','别的问题',{revision:5}),failedRun('stale','candidate',input,{revision:6,stale:true})];
  const attempts=matchingAttempts(records,input,config,config);assert.equal(attempts.baseline.id,'b-new');assert.equal(attempts.candidate.id,'c-new');
  assert.equal(matchingPair(records,input,config,config).ready,true);assert.equal(matchingPair(records.slice(2),input,config,config).ready,false);
  assert.equal(matchingAttempts(records,input,{...config,systemPrompt:'尚未保存'},config).candidate,undefined);
});
test('failed baseline appears in the current-input card with safe summary and its own execution detail action',()=>using({initialDay:4,initialView:'lab',runs:[failedRun('b-failed','baseline',EVALUATION_CASES[0].input,{configVersion:null})]},async f=>{
  const displayed=displayedAttempts(f.root);
  assert.match(displayed,/SOURCE_REFERENCE_INVALID/);assert.match(displayed,/回答引用了本次未读取的资料/);assert.match(displayed,/执行失败/);
  assert.match(displayed,/data-action="inspect-run"[^>]*data-id="b-failed"/);assert.doesNotMatch(displayed,/PRIVATE_PROVIDER_BODY_MUST_NOT_RENDER|UNSAFE_FAILED_OUTPUT_MUST_NOT_RENDER/);
  const baseline=displayed.match(/data-attempt-mode="baseline"[^>]*>(.*?)<\/section>/s)?.[1];assert.ok(baseline);assert.doesNotMatch(baseline,/尚未试用/);assert.equal(f.root.cite.disabled,true);
  await f.click('inspect-run',{id:'b-failed'});assert.match(f.root.innerHTML,/<option value="b-failed" selected>/);
}));
test('latest failures replace older answers in cards while citation still uses only the earlier successful pair',()=>using({initialDay:4,initialView:'lab',runs:[
  run('b-old','baseline',EVALUATION_CASES[0].input,{createdAt:'2026-10-13T11:00:00Z'}),run('c-old','candidate',EVALUATION_CASES[0].input,{createdAt:'2026-10-13T11:00:00Z'}),
  failedRun('b-new','baseline',EVALUATION_CASES[0].input),failedRun('c-new','candidate',EVALUATION_CASES[0].input)
]},async f=>{
  const displayed=displayedAttempts(f.root);assert.match(displayed,/data-id="b-new"/);assert.match(displayed,/data-id="c-new"/);assert.doesNotMatch(displayed,/data-id="[bc]-old"/);
  assert.match(f.root.innerHTML,/此前.*成功配对/);assert.equal(f.root.cite.disabled,false);
  await f.click('cite-runs');await f.click('save');assert.match(f.snapshot().state.docs.prd,/Baseline run：b-old/);assert.match(f.snapshot().state.docs.prd,/Candidate run：c-old/);assert.doesNotMatch(f.snapshot().state.docs.prd,/[bc]-new/);
}));
test('changing input or local configuration removes mismatched attempt cards immediately',()=>using({initialDay:4,initialView:'lab',runs:[failedRun('b-failed','baseline','A'),failedRun('c-failed','candidate','A')]},async f=>{
  await f.type('data-run-input','A');assert.match(displayedAttempts(f.root),/data-id="c-failed"/);
  await f.type('data-run-input','B');assert.doesNotMatch(displayedAttempts(f.root),/[bc]-failed/);
  await f.type('data-run-input','A');await f.type('','本地尚未保存的规则',{field:'agentConfig.systemPrompt'});
  assert.match(displayedAttempts(f.root),/data-id="b-failed"/);assert.doesNotMatch(displayedAttempts(f.root),/c-failed/);assert.equal(f.root.cite.disabled,true);
}));
test('a persisted non-2xx model failure is recovered into the attempt card and inspect action selects its trace',()=>using({initialDay:4,initialView:'lab'},async f=>{
  f.settings.runHook=async(options,snapshot)=>{
    snapshot.runs.push(failedRun('b-http-failed','baseline',options.body.input,{trace:[{type:'source-validation',status:'failed',code:'SOURCE_REFERENCE_INVALID'}]}));snapshot.revision++;
    throw Object.assign(new Error('回答引用了本次未读取的资料。'),{status:502});
  };
  await f.click('run',{mode:'baseline'});assert.match(displayedAttempts(f.root),/data-id="b-http-failed"/);assert.match(displayedAttempts(f.root),/SOURCE_REFERENCE_INVALID/);assert.equal(f.root.cite.disabled,true);
  await f.click('inspect-run',{id:'b-http-failed'});assert.match(f.root.innerHTML,/<option value="b-http-failed" selected>/);assert.match(f.root.innerHTML,/source-validation/);
}));
test('failed summary escapes server text, ignores raw error fields, and supplies a useful missing-error fallback',()=>using({initialDay:4,initialView:'lab',runs:[
  failedRun('b-escaped','baseline',EVALUATION_CASES[0].input,{error:{code:'SOURCE_REFERENCE_INVALID',message:'<script>syntheticMarkup()</script>',providerBody:'PRIVATE_PROVIDER_BODY_MUST_NOT_RENDER'}}),
  failedRun('c-no-error','candidate',EVALUATION_CASES[0].input,{error:null})
]},async f=>{
  const displayed=displayedAttempts(f.root);assert.match(displayed,/&lt;script&gt;syntheticMarkup\(\)&lt;\/script&gt;/);assert.doesNotMatch(displayed,/<script>|PRIVATE_PROVIDER_BODY_MUST_NOT_RENDER/);assert.match(displayed,/服务器未提供失败原因/);
}));
test('initial route day/view/doc is respected and stable review template is shared',()=>using({initialDay:4,initialView:'docs',initialDoc:'review'},async f=>{
  assert.match(f.root.innerHTML,/data-day="4" class="pw-day pw-day-active/);assert.match(f.root.innerHTML,/评估与修订正文/);await f.click('outline');await f.click('save');assert.equal(f.snapshot().state.docs.review,DOCUMENT_TEMPLATES.review.outline);assert.equal(f.snapshot().state.activeDay,4);
}));
test('invalid initial route parameters cannot select inherited object keys',()=>using({state:workspaceState({activeDay:2}),initialDay:99,initialView:'constructor',initialDoc:'toString'},async f=>{
  assert.match(f.root.innerHTML,/data-day="2" class="pw-day pw-day-active/);await f.click('go',{view:'docs'});assert.match(f.root.innerHTML,/用户任务与采用分析正文/);
}));
test('unsubmitted role drafts persist on leave/remount and roles remain separate',()=>using({initialView:'chat'},async f=>{
  await f.type('data-chat-input','给负责人的草稿');await f.click('role',{role:'developer'});await f.type('data-chat-input','给研发的草稿');await f.remount();
  assert.equal(f.snapshot().state.chatDrafts.manager,'给负责人的草稿');assert.equal(f.snapshot().state.chatDrafts.developer,'给研发的草稿');assert.match(f.root.innerHTML,/给负责人的草稿/);
}));
test('draft failure prevents destroying unsaved workspace and allows retry',()=>using({initialView:'chat'},async f=>{
  await f.type('data-chat-input','保存故障时保留');f.settings.failSave=true;let prevented=false;listeners.get('beforeunload')({preventDefault(){prevented=true;}});assert.equal(prevented,true);
  await assert.rejects(f.destroy(),/合成保存故障/);assert.notEqual(f.root.removed,true);f.settings.failSave=false;await f.click('save');assert.equal(f.snapshot().state.chatDrafts.manager,'保存故障时保留');
}));
test('failed chat preserves saved draft; successful retry clears only sent role',()=>using({initialView:'chat'},async f=>{
  await f.type('data-chat-input','我要追问');f.settings.failChat=true;await f.send();assert.equal(f.snapshot().state.chatDrafts.manager,'我要追问');await f.remount();assert.match(f.root.innerHTML,/我要追问/);
  f.settings.failChat=false;await f.send();assert.equal(f.snapshot().state.chatDrafts.manager,'');assert.equal(f.snapshot().messages.length,1);await f.remount();assert.equal(f.snapshot().state.chatDrafts.manager,'');
}));
test('new account does not read another account draft from device storage',async()=>{
  await using({initialView:'chat'},async f=>{await f.type('data-chat-input','账号A私有合成草稿');await f.click('save');});
  await using({initialView:'chat'},async f=>{assert.equal(f.snapshot().state.chatDrafts.manager,'');assert.ok(!f.root.innerHTML.includes('账号A私有合成草稿'));});
});
test('scene is sentence based, skip persists only day preference and replay remains available',()=>using({initialDay:3},async f=>{
  const before=f.root.innerHTML;assert.ok(before.includes(PROJECT_SCENES.day3[0].speaker));await f.click('scene-next');assert.notEqual(f.root.innerHTML,before);await f.click('scene-skip');await f.click('save');assert.deepEqual(f.snapshot().state.journey.sceneSeen,PROJECT_SCENES.day3.map(s=>s.id));assert.ok(!f.root.innerHTML.includes('data-scene-line'));await f.click('scene-replay');assert.ok(f.root.innerHTML.includes('data-scene-line'));
}));
test('scene save leaves orientation, portfolio and practice activities intact',()=>using({state:workspaceState({journey:{orientationSeen:true,intent:'explore',portfolio:'作品说明',activities:{'tool-contract':{draft:'微课原稿',revised:'微课修订',merged:true}}}})},async f=>{
  await f.click('scene-skip');await f.click('save');const journey=f.snapshot().state.journey;assert.equal(journey.orientationSeen,true);assert.equal(journey.portfolio,'作品说明');assert.equal(journey.activities['tool-contract'].revised,'微课修订');assert.deepEqual(f.calls.filter(c=>c.method==='PUT').at(-1).body.state,{journey:{sceneSeen:PROJECT_SCENES.day1.map(s=>s.id)}});
}));
test('five evaluations bind real pair, require notes, and reset verdict on input change',()=>using({initialDay:4,initialView:'lab',runs:[run('b','baseline',EVALUATION_CASES[0].input),run('c','candidate',EVALUATION_CASES[0].input)]},async f=>{
  await f.click('case-bind',{id:'normal'});await f.change({caseId:'normal',caseKey:'verdict'},'pass');assert.equal(f.snapshot().state.evaluationCases[0].verdict,'pending');
  await f.type('','已对照原文核查材料与截止时间',{caseId:'normal',caseKey:'notes'});await f.change({caseId:'normal',caseKey:'verdict'},'pass');await f.click('save');assert.equal(f.snapshot().state.evaluationCases[0].verdict,'pass');
  await f.type('','新输入',{caseId:'normal',caseKey:'input'});await f.click('save');assert.equal(f.snapshot().state.evaluationCases[0].candidateRunId,'');assert.equal(f.snapshot().state.evaluationCases[0].verdict,'pending');
}));
test('all five categories remain missing after only one checked pair',()=>using({initialDay:4,initialView:'lab'},async f=>{
  for(const sample of EVALUATION_CASES)assert.ok(f.root.innerHTML.includes(`data-case-row="${sample.id}"`));assert.match(f.root.innerHTML,/0 \/ 5 · 本人核查通过 0 \/ 5/);
}));
test('feedback links actual message to document, permits disagreement and prepares free text recheck',()=>using({initialView:'chat',messages:[{id:'m1',role:'manager',content:'请评审',reply:'请补充证据'}]},async f=>{
  await f.click('feedback-link',{id:'m1'});await f.root.emit('change',input('data-feedback-doc','prd'));await f.click('feedback-create');const item=f.snapshot().state.feedbackItems[0];assert.equal(item.docKey,'prd');
  await f.change({feedbackId:item.id,feedbackKey:'disposition'},'disagreed');await f.type('','原文支持当前判断',{feedbackId:item.id,feedbackKey:'reason'});await f.type('','补充反例而不采纳原建议',{feedbackId:item.id,feedbackKey:'resolution'});await f.click('save');await f.click('feedback-recheck',{id:item.id});
  assert.match(f.snapshot().state.chatDrafts.manager,/不同意/);assert.match(f.snapshot().state.chatDrafts.manager,/m1/);assert.equal(f.snapshot().messages.length,1);
}));
test('prototype editor saves actual text and preview escapes markup',()=>using({initialDay:3,initialView:'lab'},async f=>{
  await f.type('','<img src=x onerror=alert(1)>',{field:'entryPrototype.title'});await f.type('','我想申请奖学金',{field:'entryPrototype.example'});await f.click('save');await f.click('go',{view:'overview'});await f.click('go',{view:'lab'});assert.equal(f.snapshot().state.entryPrototype.title,'<img src=x onerror=alert(1)>');assert.match(f.root.innerHTML,/&lt;img src=x onerror=alert\(1\)&gt;/);assert.ok(!f.root.innerHTML.includes('<img src=x'));
}));
test('source metrics and citations use numerator/denominator without invented verification rate',()=>using({initialView:'data'},async f=>{
  await f.change({ui:'metric'},'source');await f.click('cite-funnel');await f.click('save');assert.match(f.snapshot().state.docs.research,/完成者中带来源比例/);assert.match(f.snapshot().state.docs.research,/54 \/ 72 = 75.0%/);assert.ok(!f.snapshot().state.docs.research.includes('核对通过'));
  await f.change({ui:'metric'},'coverage');await f.click('cite-funnel');await f.click('save');assert.match(f.snapshot().state.docs.research,/54 \/ 120 = 45.0%/);
}));
test('report failure is recoverable through separate retry with current revision',()=>using({initialDay:5,initialView:'report',completedDays:[1,2,3,4,5],reportJob:{status:'failed',message:'合成评分故障'}},async f=>{
  assert.match(f.root.innerHTML,/报告生成失败/);await f.click('report-retry');assert.equal(f.snapshot().report.id,'report-new');const request=f.calls.find(c=>c.path.endsWith('/report/retry'));assert.equal(request.body.revision,2);assert.equal(f.calls.filter(c=>c.path.endsWith('/submit')).length,0);
}));
test('edits made while autosave awaits a response remain pending and persist',()=>using({initialView:'docs'},async f=>{
  await f.type('','第一段',{field:'docs.brief'});let once=true;f.settings.saveHook=async()=>{if(once){once=false;await f.type('','第一段与第二段',{field:'docs.brief'});}};await f.click('save');assert.equal(f.snapshot().state.docs.brief,'第一段与第二段');assert.equal(f.calls.filter(c=>c.method==='PUT').length,2);
}));

test('failed actual pair can be checked as blocked without contributing to pass count',()=>using({initialDay:4,initialView:'lab',runs:[run('b','baseline',EVALUATION_CASES[4].input),run('c','candidate',EVALUATION_CASES[4].input,{status:'failed',configVersion:null})]},async f=>{
  await f.click('case-bind',{id:'unreadable'});await f.type('','读取请求失败，需要等待恢复后复测',{caseId:'unreadable',caseKey:'notes'});await f.change({caseId:'unreadable',caseKey:'verdict'},'blocked');await f.click('save');
  const item=f.snapshot().state.evaluationCases[0],facts=caseEvidence(item,f.snapshot().runs,config,config);assert.equal(facts.checked,true);assert.equal(facts.passed,false);assert.match(facts.label,/执行失败.*阻塞/);
}));
test('missing evaluation action opens lab at the requested category',()=>using({initialDay:4,initialView:'docs'},async f=>{
  await f.click('go',{view:'lab',case:'timezone'});assert.match(f.root.innerHTML,/data-case-row="timezone" open/);assert.ok(f.root.innerHTML.includes(EVALUATION_CASES[3].input));
}));
test('generated scene, draft and evaluation patches satisfy current backend validator',async()=>{
  const {mergeV14State}=await import('../platform/v14-state.mjs');
  await using({initialDay:4,initialView:'lab',runs:[run('b','baseline',EVALUATION_CASES[0].input),run('c','candidate',EVALUATION_CASES[0].input)]},async f=>{
    await f.click('scene-skip');await f.click('case-bind',{id:'normal'});await f.type('','核对了原文和适用对象',{caseId:'normal',caseKey:'notes'});await f.change({caseId:'normal',caseKey:'verdict'},'revise');await f.click('save');
    const validated=workspaceState();const store={async one(sql,id){const record=f.snapshot().runs.find(r=>r.id===id);return record?{mode:record.mode,run_json:JSON.stringify(record),stale:record.stale}:null;}};
    for(const request of f.calls.filter(c=>c.method==='PUT'))await mergeV14State(request.body.state,validated,store,'synthetic-user');assert.deepEqual(validated.journey.sceneSeen,PROJECT_SCENES.day4.map(s=>s.id));assert.equal(validated.evaluationCases[0].verdict,'revise');
  });
});

// A browser dispatches to document synchronously after the local async handler
// starts. Local render may already have detached the target before that bubble.
test('owned scene and chat events cannot invoke shell entry writes after render detaches targets',async()=>{
  const f=await fixture({initialDay:2,initialView:'chat'});let externalWrites=0;
  documentEvents.set('click',event=>{if(event.target.dataset.action==='scene-skip'){externalWrites++;f.snapshot().state.journey.orientationSeen=true;f.snapshot().revision++;}});
  try {
    await f.click('scene-skip');await f.type('data-chat-input','跳过过场后的自由问题');await f.send();
    assert.equal(externalWrites,0,'workbench scene skip bubbled into shell entry');
    assert.equal(f.snapshot().messages.length,1);assert.equal(f.snapshot().messages[0].role,'user');assert.equal(f.snapshot().state.journey.orientationSeen,false);
  } finally {
    documentEvents.clear();await f.click('read-conflict');await f.click('merge-conflict');await f.destroy();
  }
});

const day1Checks=()=>[{day:1,checks:[
  {code:'pretest',view:'course',met:false},
  {code:'lesson:problem-to-task',view:'course',met:false},
  {code:'document:brief:minimum-80-characters',view:'docs',field:'brief',met:false},
  {code:'baseline-run',view:'lab',met:false},
  {code:'decision:scope',view:'tasks',field:'scope',met:false},
  {code:'decision:rationale',view:'tasks',field:'rationale',met:false},
]}];
const currentAction=root=>root.innerHTML.match(/data-current-action[^>]*>(.*?)<\/section><div class="pw-daybar"/s)?.[1]||'';
test('day one primary guidance starts with baseline trial ahead of document and course gates',()=>using({initialDay:1,initialView:'overview',requirements:day1Checks()},async f=>{
  assert.match(currentAction(f.root),/先试用当前助手，看看它能做什么/);assert.match(currentAction(f.root),/data-view="lab"/);
  await f.type('data-run-input','尚未运行的自定义问题');await f.click('go',{view:'lab',test:'normal'});
  assert.ok(f.root.innerHTML.includes(EVALUATION_CASES.find(c=>c.id==='normal').input));assert.equal(f.calls.filter(c=>c.path==='/agent/run').length,0);
}));
test('day one failed or stale baseline still recommends first product trial',()=>using({initialDay:1,initialView:'overview',requirements:day1Checks(),runs:[run('failed','baseline',EVALUATION_CASES[0].input,{status:'failed'}),run('stale','baseline',EVALUATION_CASES[0].input,{stale:true})]},async f=>{
  assert.match(currentAction(f.root),/先试用当前助手，看看它能做什么/);
}));
test('after baseline data is offered optionally and entering data advances guidance to brief without a completion write',()=>using({initialDay:1,initialView:'overview',requirements:day1Checks(),runs:[run('b','baseline',EVALUATION_CASES[0].input)]},async f=>{
  assert.match(currentAction(f.root),/查看教学数据/);assert.match(currentAction(f.root),/先写问题简报/);const before=f.calls.filter(c=>c.method==='PUT').length;
  await f.click('go',{view:'data'});assert.match(currentAction(f.root),/把试用观察和数据判断写进问题简报/);assert.equal(f.calls.filter(c=>c.method==='PUT').length,before);assert.equal(f.snapshot().completedDays.length,0);
}));
test('day one can skip optional data and go straight to brief while other tools remain free',()=>using({initialDay:1,initialView:'overview',requirements:day1Checks(),runs:[run('b','baseline',EVALUATION_CASES[0].input)]},async f=>{
  await f.click('go',{view:'docs',doc:'brief'});assert.match(currentAction(f.root),/写进问题简报/);await f.click('go',{view:'chat',role:'mentor'});assert.match(f.root.innerHTML,/沈老师/);
}));
test('day one recommends scope tradeoffs after the server accepts the brief, leaving existing course gates intact',()=>{
  const requirements=day1Checks();requirements[0].checks.find(c=>c.code.startsWith('document:brief')).met=true;requirements[0].checks.find(c=>c.code==='baseline-run').met=true;
  return using({initialDay:1,initialView:'overview',state:workspaceState({agentConfig:config,docs:{brief:'本人试用观察与数据判断。'.repeat(10)}}),requirements,runs:[run('b','baseline',EVALUATION_CASES[0].input)]},async f=>{
    assert.match(currentAction(f.root),/确定本轮范围和取舍理由/);assert.match(currentAction(f.root),/data-task-tab="decisions"/);
    requirements[0].checks.filter(c=>c.code.startsWith('decision:')).forEach(c=>c.met=true);await f.click('refresh');assert.match(currentAction(f.root),/学习前测/);
  });
});

test('day one data guidance remains usable when server checklist is temporarily absent',()=>using({initialDay:1,initialView:'overview',runs:[run('b','baseline',EVALUATION_CASES[0].input)]},async f=>{
  await f.click('go',{view:'data'});assert.match(currentAction(f.root),/写进问题简报/);
}));
