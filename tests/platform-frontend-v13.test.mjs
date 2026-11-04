import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {createAttemptController,deadlineSeconds,filterQuestions,readGuestSample,saveGuestSample,SAMPLE_KEY,mountExams} from '../dist/platform-exams.js';

const q=[{id:'q1',title:'决策',content:'分析问题',type:'single-choice',options:[{id:'A',text:'甲'},{id:'B',text:'乙'}],jobId:'ai-pm',competencyId:'reasoning',difficulty:'easy'}];
const initial=()=>({id:'attempt-1',mode:'practice',status:'in_progress',revision:0,questions:q,answers:{}});
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
class Store {values=new Map();getItem(k){return this.values.get(k)??null;}setItem(k,v){this.values.set(k,v);}removeItem(k){this.values.delete(k);}}
class Container {
 html='';events=new Map();nodes=new Map();
 set innerHTML(value){this.html=value;}get innerHTML(){return this.html;}
 addEventListener(type,fn){this.events.set(type,[...(this.events.get(type)||[]),fn]);}
 querySelector(selector){return this.nodes.get(selector)||null;}
 querySelectorAll(){return [];}
 async emit(type,target){for(const fn of this.events.get(type)||[])await fn({target,preventDefault(){}});}
}
function control(action,dataset={}) {return {disabled:false,isConnected:true,dataset:{examAction:action,...dataset},closest(selector){return selector==='[data-exam-action]'?this:null;}};}

test('autosave serializes edits during requests and submit uses latest acknowledged revision',async()=>{
 const first=deferred(),calls=[];
 const c=createAttemptController(initial(),{delay:100000,api:async(path,options)=>{
  calls.push({path,...options});
  if(path==='/exams/submit')return {attempt:{...initial(),status:'submitted',revision:3,answers:{q1:'B'}},result:{score:100,total:1,items:[]}};
  if(calls.length===1)return first.promise;
  return {attempt:{...initial(),revision:2,answers:options.body.answers}};
 }});
 c.setAnswer('q1','A');const saving=c.flush();c.setAnswer('q1','B');first.resolve({attempt:{...initial(),revision:1,answers:{q1:'A'}}});await saving;
 assert.equal(calls.length,2);assert.equal(calls[1].body.revision,1);assert.deepEqual(c.answers,{q1:'B'});assert.equal(c.dirty,false);
 await c.submit();assert.equal(calls[2].body.revision,2);assert.equal(c.attempt.result.score,100);await c.destroy();
});
test('409 preserves current answer; merge needs explicit confirmation and uses latest revision',async()=>{
 const calls=[];let fail=true;
 const c=createAttemptController(initial(),{delay:100000,api:async(path,options)=>{calls.push({path,...options});if(fail)throw Object.assign(new Error('冲突'),{status:409,code:'REVISION_CONFLICT'});return {attempt:{...initial(),revision:8,answers:options.body.answers}};}});
 c.setAnswer('q1','B');await assert.rejects(c.flush(),/冲突/);assert.deepEqual(c.answers,{q1:'B'});
 await assert.rejects(c.flush(),/冲突/);assert.equal(calls.length,1);
 fail=false;c.acceptLatest({...initial(),revision:7,answers:{q1:'A'}},true);await c.flush();assert.equal(calls[1].body.revision,7);assert.equal(calls[1].body.answers.q1,'B');await c.destroy();
});
test('failed network save retains answer for retry; expired/submitted attempts cannot be overwritten',async()=>{
 let fail=true;const c=createAttemptController(initial(),{delay:100000,api:async(_,options)=>{if(fail)throw new Error('离线');return {attempt:{...initial(),revision:1,answers:options.body.answers}};}});
 c.setAnswer('q1','A');await assert.rejects(c.flush(),/离线/);assert.equal(c.dirty,true);assert.equal(c.answers.q1,'A');fail=false;await c.flush();assert.equal(c.dirty,false);
 assert.throws(()=>c.acceptLatest({...initial(),status:'submitted'},true),/已交卷/);await c.destroy();
});
test('deadline survives refresh and job/competency/difficulty filters are conjunctive',()=>{
 assert.equal(deadlineSeconds('2026-10-11T00:01:00Z',Date.parse('2026-10-11T00:00:45Z')),15);
 assert.equal(deadlineSeconds('2026-10-11T00:01:00Z',Date.parse('2026-10-11T00:02:00Z')),0);assert.equal(deadlineSeconds(null),null);
 assert.equal(filterQuestions(q,{jobId:'ai-pm',competencyId:'reasoning',difficulty:'easy'}).length,1);assert.equal(filterQuestions(q,{jobId:'wrong'}).length,0);
});
test('guest storage contains only sample version and valid sample answers',()=>{
 const store=new Store(),sample=[{...q[0],id:'sample-funnel'}];
 saveGuestSample('v13-samples-1',{'sample-funnel':'B',password:'secret',email:'x@y.test',q1:'A'},sample,store);
 assert.deepEqual(JSON.parse(store.getItem(SAMPLE_KEY)),{sampleVersion:'v13-samples-1',answers:{'sample-funnel':'B'}});
 assert.deepEqual(readGuestSample(store),{sampleVersion:'v13-samples-1',answers:{'sample-funnel':'B'}});
 store.setItem(SAMPLE_KEY,'broken');assert.equal(readGuestSample(store),null);
});
test('samples reveal only independent feedback, allow editing, and never automatically import guest answers',async()=>{
 const savedStorage=globalThis.localStorage;globalThis.localStorage=new Store();
 const sample=[{...q[0],id:'sample-funnel',answer:'A',explanation:'这是教学解释。'}];saveGuestSample('v13-samples-1',{'sample-funnel':'A'},sample);
 const calls=[],container=new Container();
 try {
  const module=await mountExams(container,{route:'samples',user:{id:'student',name:'同学'},api:async path=>{calls.push(path);return {sampleVersion:'v13-samples-1',questions:sample};},notify(){},navigate(){}});
  assert.deepEqual(calls,['/exams/samples']);assert.match(container.html,/name="consent" type="checkbox" required/);assert.match(container.html,/主动导入游客练习记录/);
  await container.emit('click',control('sample-feedback'));assert.match(container.html,/尚未保存到账户/);assert.match(container.html,/返回修改答案/);assert.match(container.html,/重新练习/);
  await container.emit('click',control('edit-sample'));assert.match(container.html,/value="A" checked/);assert.doesNotMatch(container.html,/这是教学解释/);assert.deepEqual(calls,['/exams/samples']);await module.destroy();
 }finally{globalThis.localStorage=savedStorage;}
});
test('unreviewed bank is clearly pending, never offers formal start, still links public samples',async()=>{
 const c=new Container();const m=await mountExams(c,{api:async()=>({questions:[],papers:[],availability:{draft:24,published:0},competencies:[]}),notify(){},navigate(){}});
 assert.match(c.html,/正式题库待教研审核/);assert.match(c.html,/#\/exams\/samples/);assert.doesNotMatch(c.html,/data-exam-action="start"/);await m.destroy();
});
test('wrong-question competency labels use Chinese fallbacks while keeping server labels',async()=>{
 const c=new Container(),calls=[];
 const questions=['data-reasoning','product-reasoning','workplace-reasoning'].map((competencyId,i)=>({...q[0],id:`wrong-${i}`,competencyId}));
 questions.push({...q[0],id:'server-label',competencyId:'product-reasoning',competencyLabel:'服务端定义的知识点'});
 const m=await mountExams(c,{route:'wrong',user:{id:'s',role:'student'},api:async path=>{calls.push(path);return {questions};},notify(){},navigate(){}});
 assert.deepEqual(calls,['/exams/wrong']);
 for(const label of ['数据计算与证据判断','产品问题与需求判断','职场逻辑与协作判断','服务端定义的知识点']) assert.ok(c.html.includes(`<p>${label}</p>`));
 assert.doesNotMatch(c.html,/data-reasoning|product-reasoning|workplace-reasoning/);
 await m.destroy();
});
test('catalog competency labels stay Chinese for title metadata, label metadata, string metadata and missing metadata',async()=>{
 const ids=['data-reasoning','product-reasoning','workplace-reasoning'];
 const labels=['数据计算与证据判断','产品问题与需求判断','职场逻辑与协作判断'];
 for(const competencies of [ids.map((id,i)=>({id,title:labels[i]})),ids.map((id,i)=>({id,label:labels[i]})),ids,[],ids.map(id=>({id,label:id}))]) {
  const c=new Container(),questions=ids.map((competencyId,i)=>({...q[0],id:`formal-${i}`,competencyId}));
  questions.push({...q[0],id:'unknown',competencyId:'unlabeled-new-skill'});
  const m=await mountExams(c,{api:async()=>({questions,competencies,papers:[]}),notify(){},navigate(){}});
  const visible=c.html.replace(/<[^>]*>/g,'');
  for(const label of labels)assert.ok(visible.includes(label));
  assert.doesNotMatch(visible,/data-reasoning|product-reasoning|workplace-reasoning|unlabeled-new-skill/);
  assert.match(c.html,/value="data-reasoning"/);assert.ok(visible.includes('待标注知识点'));
  await m.destroy();
 }
});
test('catalog competency labels prefer supplied server names and keep filter IDs intact',async()=>{
 const c=new Container();
 const m=await mountExams(c,{query:new URLSearchParams({competencyId:'product-reasoning'}),api:async()=>({questions:[{...q[0],competencyId:'product-reasoning',competencyLabel:'服务端专项中文名称'}],competencies:[{id:'product-reasoning',title:'目录中文名称'}],papers:[]}),notify(){},navigate(){}});
 assert.match(c.html,/<span>服务端专项中文名称<\/span>/);assert.match(c.html,/value="product-reasoning" selected>目录中文名称<\/option>/);assert.match(c.html,/data-competency="product-reasoning"/);
 await m.destroy();
});
test('admin appeal status labels are Chinese for open and resolved records',async()=>{
 const c=new Container();
 const m=await mountExams(c,{route:'admin',user:{id:'admin',role:'admin'},api:async()=>({questions:[],appeals:[{id:'a1',questionId:'q1',reason:'请核对题干',status:'open',revision:0},{id:'a2',questionId:'q2',reason:'请核对解析',status:'resolved',revision:1,response:'已经完成教研复核'}]}),notify(){},navigate(){}});
 assert.match(c.html,/· 待处理/);assert.match(c.html,/· 已处理/);assert.doesNotMatch(c.html,/· (?:open|resolved)/);assert.match(c.html,/已经完成教研复核/);
 assert.equal((c.html.match(/data-exam-form="resolve-appeal"/g)||[]).length,1);
 await m.destroy();
});
test('student cannot load admin questions; real reviewer arrays permit admin publication only after two approvals',async()=>{
 const a=new Container(),calls=[];const student=await mountExams(a,{route:'admin',user:{id:'s',role:'student'},api:async path=>{calls.push(path);return {};},notify(){},navigate(){}});
 assert.equal(calls.length,0);assert.match(a.html,/没有题审权限/);await student.destroy();
 const admin=new Container();const question={...q[0],version:1,status:'reviewed',answer:'A',explanation:'解释',author:{userId:'author',name:'命题者'},authorIds:['author'],reviewer:[{userId:'t1',version:1,decision:'approve',notes:'独立求解核对完成'},{userId:'t2',version:1,decision:'approve',notes:'复审通过'}]};
 const m=await mountExams(admin,{route:'admin',user:{id:'admin',role:'admin'},api:async()=>({questions:[question],appeals:[{id:'appeal1',questionId:'q1',reason:'题干有歧义',status:'open',revision:0}]}),notify(){},navigate(){}});
 assert.match(admin.html,/2 次批准/);assert.doesNotMatch(admin.html,/data-exam-action="publish"[^>]*disabled/);assert.match(admin.html,/data-exam-form="resolve-appeal"[^>]*data-revision="0"/);await m.destroy();
});

async function shellContext() {
 const entry=await import('../dist/platform-entry.js'),welcome=await import('../dist/platform-welcome.js');
 const source=await readFile(new URL('../dist/platform.js',import.meta.url),'utf8');
 const elements=new Map(),events=new Map();
 const element=()=>({innerHTML:'',classList:{remove(){},toggle(){},add(){}},setAttribute(){},removeAttribute(){},addEventListener(){},focus(){}});
 const document={querySelector(sel){if(!elements.has(sel))elements.set(sel,element());return elements.get(sel);},querySelectorAll(){return [];},addEventListener(type,handler){events.set(type,handler);}};
 const context=vm.createContext({...entry,...welcome,document,location:{origin:'https://example.test',hash:'#/home',pathname:'/platform.html'},history:{replaceState(){}},window:{addEventListener(){},scrollTo(){}},URL,URLSearchParams,Map,Set,WeakSet,Promise,AbortController,setTimeout,clearTimeout,console,hasGuestSampleDraft:()=>false,guestImportNotice:()=>'',mountExams:()=>{},FormData:class {constructor(form){this.values=form.values;}get(k){return this.values[k] ?? null;}*[Symbol.iterator](){yield* Object.entries(this.values);}}});
 vm.runInContext(source.replace(/^import .*;$/gm,'').replace(/export /g,'').replace(/void start\(\)\.catch[\s\S]*$/,''),context);
 context.events=events;context.elements=elements;
 vm.runInContext("notify=()=>{}; queueRender=async()=>{}; navigate=path=>{globalThis.lastNavigation=path;};",context);
 return context;
}
test('learning recommendation and button agree: optional diagnosis, first unread lesson, first unfinished day',async()=>{
 const c=await shellContext();vm.runInContext("app.catalog.LESSONS=[{id:'one'},{id:'two'},{id:'three'},{id:'four'}];",c);
 assert.match(c.learningNextStep({state:{}}).message,/也可直接阅读微课/);
 assert.equal(c.learningNextStep({state:{diagnosticSkipped:true,lessonIds:['one']},completedDays:[1]}).path,'lesson/two');
 const step=c.learningNextStep({state:{diagnosticSkipped:true,lessonIds:['one','two','three','four'],activeDay:1},completedDays:[1,2]});assert.equal(step.path,'workspace');assert.match(step.message,/第 3 天/);assert.equal(vm.runInContext('nextProjectDay([1,3])',c),2);assert.equal(vm.runInContext('nextProjectDay([1,2,3,4,5])',c),null);
});
test('lesson deep links require authentication, both top and bottom diagnosis skip remain visible',async()=>{
 const c=await shellContext();vm.runInContext("app.catalog.LESSONS=[{id:'one',title:'公开微课',sections:[{title:'方法',body:'读取资料。'}]}];",c);
 const gate=c.entryDecision({route:'lesson/one',user:null,session:'ready'});assert.equal(gate.surface,'auth');assert.equal(new URLSearchParams(gate.route.split('?')[1]).get('next'),'lesson/one');
 vm.runInContext("app.user={id:'s',name:'同学'}; app.catalog.DIAGNOSTIC=[{id:'d',question:'如何判断',options:[{id:'A',text:'证据'}]}]; api=async()=>({state:{},completedDays:[]});",c);
 const html=await c.assessmentView('pre');assert.equal((html.match(/data-action="skip-diagnostic"/g)||[]).length,2);assert.ok(html.indexOf('assessment-optional')<html.indexOf('assessment-form'));
});
test('public enterprise research uses its provenance and never a fallback training example',async()=>{
 const c=await shellContext();vm.runInContext("app.catalog.PUBLIC_CASE_STUDIES=[{id:'new-company',title:'企业研究',description:'介绍',readingQuestion:'怎么复核？',sources:[{id:'official',title:'官方资料',url:'https://company.test/docs'}],provenance:{facts:[{claim:'公开产品事实',sourceIds:['official']}],adaptations:[{description:'教学改编'}],fiction:[{description:'假设练习'}]},introductionSections:[{label:'建设状态',text:'尚未开放实训'}]}];",c);
 const html=c.caseView('new-company');assert.match(html,/公开产品事实/);assert.match(html,/https:\/\/company.test\/docs/);assert.match(html,/假设练习/);assert.doesNotMatch(html,/发布建议|查看完整项目|course\/ai-pm/);
});
test('auth options control email default and optional ChatGPT; explicit consent exists and unsupported channels are text',async()=>{
 const c=await shellContext();vm.runInContext("app.authMode='sites'; app.authOptions={emailPassword:true,chatgpt:true,signInPath:'/signin-with-chatgpt'};",c);
 const html=c.loginView(true,new URLSearchParams());assert.match(html,/创建邮箱账户/);assert.match(html,/name="consent" required/);assert.match(html,/ChatGPT 登录（可选）/);assert.doesNotMatch(html,/data-action="(?:sms|recovery|qq|wechat)"/);
 vm.runInContext("app.authOptions={emailPassword:false,chatgpt:false};",c);assert.doesNotMatch(c.loginView(false,new URLSearchParams()),/data-form="auth"/);
});
test('personal center exposes actual bound identities and capability-gated binding without merge or recovery controls',async()=>{
 const c=await shellContext();vm.runInContext("app.user={id:'s',name:'同学',role:'student',profile:{}};app.authMethod='chatgpt';api=async()=>({identities:[{type:'chatgpt',label:'平台身份',verified:true}],capabilities:{bindEmail:true,bindChatgpt:false,accountMerge:false,emailRecovery:false}});",c);
 const html=await c.profileView();assert.match(html,/账户登录身份/);assert.match(html,/平台身份已验证/);assert.match(html,/data-form="bind-email"/);assert.doesNotMatch(html,/data-form="bind-chatgpt"|data-action="(?:merge|recovery|unbind)"/);
});
test('transfer form reads saved response and revision; optional self-check has no score',async()=>{
 const c=await shellContext();vm.runInContext("app.user={id:'s'}; api=async()=>({task:{title:'迁移任务',scenario:'独立场景',prompt:'你的判断'},submission:{response:'本人已保存判断',updatedAt:'2026-10-11T00:00:00Z',feedback:{type:'self-check',scored:false,summary:'对照观察标准',criteria:[{label:'依据',description:'检查证据'}]}},revision:7});",c);
 const html=await c.transferView();assert.match(html,/本人已保存判断/);assert.match(html,/观察标准自检/);assert.match(html,/上次保存/);assert.equal(vm.runInContext('app.transferRevision',c),7);assert.doesNotMatch(html,/能力得分|AI评分/);
});
function shellForm(kind,values) {
 const nodes=new Map();const submit={disabled:false,innerHTML:'保存',isConnected:true,setAttribute(){},removeAttribute(){}};
 return {dataset:{form:kind,mode:'register',next:'learning'},values,reset(){this.resetCalled=true;},closest(selector){return selector==='[data-form]'?this:null;},querySelector(selector){if(selector==='button[type="submit"]')return submit;if(!nodes.has(selector))nodes.set(selector,{textContent:'',hidden:true,focus(){},classList:{add(){}}});return nodes.get(selector);}};
}
test('transfer 409 retains writing, re-read requires another save and successful save updates timestamp immediately',async()=>{
 const c=await shellContext();vm.runInContext("app.user={id:'s'};app.transferRevision=1;",c);
 const requests=[],response='这是我独立写下的判断。'.repeat(10);let conflict=true;
 c.api=async(path,options)=>{requests.push({path,...options});if(options?.method==='POST' && conflict)throw Object.assign(new Error('版本冲突'),{status:409});if(options?.method==='POST')return {revision:3,submission:{updatedAt:'2026-10-11T01:02:03Z',feedback:{summary:'自检标准',criteria:[]}}};return {revision:2,submission:{response:'另一页面已保存的练习'}};};
 const form=shellForm('transfer',{response});await c.events.get('submit')({target:form,preventDefault(){}});
 assert.equal(vm.runInContext('app.transferDraft',c),response);assert.equal(vm.runInContext('app.transferConflict',c),true);assert.equal(requests[0].body.revision,1);
 const reload={dataset:{action:'reload-transfer'},disabled:false,innerHTML:'读取',isConnected:true,setAttribute(){},removeAttribute(){},closest(sel){return sel==='[data-action]'?this:null;}};
 await c.events.get('click')({target:reload,preventDefault(){}});assert.equal(requests.length,2);assert.equal(vm.runInContext('app.transferRevision',c),2);assert.equal(vm.runInContext('app.transferDraft',c),response);
 conflict=false;await c.events.get('submit')({target:form,preventDefault(){}});assert.equal(requests[2].body.revision,2);assert.match(c.elements.get('#transfer-saved-at').textContent,/上次保存/);assert.match(c.elements.get('#transfer-saved-at').textContent,/已保存到账户/);assert.equal(vm.runInContext('app.transferDraft',c),null);
});
test('registration sends real explicit consent and password only to auth API',async()=>{
 const c=await shellContext();const requests=[];c.api=async(path,options)=>{requests.push({path,...options});return {};};
 const form=shellForm('auth',{email:'student@example.test',name:'同学',password:'a real password 123'});
 await c.events.get('submit')({target:form,preventDefault(){}});assert.equal(requests.length,0);
 form.values.consent='on';await c.events.get('submit')({target:form,preventDefault(){}});assert.equal(requests[0].path,'/auth/register');assert.equal(requests[0].body.consent,true);assert.equal(requests[0].body.password,'a real password 123');assert.equal(form.resetCalled,true);
});
