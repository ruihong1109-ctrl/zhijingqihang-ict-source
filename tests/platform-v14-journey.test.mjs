import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {LESSON_DIAGNOSTIC_MAP, PROJECT_SCENES} from '../dist/platform-journey.js';
const ui = await import('../dist/platform-journey-ui.js').catch(() => ({}));
const requireFeature = name => assert.equal(typeof ui[name], 'function', `${name} 尚未实现`);
const lessons = Object.keys(LESSON_DIAGNOSTIC_MAP).map(id => ({id,title:id}));

test('diagnosis uses authoritative item results; exemption never invents reading completion', () => {
 requireFeature('diagnosticRecommendations');
 const state={lessonIds:['tool-contract'],pretest:{answers:{'pre-research':'correct'},items:[{questionId:'pre-problem',correct:true},{questionId:'pre-research',correct:false},{questionId:'pre-agent',correct:true}]}};
 const got=ui.diagnosticRecommendations(lessons,state,LESSON_DIAGNOSTIC_MAP);
 assert.deepEqual(got.map(x=>x.status),['recommended','recommended','read','unassessed']);
 assert.deepEqual(state.lessonIds,['tool-contract']);
 state.pretest.items[1].correct=true;
 assert.equal(ui.diagnosticRecommendations(lessons,state,LESSON_DIAGNOSTIC_MAP)[0].status,'mastered');
});
test('next step targets actual unfinished day and respects familiar legacy users', () => {
 requireFeature('nextLearningStep');
 assert.equal(ui.nextLearningStep({state:{activeDay:1},completedDays:[1,2]},lessons).path,'workspace?day=3&view=overview');
 assert.equal(ui.nextLearningStep({state:{docs:{brief:'旧作品'}}},lessons).path,'workspace?day=1&view=overview');
 assert.equal(ui.nextLearningStep({state:{journey:{intent:'explore',exploration:{observation:'发现入口问题'}}}},lessons).path,'explore/ai-pm');
 assert.equal(ui.nextLearningStep({state:{journey:{orientationSeen:true},posttest:{}},completedDays:[1,2,3,4,5]},lessons).path,'portfolio');
});
test('a short exploration conversation does not bypass first project orientation', () => {
 const course={state:{journey:{intent:'explore',exploration:{question:'追问'}}},messages:[{id:'short-chat',role:'user',reply:'小雨回复'}]};
 assert.equal(ui.isFamiliar(course),false);assert.equal(ui.nextLearningStep(course).path,'explore/ai-pm');
 course.state.docs={brief:'已有项目文档'};assert.equal(ui.isFamiliar(course),true);
});
test('workspace query accepts only named views/docs and a valid day', () => {
 requireFeature('workspaceTarget');
 assert.deepEqual(ui.workspaceTarget(new URLSearchParams('day=3&view=docs&doc=prd'),1),{initialDay:3,initialView:'docs',initialDoc:'prd'});
 assert.deepEqual(ui.workspaceTarget(new URLSearchParams('day=3x&view=javascript:bad&doc=secret'),2),{initialDay:2,initialView:'overview'});
 assert.deepEqual(ui.workspaceTarget(new URLSearchParams('day=1'),1),{initialDay:1,initialView:'overview'});
 assert.deepEqual(ui.workspaceTarget(new URLSearchParams('day=3&doc=prd'),1),{initialDay:3,initialView:'docs',initialDoc:'prd'});
});
test('login return rejects external or malformed routes and keeps nested work position', () => {
 requireFeature('safeNext');
 assert.equal(ui.safeNext('workspace?day=3&view=docs&doc=prd'),'workspace?day=3&view=docs&doc=prd');
 for(const bad of ['https://evil.test','//evil.test','javascript:alert(1)','workspace\n'])assert.equal(ui.safeNext(bad),'learning');
});
test('visitor import fills empty fields but refuses overwriting an existing account draft', () => {
 requireFeature('importExploration');
 const base={intent:'improve',sceneSeen:['day2-research'],activities:{one:{draft:'旧练习'}},exploration:{observation:'旧观察'}};
 assert.throws(()=>ui.importExploration(base,{observation:'新观察',question:'问题'}),/已有/);
 const next=ui.importExploration(base,{question:'具体追问'});
 assert.equal(next.exploration.observation,'旧观察');assert.equal(next.exploration.question,'具体追问');assert.deepEqual(next.sceneSeen,['day2-research']);assert.equal(next.activities.one.draft,'旧练习');
});
test('activity revision retains original and requires a fresh document preview before merging', () => {
 requireFeature('activityPatch');
 const record={state:{docs:{brief:'原文'},journey:{activities:{one:{draft:'原稿',revised:'旧修订',merged:false}},sceneSeen:['intro-product']}}};
 const patch=ui.activityPatch(record,{lessonId:'one',draft:'原稿',revised:'新修订',expectedActivity:record.state.journey.activities.one});
 assert.equal(patch.journey.activities.one.draft,'原稿');assert.equal(patch.journey.activities.one.revised,'新修订');
 const opts={lessonId:'one',draft:'原稿',revised:'新修订',expectedActivity:record.state.journey.activities.one,docKey:'brief',title:'问题练习',merge:true,expectedDocument:'原文'};
 const merged=ui.activityPatch(record,opts);assert.equal(merged.docs.brief,'原文\n\n### 微课练习：问题练习\n新修订');assert.equal(merged.journey.activities.one.merged,true);
 assert.throws(()=>ui.activityPatch({...record,state:{...record.state,docs:{brief:'另一页新稿'}}},opts),/文档.*更新/);
 assert.throws(()=>ui.activityPatch(record,{...opts,expectedActivity:{draft:'其他原稿'}}),/练习.*更新/);
});
test('journey writer sends partial state with current revision; errors keep caller draft and never auto-retry conflicts', async () => {
 requireFeature('createJourneyWriter');
 const calls=[];let conflict=false;
 const writer=ui.createJourneyWriter({api:async(path,options)=>{calls.push({path,options});if(!options)return {revision:7,state:{journey:{sceneSeen:['day3-design']},docs:{prd:'旧需求'}}};if(conflict)throw Object.assign(new Error('冲突'),{status:409});return {revision:8,state:{journey:options.body.state.journey}};}});
 await writer.write(record=>({journey:{...record.state.journey,intent:'improve'}}));
 assert.equal(calls[1].options.body.revision,7);assert.deepEqual(Object.keys(calls[1].options.body.state),['journey']);assert.deepEqual(calls[1].options.body.state.journey.sceneSeen,['day3-design']);
 conflict=true;await assert.rejects(writer.write(()=>({journey:{portfolio:'我写的草稿'}})),/冲突/);assert.equal(calls.length,4);
});
test('scene cursor reveals one sentence at a time with previous, skip and replay controls', () => {
 requireFeature('sceneFrames');requireFeature('sceneMarkup');
 const frames=ui.sceneFrames(PROJECT_SCENES.introduction);
 assert.ok(frames.length>=3);
 const first=ui.sceneMarkup(frames,0);assert.ok(first.includes(frames[0].line));assert.ok(!first.includes(frames[1].line));assert.match(first,/data-action="scene-next"/);assert.match(first,/data-action="scene-skip"/);assert.match(first,/data-action="scene-replay"/);assert.match(first,/scene-portrait/);assert.match(first,/scene-background/);
 const second=ui.sceneMarkup(frames,1);assert.match(second,/data-action="scene-prev"/);assert.ok(second.includes(frames[1].line));
});
test('scene frames keep authored short paragraphs together so a greeting does not consume a click', () => {
 const frames=ui.sceneFrames([{id:'intro',speaker:'林澜',role:'负责人',lines:['欢迎加入。你接手的是已有产品的一轮优化。','先看学生怎么开始，再决定改什么。']}]);
 assert.equal(frames.length,2);assert.match(ui.sceneMarkup(frames,0),/你接手的是已有产品的一轮优化/);
});
test('report failure exposes retry; running preserves saved-work message and disables retry', () => {
 requireFeature('reportJobMarkup');
 assert.match(ui.reportJobMarkup({status:'failed',message:'评价服务暂不可用'}),/data-action="retry-report"/);
 assert.match(ui.reportJobMarkup({status:'running'}),/disabled/);assert.match(ui.reportJobMarkup({status:'pending'}),/已保存/);
 assert.equal(ui.reportJobMarkup(null),'');
});
test('evidence routes find documents, actual messages and runs; missing evidence has no invented target', () => {
 requireFeature('evidenceTarget');
 const course={runs:[{id:'r1'}],messages:[{id:'m1',role:'user'}]};
 assert.equal(ui.evidenceTarget({id:'doc:prd',docKey:'prd'},course),'workspace?day=3&view=docs&doc=prd');
 assert.equal(ui.evidenceTarget({id:'r1'},course),'workspace?day=4&view=lab');
 assert.equal(ui.evidenceTarget({id:'m1'},course),'workspace?day=2&view=chat');
 assert.equal(ui.evidenceTarget({id:'unknown'},course),null);
});
test('guest session storage whitelists fields and survives corrupt or blocked storage', () => {
 requireFeature('saveGuestExploration');requireFeature('readGuestExploration');
 const store={value:null,getItem(){return this.value;},setItem(_,v){this.value=v;},removeItem(){this.value=null;}};
 ui.saveGuestExploration({observation:'观察',password:'secret'},store);assert.equal(store.value.includes('secret'),false);assert.equal(ui.readGuestExploration(store).observation,'观察');
 store.value='broken';assert.equal(ui.readGuestExploration(store),null);
 assert.equal(ui.readGuestExploration({getItem(){throw new Error('blocked');}}),null);
 assert.throws(()=>ui.saveGuestExploration({question:'问题'},{setItem(){throw new Error('blocked');}}),/暂存/);
});
test('course completion accepts authoritative exemptions with no invented lessonIds', () => {
 requireFeature('courseComplete');
 const course={state:{lessonIds:[],posttest:{},pretest:{items:['pre-problem','pre-research','pre-agent','pre-evaluation','pre-delivery'].map(questionId=>({questionId,correct:true}))}},completedDays:[1,2,3,4,5]};
 assert.equal(ui.courseComplete(course,lessons,LESSON_DIAGNOSTIC_MAP),true);assert.deepEqual(course.state.lessonIds,[]);
 course.state.pretest.items[0].correct=false;assert.equal(ui.courseComplete(course,lessons,LESSON_DIAGNOSTIC_MAP),false);
});
test('learning center distinguishes actual reading from all four diagnosis waivers without mutating lessonIds', async () => {
 const c=await shellContext(),record={state:{lessonIds:[],posttest:{},pretest:{items:[...new Set(Object.values(LESSON_DIAGNOSTIC_MAP).flat())].map(questionId=>({questionId,correct:true}))}},completedDays:[1,2,3,4,5]};
 c.record=record;c.lessonList=lessons;c.lessonMap=LESSON_DIAGNOSTIC_MAP;c.call=async path=>path==='/learning'?{enrollments:[{courseId:'ai-pm'}]}:record;
 vm.runInContext("api=call;app.user={id:'synthetic'};app.catalog.LESSONS=lessonList;app.journeyData={LESSON_DIAGNOSTIC_MAP:lessonMap};",c);
 const html=await c.learningView();assert.match(html,/课程已完成/);assert.match(html,/真实阅读 0 \/ 4/);assert.match(html,/诊断已掌握 4 项免读/);assert.match(html,/按需回看微课/);assert.doesNotMatch(html,/>学习微课</);assert.deepEqual(record.state.lessonIds,[]);
 record.state.lessonIds=[lessons[0].id];const mixed=await c.learningView();assert.match(mixed,/真实阅读 1 \/ 4/);assert.match(mixed,/诊断已掌握 3 项免读/);assert.deepEqual(record.state.lessonIds,[lessons[0].id]);
});
test('learning center never invents diagnosis waivers when there is no authoritative result', async () => {
 const c=await shellContext(),record={state:{lessonIds:[]},completedDays:[]};
 c.lessonList=lessons;c.lessonMap=LESSON_DIAGNOSTIC_MAP;c.call=async path=>path==='/learning'?{enrollments:[{courseId:'ai-pm'}]}:record;
 vm.runInContext("api=call;app.user={id:'synthetic'};app.catalog.LESSONS=lessonList;app.journeyData={LESSON_DIAGNOSTIC_MAP:lessonMap};",c);
 const html=await c.learningView();assert.match(html,/真实阅读 0 \/ 4/);assert.doesNotMatch(html,/诊断已掌握.*项免读/);assert.match(html,/>学习微课</);
});
test('exploration shows one work action per step without discarding other drafts or adding a quiz gate', () => {
 requireFeature('explorationMarkup');
 const task={exampleTrace:['预先编写的回放'],observationPrompt:'观察',questionPrompt:'提问',proposalPrompt:'提案',reflectionPrompt:'反思'};
 const draft={observation:'原观察',question:'原问题',proposal:'原提案',reflection:'原反思'};
 for(const [step,key] of ['observation','question','proposal','reflection'].entries()) {
  const html=ui.explorationMarkup(task,draft,{step,user:{id:'synthetic'}});
  assert.equal((html.match(/<textarea /g)||[]).length,1);assert.ok(html.includes(`name="${key}"`));assert.ok(html.includes(draft[key]));assert.match(html,/data-action="exploration-step"/);assert.doesNotMatch(html,/type="radio"|minlength=/);
 }
 assert.equal(draft.question,'原问题');
});
test('short exploration offers inline role chat and keeps full project out of the questioning step', () => {
 requireFeature('workspaceTarget');requireFeature('explorationMarkup');
 const html=ui.explorationMarkup({exampleTrace:[]},{question:'具体追问'},{user:{id:'s'},step:1,messages:[{id:'my-chat',role:'user',content:'我的问题',reply:'小雨的真实回复'},{id:'other-role',role:'mentor',content:'导师问题',reply:'导师回答'}]});
 assert.match(html,/data-form="exploration-chat"/);assert.match(html,/我的问题/);assert.match(html,/小雨的真实回复/);assert.doesNotMatch(html,/workspace\?|导师回答/);
 assert.equal(ui.workspaceTarget(new URLSearchParams('view=chat&role=user'),2).initialRole,'user');
 assert.equal(ui.workspaceTarget(new URLSearchParams('role=other-user'),2).initialRole,undefined);
});
test('real short chat saves own draft before roles/chat, retains prior steps and exposes upstream failure', async () => {
 const c=await shellContext(),calls=[];let fail=false;
 c.call=async(path,options)=>{calls.push({path,options});if(path==='/courses/ai-pm/state'&&!options)return {revision:3,state:{journey:{exploration:{observation:'原观察'}}},messages:[]};if(path==='/courses/ai-pm/state')return {revision:4,state:{journey:{exploration:options.body.state.journey.exploration}},messages:[]};if(path==='/roles/chat'){if(fail)throw new Error('模型暂不可用');return {revision:5,message:{id:'real-synthetic-message',role:'user',content:options.body.message,reply:'教学用户回答'}};}throw new Error('unexpected path');};
 vm.runInContext("api=call;app.user={id:'synthetic'};app.explorationDraft={observation:'原观察'};app.explorationSnapshot={observation:'原观察'};",c);
 assert.equal(typeof c.sendExplorationQuestion,'function','页内真实追问尚未实现');
 await c.sendExplorationQuestion('具体问题');
 assert.deepEqual(calls.map(x=>x.path),['/courses/ai-pm/state','/courses/ai-pm/state','/roles/chat']);assert.equal(calls[1].options.body.state.journey.exploration.observation,'原观察');assert.equal(calls[2].options.body.role,'user');assert.equal(calls[2].options.body.message,'具体问题');assert.equal(vm.runInContext('app.course.messages[0].reply',c),'教学用户回答');
 fail=true;vm.runInContext("app.explorationSnapshot={observation:'原观察'};",c);await assert.rejects(c.sendExplorationQuestion('下一次追问'),/模型暂不可用/);assert.equal(vm.runInContext('app.explorationDraft.question',c),'下一次追问');assert.equal(vm.runInContext('app.explorationChatBusy',c),false);assert.match(vm.runInContext('app.explorationChatError',c),/模型暂不可用/);
});
test('short-chat storage failure never calls the model or claims the draft was saved', async () => {
 const c=await shellContext(),calls=[];c.call=async(path,options)=>{calls.push(path);if(!options)return {revision:1,state:{journey:{exploration:{}}}};throw new Error('保存不可用');};
 vm.runInContext("api=call;app.user={id:'s'};app.explorationDraft={};app.explorationSnapshot={};",c);
 await assert.rejects(c.sendExplorationQuestion('自己的追问'),/保存不可用/);assert.deepEqual(calls,['/courses/ai-pm/state','/courses/ai-pm/state']);assert.equal(vm.runInContext('app.explorationChatSaved',c),false);assert.equal(vm.runInContext('app.explorationDraft.question',c),'自己的追问');
});
async function slowImportContext() {
 const c=await shellContext(),puts=[],calls=[],notices=[];let guest={observation:'访客观察'},record={revision:1,state:{journey:{exploration:{}}},messages:[]},rendered='';
 const clone=value=>JSON.parse(JSON.stringify(value));
 c.importUi={...ui,readGuestExploration:()=>guest,clearGuestExploration:()=>{guest=null;}};
 c.call=async(path,options)=>{calls.push({path,options});if(path==='/courses/ai-pm/state'&&!options)return clone(record);if(path==='/courses/ai-pm/state')return new Promise((resolve,reject)=>puts.push({options,resolve,reject}));if(path==='/roles/chat'){const message={id:'synthetic-reply',role:'user',content:options.body.message,reply:'合成回复'};record.messages.push(message);return {revision:++record.revision,message};}return {};};
 c.notice=(message,type)=>notices.push({message:typeof message==='string'?message:message.message,type});
 c.redraw=async()=>{rendered=await c.explorationView(new URLSearchParams('step=1'));};
 vm.runInContext("api=call;notify=notice;queueRender=redraw;app.ui=importUi;app.user={id:'synthetic'};app.route='explore/ai-pm?step=1';app.journeyData={EXPLORATION_TASK:{title:'合成探索',exampleTrace:[]}};app.explorationDraft={};app.explorationSnapshot={};",c);
 const button={innerHTML:'导入',isConnected:true,disabled:false,setAttribute(){},removeAttribute(){}},node={focus(){}},form={dataset:{form:'import-exploration'},values:{confirm:'on'},closest(){return null;},querySelector(selector){return selector==='button[type="submit"]'?button:node;}};
 const submit=()=>c.events.get('submit')({target:{closest(){return form;}},preventDefault(){}});
 const untilPut=async count=>{for(let i=0;i<10&&puts.length<count;i++)await new Promise(resolve=>setImmediate(resolve));assert.equal(puts.length,count);};
 const release=index=>{const p=puts[index];if(p.options.body.revision!==record.revision)return p.reject(Object.assign(new Error('内容已更新，请刷新后合并未保存文字。'),{status:409}));record={...record,revision:record.revision+1,state:{...record.state,...clone(p.options.body.state)}};p.resolve(clone(record));};
 return {c,puts,calls,notices,submit,untilPut,release,get guest(){return guest;},get record(){return record;},get rendered(){return rendered;}};
}
test('slow visitor import disables only the exploration region and blocks overlapping send/save', async () => {
 const h=await slowImportContext(),pending=h.submit();await h.untilPut(1);
 assert.equal(h.c.document.querySelector('[data-exploration-import-controls]').disabled,true);
 assert.equal(h.c.document.querySelector('[data-exploration-import-progress]').hidden,false);
 assert.match(h.c.document.querySelector('[data-exploration-import-progress]').textContent,/正在导入/);
 await assert.rejects(h.c.sendExplorationQuestion('快速追问'),/导入/);
 await assert.rejects(h.c.persistExploration({question:'快速保存'}),/导入/);
 assert.equal(h.puts.length,1);assert.equal(h.calls.some(call=>call.path==='/roles/chat'),false);
 await h.c.api('/profile');assert.equal(h.calls.at(-1).path,'/profile');
 h.release(0);await pending;assert.equal(h.c.document.querySelector('[data-exploration-import-controls]').disabled,false);
});
test('visitor import preserves local drafts, updates the base before redraw and permits immediate sending without refresh', async () => {
 const h=await slowImportContext();vm.runInContext("app.explorationDraft={question:'已有未保存问题',proposal:'未保存提案'};app.explorationDirty=true;",h.c);
 let finishRender;h.c.redraw=()=>new Promise(resolve=>{finishRender=resolve;});vm.runInContext('queueRender=redraw;',h.c);
 const pending=h.submit();await h.untilPut(1);
 vm.runInContext("app.explorationDraft.question='最后排入事件的新问题';",h.c);
 h.release(0);for(let i=0;i<10&&!finishRender;i++)await new Promise(resolve=>setImmediate(resolve));
 assert.equal(vm.runInContext('app.explorationSnapshot.observation',h.c),'访客观察');
 assert.equal(vm.runInContext('app.explorationDraft.question',h.c),'最后排入事件的新问题');assert.equal(vm.runInContext('app.explorationDraft.proposal',h.c),'未保存提案');
 assert.equal(h.notices.some(item=>/访客探索已导入/.test(item.message)),false);assert.equal(vm.runInContext('app.explorationImportBusy',h.c),true);
 finishRender();await pending;assert.equal(h.guest,null);assert.equal(h.notices.some(item=>/访客探索已导入/.test(item.message)),true);
 const sending=h.c.sendExplorationQuestion('最后排入事件的新问题');await h.untilPut(2);assert.equal(h.puts[1].options.body.revision,2);h.release(1);await sending;
 assert.equal(h.record.state.journey.exploration.observation,'访客观察');assert.equal(h.record.state.journey.exploration.question,'最后排入事件的新问题');assert.equal(h.record.state.journey.exploration.proposal,'未保存提案');assert.equal(h.record.messages.length,1);
});
test('failed visitor import preserves guest and local drafts, restores controls and allows retry', async () => {
 const h=await slowImportContext();vm.runInContext("app.explorationDraft={question:'保留我的问题'};app.explorationDirty=true;",h.c);
 const pending=h.submit();await h.untilPut(1);h.puts[0].reject(Object.assign(new Error('保存冲突'),{status:409}));await pending;
 assert.equal(h.guest.observation,'访客观察');assert.equal(vm.runInContext('app.explorationDraft.question',h.c),'保留我的问题');assert.equal(vm.runInContext('app.explorationDirty',h.c),true);
 assert.equal(h.c.document.querySelector('[data-exploration-import-controls]').disabled,false);assert.equal(h.notices.some(item=>/访客探索已导入/.test(item.message)),false);
 const retry=h.submit();await h.untilPut(2);h.release(1);await retry;assert.equal(h.guest,null);assert.match(h.rendered,/保留我的问题/);
});
test('visitor import refuses to overlap an already running exploration save', async () => {
 const h=await slowImportContext();vm.runInContext("app.explorationDraft={question:'先保存的问题'};",h.c);
 const saving=h.c.persistExploration({question:'先保存的问题'});await h.untilPut(1);const importing=h.submit();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(h.puts.length,1);assert.ok(h.guest);assert.equal(h.notices.some(item=>/保存|回复/.test(item.message)&&item.type==='error'),true);
 h.release(0);await saving;await importing;
});
test('exploration login keeps the current step in its return route', () => {
 const html=ui.explorationMarkup({exampleTrace:[]},{question:'已有问题'},{step:1});
 assert.match(html,/next=explore%2Fai-pm%3Fstep%3D1/);
});
test('completed diagnosis labels the existing-record action instead of offering another test', () => {
 const html=ui.improvementMarkup([],{diagnosed:true});assert.match(html,/查看诊断记录/);assert.doesNotMatch(html,/做可选基础诊断/);
 assert.match(ui.improvementMarkup([]),/做可选基础诊断/);
});
async function shellContext() {
 const entry=await import('../dist/platform-entry.js'),welcome=await import('../dist/platform-welcome.js');
 const elements=new Map(),events=new Map(),el=()=>({innerHTML:'',classList:{remove(){},toggle(){},add(){}},setAttribute(){},removeAttribute(){},addEventListener(){},focus(){}});
 const document={querySelector(s){if(!elements.has(s))elements.set(s,el());return elements.get(s);},querySelectorAll(){return [];},addEventListener(k,v){events.set(k,v);}};
 const context=vm.createContext({...entry,...welcome,document,location:{origin:'https://example.test',hash:'#/home',pathname:'/platform.html'},history:{replaceState(){}},window:{addEventListener(){},scrollTo(){}},URL,URLSearchParams,Map,Set,WeakSet,Promise,AbortController,setTimeout,clearTimeout,console,hasGuestSampleDraft:()=>false,guestImportNotice:()=>'',FormData:class {constructor(form){this.values=form.values;}get(k){return this.values[k] ?? null;}*[Symbol.iterator](){yield* Object.entries(this.values);}}});
 const source=await readFile(new URL('../dist/platform.js',import.meta.url),'utf8');vm.runInContext(source.replace(/^import .*;$/mg,'').replace(/export /g,'').replace(/void start\(\)\.catch[\s\S]*$/,''),context);
 context.ui=ui;context.events=events;context.realNotify=context.notify;vm.runInContext('app.ui=ui;notify=()=>{};',context);return context;
}
async function notificationContext() {
 const c=await shellContext(),root={children:[],append(item){this.children.push(item);item.parent=this;}};
 const query=c.document.querySelector;
 c.document.querySelector=selector=>selector==='#notifications'?root:query(selector);
 c.document.createElement=()=>({className:'',html:'',parent:null,setAttribute(){},set innerHTML(value){this.html=value;this.button={addEventListener:(type,fn)=>{this.close=fn;}};},get innerHTML(){return this.html;},querySelector(){return this.button;},remove(){if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null;}});
 c.root=root;c.errors=()=>root.children.filter(node=>node.className.includes('error'));
 vm.runInContext('notify=realNotify;',c);
 return c;
}
test('notifications merge repeated failures into one persistent group and allow closing all unresolved errors', async () => {
 const c=await notificationContext();
 for(let i=0;i<3;i++)c.notify('模型暂不可用','error');
 assert.equal(c.errors().length,1);assert.equal((c.errors()[0].innerHTML.match(/模型暂不可用/g)||[]).length,1);
 c.notify('文档尚未保存','error');assert.equal(c.errors().length,1);
 assert.match(c.errors()[0].innerHTML,/文档尚未保存/);assert.match(c.errors()[0].innerHTML,/模型暂不可用/);assert.match(c.errors()[0].innerHTML,/<details/);
 c.errors()[0].close();assert.equal(c.errors().length,0);
});
test('only a successful retry of the same role operation clears its stale model notification', async () => {
 const c=await notificationContext();let message='小雨回复失败';
 c.fetch=async()=>({ok:false,status:503,json:async()=>({error:{code:'MODEL_UNAVAILABLE',message}})});
 for(let i=0;i<3;i++)await c.api('/roles/chat',{method:'POST',body:{role:'user'}}).catch(e=>c.notify(e.message,'error'));
 message='导师回复失败';await c.api('/roles/chat',{method:'POST',body:{role:'mentor'}}).catch(e=>c.notify(e.message,'error'));
 c.fetch=async()=>({ok:true,status:200,json:async()=>({message:{reply:'回复成功'}})});
 await c.api('/courses/ai-pm/state');assert.match(c.errors()[0].innerHTML,/小雨回复失败/);
 await c.api('/roles/chat',{method:'POST',body:{role:'user'}});
 assert.equal(c.errors().length,1);assert.doesNotMatch(c.errors()[0].innerHTML,/小雨回复失败/);assert.match(c.errors()[0].innerHTML,/导师回复失败/);
 await c.api('/roles/chat',{method:'POST',body:{role:'mentor'}});assert.equal(c.errors().length,0);
});
test('a newer failure replaces an older failure of the same operation and a failed outcome remains actionable', async () => {
 const c=await notificationContext();let message='模型请求超时';
 c.fetch=async()=>({ok:false,status:503,json:async()=>({error:{code:'MODEL_UNAVAILABLE',message}})});
 await c.api('/agent/run',{method:'POST',body:{mode:'baseline'}}).catch(e=>c.notify(e.message,'error'));
 message='模型返回内容无法读取';await c.api('/agent/run',{method:'POST',body:{mode:'baseline'}}).catch(e=>c.notify(e.message,'error'));
 assert.equal(c.errors().length,1);assert.doesNotMatch(c.errors()[0].innerHTML,/模型请求超时/);
 c.fetch=async()=>({ok:true,status:200,json:async()=>({run:{status:'failed'}})});
 await c.api('/agent/run',{method:'POST',body:{mode:'baseline'}});assert.equal(c.errors().length,1);
 c.fetch=async()=>({ok:true,status:200,json:async()=>({run:{status:'succeeded'}})});
 await c.api('/agent/run',{method:'POST',body:{mode:'baseline'}});assert.equal(c.errors().length,0);
});
test('notification dismissal and account changes discard stale ownership while transient notices do not pile up', async () => {
 const c=await notificationContext(),timers=[];
 c.setTimeout=fn=>{timers.push(fn);return timers.length;};c.clearTimeout=()=>{};
 c.notify('保存冲突','error');c.notify('已读取资料');c.notify('已保存草稿');
 assert.equal(c.root.children.length,2);assert.equal(c.errors().length,1);
 timers[0]();assert.equal(c.root.children.length,2);
 timers[1]();assert.equal(c.root.children.length,1);
 vm.runInContext("app.user={id:'A'};setSession({user:{id:'B'}});",c);assert.equal(c.root.children.length,0);
});
test('successful resubmission clears the same form validation notice without clearing another pending error', async () => {
 const c=await notificationContext(),button={innerHTML:'提交',isConnected:true,setAttribute(){},removeAttribute(){}},node={focus(){}},form={dataset:{form:'feedback'},values:{issue:''},closest(){return null;},querySelector(selector){return selector==='button[type="submit"]'?button:node;}};
 const event={target:{closest(){return form;}},preventDefault(){}};
 await c.events.get('submit')(event);assert.match(c.errors()[0].innerHTML,/请先说明遇到的问题/);
 c.notify('另一个文档尚未保存','error');form.values.issue='记录遇到的问题';await c.events.get('submit')(event);
 assert.equal(c.errors().length,1);assert.doesNotMatch(c.errors()[0].innerHTML,/请先说明遇到的问题/);assert.match(c.errors()[0].innerHTML,/另一个文档尚未保存/);
});
test('API recovery also clears a failure first reported by a form after navigating elsewhere', async () => {
 const c=await notificationContext(),form={dataset:{form:'exploration-chat'},querySelector(){return {focus(){}};}};
 c.fetch=async()=>({ok:false,status:503,json:async()=>({error:{code:'MODEL_UNAVAILABLE',message:'追问暂未回复'}})});
 await c.api('/roles/chat',{method:'POST',body:{role:'user'}}).catch(error=>c.formError(form,error));
 assert.equal(c.errors().length,1);
 c.fetch=async()=>({ok:true,status:200,json:async()=>({message:{reply:'已恢复'}})});
 vm.runInContext("app.route='workspace?view=chat';",c);
 await c.api('/roles/chat',{method:'POST',body:{role:'user'}});assert.equal(c.errors().length,0);
});
test('replaying orientation returns to the next actual day instead of restarting day one', async () => {
 const c=await shellContext();c.call=async()=>({revision:2,state:{docs:{brief:'旧简报'}},completedDays:[1,2]});
 vm.runInContext("api=call;app.user={id:'s'};app.journeyData={PROJECT_SCENES:{introduction:[{id:'intro',title:'介绍',lines:['接手已有项目。']}]}};",c);
 await c.projectView(new URLSearchParams('replay=1'));assert.equal(vm.runInContext('app.sceneTarget',c),'workspace?day=3&view=overview');
 await c.projectView(new URLSearchParams('replay=1&day=4&view=docs&doc=review'));assert.equal(vm.runInContext('app.sceneTarget',c),'workspace?day=4&view=docs&doc=review');
});
test('checking merge consent keeps the preview; editing the draft invalidates it', async () => {
 const c=await shellContext(),button={disabled:true},form={dataset:{form:'lesson-activity',lesson:'one'},values:{draft:'原稿',revised:'修订'},closest(){return null;},querySelector(){return button;}};
 vm.runInContext("app.activityPreviews.set('one',{options:{draft:'原稿'}});",c);
 await c.events.get('input')({target:{type:'checkbox',name:'',closest(){return form;}}});
 assert.equal(vm.runInContext("app.activityPreviews.has('one')",c),true);
 await c.events.get('change')({target:{checked:true,matches(s){return s==='[data-merge-consent]';},closest(s){return s==='form'?form:null;}}});assert.equal(button.disabled,false);
 await c.events.get('input')({target:{type:'textarea',name:'revised',closest(){return form;}}});assert.equal(vm.runInContext("app.activityPreviews.has('one')",c),false);assert.equal(button.disabled,true);
});
test('platform event handlers leave workspace and exam controls to their own modules', async () => {
 const c=await shellContext();let calls=0;c.call=async()=>{calls++;throw new Error('平台不应调用');};vm.runInContext('api=call;',c);
 for(const scope of ['#workspace-container','#exams-container']) {
  const form={dataset:{form:'exploration-chat'},closest(selector){return selector===scope?{}:null;}};
  const button={disabled:false,dataset:{action:'scene-skip'},closest(selector){return selector===scope?{}:null;}};
  const target={closest(selector){if(selector===scope)return {};if(selector==='[data-action]')return button;if(selector==='[data-form]')return form;return null;}};
  let prevented=false;for(const event of ['click','submit','input','change'])await c.events.get(event)({target,preventDefault(){prevented=true;}});
  assert.equal(prevented,false);
 }assert.equal(calls,0);
});
test('account change and session expiry clear all account-related journey drafts', async () => {
 const c=await shellContext();
 const seed="app.user={id:'A'};app.explorationDraft={observation:'A秘密'};app.explorationSnapshot={observation:'A旧稿'};app.explorationDirty=true;app.activityDrafts.set('one',{draft:'A活动'});app.activitySnapshots.set('one',{draft:'A原稿'});app.activityPreviews.set('one',{});app.portfolioDraft='A作品';app.portfolioSnapshot='A原文';app.portfolioDirty=true;";
 vm.runInContext(seed+'setSession({user:{id:\'B\'},authMode:\'local\'});',c);
 assert.equal(vm.runInContext('app.explorationDraft',c),null);assert.equal(vm.runInContext('app.activityDrafts.size+app.activitySnapshots.size+app.activityPreviews.size',c),0);assert.equal(vm.runInContext('app.portfolioDraft',c),null);
 vm.runInContext(seed+"fetch=async()=>({ok:false,status:401,json:async()=>({error:{code:'AUTH_REQUIRED',message:'需要登录'}})});",c);
 await assert.rejects(c.api('/courses/ai-pm/state'),/需要登录/);
 assert.equal(vm.runInContext('app.explorationDraft',c),null);assert.equal(vm.runInContext('app.activityDrafts.size',c),0);assert.equal(vm.runInContext('app.portfolioDraft',c),null);
});
