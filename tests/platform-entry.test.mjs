import test from 'node:test';
import assert from 'node:assert/strict';
import {safeNext, entryDecision, finishDestination, headerModule} from '../dist/platform-entry.js';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('safe next preserves application deep links and Sites learn aliases', () => {
 for (const route of ['home','careers?category=产品与设计','course/ai-pm','lesson/problem-to-task','workspace?day=3&view=docs&doc=prd','project/ai-pm?day=2&view=lab','learning/reports','exams/history','profile']) assert.equal(safeNext(route),route);
 assert.equal(safeNext('#/workspace?day=4&view=docs'),'workspace?day=4&view=docs');
 assert.equal(safeNext('learn'),'learning');
 assert.equal(safeNext('learn/reports'),'learning/reports');
 for(const route of ['exams/papers','exams/appeals','exams/attempt?id=attempt-1','exams/result?id=attempt-1','exams/admin?tab=questions'])assert.equal(safeNext(route),route);
});
test('safe next rejects external URLs, encoded traversal, auth loops and unknown routes', () => {
 for (const value of ['https://evil.test','//evil.test','/\\evil.test','javascript:alert(1)','workspace\n','workspace%0a','workspace/%2e%2e','workspace/%252e%252e','%2f%2fevil.test','login?next=home','register','onboarding?next=home','welcome','not-a-route','workspace#//evil.test','workspace/%ZZ']) assert.equal(safeNext(value),'home',value);
 assert.equal(safeNext(null),'home');
});
test('session pending and session failure hold the requested target without an auth redirect', () => {
 for (const session of ['pending','error']) {
  const result=entryDecision({route:'workspace?day=3&view=docs',session,user:null});
  assert.equal(result.hold,true);assert.equal(result.route,'workspace?day=3&view=docs');
 }
});
test('anonymous root and legacy home enter welcome; every application deep link enters login', () => {
 for (const route of ['','home','welcome']) assert.equal(entryDecision({route,user:null,session:'ready'}).route,'welcome');
 for (const route of ['careers','course/ai-pm','lesson/problem-to-task','explore/ai-pm?step=2','improve/ai-pm','workspace?day=4&view=docs&doc=review','exams/samples','profile']) {
  const result=entryDecision({route,user:null,session:'ready'});
  assert.equal(result.surface,'auth');assert.equal(new URLSearchParams(result.route.split('?')[1]).get('next'),route);
 }
 for(const route of ['about','help','privacy','contact'])assert.equal(entryDecision({route,user:null,session:'ready'}).route,route);
});
test('first guide uses user.profile even for returning users with existing work', () => {
 const result=entryDecision({route:'workspace?day=4&view=docs',session:'ready',user:{id:'old',profile:{},completedDays:[1,2,3]}});
 assert.equal(result.surface,'onboarding');assert.equal(new URLSearchParams(result.route.split('?')[1]).get('next'),'workspace?day=4&view=docs');
 assert.equal(entryDecision({route:'home',session:'ready',user:{id:'done',profile:{onboardingVersion:1}}}).route,'home');
 assert.equal(entryDecision({route:'home',session:'ready',user:{id:'future',profile:{onboardingVersion:2}}}).route,'home');
});
test('authenticated login restores its safe target through guide and replay remains available', () => {
 const first={id:'first',profile:{}},seen={id:'seen',profile:{onboardingVersion:1}};
 const route='login?next=workspace%3Fday%3D3%26view%3Ddocs';
 assert.equal(new URLSearchParams(entryDecision({route,user:first,session:'ready'}).route.split('?')[1]).get('next'),'workspace?day=3&view=docs');
 assert.equal(entryDecision({route,user:seen,session:'ready'}).route,'workspace?day=3&view=docs');
 assert.equal(entryDecision({route:'onboarding?next=home',user:seen,session:'ready'}).surface,'onboarding');
 assert.equal(entryDecision({route:'login?next=https%3A%2F%2Fevil.test',user:seen,session:'ready'}).route,'home');
});
test('guide selection only overrides default home; skip and explicit deep links retain destination', () => {
 assert.deepEqual(finishDestination('home','careers'),{route:'careers',learningIntent:'explore'});
 assert.deepEqual(finishDestination('home','courses'),{route:'courses',learningIntent:'improve'});
 assert.deepEqual(finishDestination('home','workspace'),{route:'home'});
 assert.deepEqual(finishDestination('home'),{route:'home'});
 assert.deepEqual(finishDestination('workspace?day=3&view=docs','courses'),{route:'workspace?day=3&view=docs'});
 assert.deepEqual(finishDestination('course/ai-pm','careers'),{route:'course/ai-pm'});
});
test('navigation follows exploration, methods, projects and personal work', () => {
 for(const route of ['career/ai-pm','explore/ai-pm'])assert.equal(headerModule(route),'careers');
 for(const route of ['course/ai-pm','lesson/problem-to-task','improve/ai-pm'])assert.equal(headerModule(route),'courses');
 for(const route of ['project/ai-pm','workspace?day=1','cases','case/campus-main'])assert.equal(headerModule(route),'training');
 for(const route of ['portfolio','evidence/doc:prd','report','transfer','assessment/pre'])assert.equal(headerModule(route),'learning');
});

async function shell() {
 const events=new Map(),windowEvents=new Map(),nodes=new Map(),anchors=new Map();
 const element=()=>({innerHTML:'',textContent:'',hidden:false,disabled:false,isConnected:true,dataset:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},removeAttribute(){},addEventListener(){},focus(){},querySelector(){return null;}});
 const document={body:{dataset:{}},querySelector(selector){if(!nodes.has(selector))nodes.set(selector,element());return nodes.get(selector);},querySelectorAll(){return [];},getElementById(id){return anchors.get(id) || null;},addEventListener(type,handler){events.set(type,handler);}};
 const views=await import('../dist/platform-welcome.js');
 const context=vm.createContext({document,location:{hash:'#/home',origin:'https://example.test',pathname:'/platform.html'},history:{replaceState(_state,_title,url){context.location.hash=url;},pushState(_state,_title,url){context.location.hash=url;}},window:{addEventListener(type,handler){windowEvents.set(type,handler);},scrollTo(){}},URL,URLSearchParams,AbortController,Map,Set,WeakSet,Promise,setTimeout,clearTimeout,console,...views,safeNext,entryDecision,finishDestination,headerModule,hasGuestSampleDraft:()=>false,guestImportNotice:()=>'',mountExams(){}});
 const source=await readFile(new URL('../dist/platform.js',import.meta.url),'utf8');
 vm.runInContext(source.replace(/^import .*;$/gm,'').replace(/\bexport /g,'').replace(/^void start\(\)\.catch[\s\S]*$/m,''),context);
 return {context,events,windowEvents,nodes,anchors,run:code=>vm.runInContext(code,context)};
}

test('every original exam page keeps its route and query across login, onboarding and skip',()=>{
 const routes=['exams','exams/papers','exams/appeals','exams/samples?import=1','exams/wrong','exams/history','exams/admin?tab=questions','exams/attempt?id=attempt-1'];
 for(const next of routes){
  assert.equal(safeNext(next),next);
  const login=entryDecision({route:next});
  assert.equal(login.route,`login?next=${encodeURIComponent(next)}`);
  const guide=entryDecision({route:login.route,user:{id:'old',profile:{}}});
  assert.equal(guide.route,`onboarding?next=${encodeURIComponent(next)}`);
  assert.equal(finishDestination(next).route,next);
  assert.equal(entryDecision({route:login.route,user:{id:'old',profile:{onboardingVersion:1}}}).route,next);
 }
});

test('header login retains the safe deep target on login, register and expired onboarding',async()=>{
 const s=await shell(),next='workspace?day=3&view=docs&doc=prd';
 for(const route of ['login','register','onboarding']){
  s.context.authRoute=`${route}?next=${encodeURIComponent(next)}`;
  s.run("app.sessionPending=false;app.user=null;app.route=authRoute;app.surface='auth';updateHeader();");
  assert.match(s.nodes.get('#account-nav').innerHTML,new RegExp(`href="#/login\\?next=${encodeURIComponent(next)}"`));
 }
 s.run("app.route='login?next=https%3A%2F%2Fevil.test';updateHeader();");
 assert.match(s.nodes.get('#account-nav').innerHTML,/href="#\/login\?next=home"/);
});

test('welcome fragment survives hash navigation without rerendering or resetting scroll',async()=>{
 const s=await shell(),scroll=[],focus=[];
 s.anchors.set('v15-how-it-works',{scrollIntoView:options=>scroll.push(options),focus:options=>focus.push(options)});
 s.run("app.sessionPending=false;app.route='welcome';app.surface='welcome';location.hash='#v15-how-it-works';");
 s.nodes.set('#main-content',{innerHTML:'existing welcome',focus(){},setAttribute(){},removeAttribute(){}});
 s.context.window.matchMedia=()=>({matches:true});
 s.context.window.scrollTo=()=>assert.fail('fragment must not reset page scroll');
 s.context.renderWelcome=()=>assert.fail('fragment must not rebuild the welcome DOM');
 await s.run('renderRoute()');
 assert.equal(s.context.location.hash,'#v15-how-it-works');
 assert.equal(s.nodes.get('#main-content').innerHTML,'existing welcome');
 assert.equal(scroll.length,1);assert.equal(scroll[0].behavior,'instant');assert.equal(focus.length,1);
});

test('initial welcome fragment renders then scrolls and focuses the requested section',async()=>{
 const s=await shell(),scroll=[];
 s.anchors.set('v15-how-it-works',{scrollIntoView:()=>scroll.push('anchor'),focus:()=>scroll.push('focus')});
 s.run("app.sessionPending=false;location.hash='#v15-how-it-works';");
 s.context.window.scrollTo=()=>scroll.push('top');
 await s.run('renderRoute()');
 assert.match(s.nodes.get('#main-content').innerHTML,/id="v15-how-it-works"/);
 assert.equal(s.context.location.hash,'#v15-how-it-works');
 assert.deepEqual(scroll,['anchor','focus']);
});

test('lesson session expiry displays a login recovery with its target and removes learning forms',async()=>{
 const s=await shell();
 s.context.fetch=async()=>({ok:false,status:401,json:async()=>({error:{code:'AUTH_REQUIRED',message:'会话已过期'}})});
 s.run("app.sessionPending=false;app.user={id:'old',profile:{onboardingVersion:1}};app.catalog.LESSONS=[{id:'problem-to-task',title:'问题识别',sections:[],practice:'写下观察'}];location.hash='#/lesson/problem-to-task';");
 await s.run('renderRoute()');
 assert.equal(s.run('app.user'),null);
 assert.equal(s.run('app.surface'),'auth');
 assert.match(s.nodes.get('#main-content').innerHTML,/login\?next=lesson%2Fproblem-to-task/);
 assert.doesNotMatch(s.nodes.get('#main-content').innerHTML,/data-form="lesson|data-action="complete-lesson"/);
});

test('expired onboarding save opens login with the original target instead of leaving an unusable guide',async()=>{
 const s=await shell(),next='exams/appeals';
 s.context.fetch=async()=>({ok:false,status:401,json:async()=>({error:{code:'AUTH_REQUIRED',message:'会话已过期'}})});
 s.run("app.sessionPending=false;app.user={id:'old',profile:{}};app.authOptions={emailPassword:true};app.route='onboarding?next=exams%2Fappeals';app.surface='onboarding';location.hash='#/onboarding?next=exams%2Fappeals';");
 await assert.rejects(s.run('finishOnboarding()'),/会话已过期/);
 assert.equal(s.run('app.surface'),'auth');
 assert.equal(s.context.location.hash,`#/login?next=${encodeURIComponent(next)}`);
 assert.match(s.nodes.get('#main-content').innerHTML,/data-form="auth"[^>]*data-next="exams\/appeals"/);
 assert.doesNotMatch(s.nodes.get('#main-content').innerHTML,/data-action="onboard-/);
});

test('home distinguishes unjoined courses and service failure without any enrollment request',async()=>{
 const s=await shell(),calls=[];
 s.run("app.user={id:'student',name:'同学',profile:{onboardingVersion:1}};");
 s.context.transport=async path=>{calls.push(path);if(path==='/learning')return {enrollments:[],reports:[],artifacts:[]};throw Object.assign(new Error('尚未加入'),{code:'NOT_ENROLLED',status:404});};
 s.run('api=transport;');const html=await s.run('homeView()');
 assert.match(html,/了解职业|职业探索/);assert.match(html,/提升能力|知识学习/);assert.equal(calls.includes('/enroll'),false);
 s.context.transport=async path=>{if(path==='/learning')throw Object.assign(new Error('数据库暂不可用'),{status:503});throw Object.assign(new Error('尚未加入'),{code:'NOT_ENROLLED',status:404});};
 s.run('api=transport;');const failed=await s.run('homeView()');
 assert.match(failed,/数据库暂不可用/);assert.match(failed,/重新加载|重试/);assert.doesNotMatch(failed,/还没有学习记录|还没有加入/);
});
test('onboarding writes once, waits for saved profile, and leaves original target on failure',async()=>{
 const s=await shell(),calls=[],destinations=[];let resolve,reject;
 const request=new Promise((a,b)=>{resolve=a;reject=b;});
 s.context.transport=async(path,options)=>{calls.push({path,...options});return request;};s.context.go=path=>destinations.push(path);
 s.run("app.user={id:'old',profile:{major:'经济学'}};app.route='onboarding?next=workspace%3Fday%3D3%26view%3Ddocs';api=transport;navigate=go;");
 const first=s.run("finishOnboarding('courses')");await s.run("finishOnboarding('careers')");
 assert.equal(calls.length,1);assert.equal(calls[0].path,'/profile');assert.deepEqual(JSON.parse(JSON.stringify(calls[0].body)),{onboardingVersion:1});
 assert.equal(s.run('app.user.profile.onboardingVersion'),undefined);assert.deepEqual(destinations,[]);
 reject(new Error('保存失败'));await assert.rejects(first,/保存失败/);assert.equal(s.run('app.onboardingBusy'),false);assert.equal(s.run('app.user.profile.onboardingVersion'),undefined);
 s.context.transport=async()=>({user:{id:'old',profile:{major:'经济学',onboardingVersion:1}}});s.run('api=transport;');await s.run("finishOnboarding('courses')");
 assert.deepEqual(destinations,['workspace?day=3&view=docs']);assert.equal(s.run('app.user.profile.major'),'经济学');
});
test('visiting project preparation leaves a new account unenrolled',async()=>{
 const s=await shell(),calls=[];
 s.context.transport=async path=>{calls.push(path);throw Object.assign(new Error('尚未加入'),{code:'NOT_ENROLLED',status:404});};
 s.run("api=transport;app.user={id:'new',profile:{onboardingVersion:1}};app.ui={};app.journeyData={};");
 const html=await s.run('improvementView()');assert.match(html,/data-action="start-course"/);assert.deepEqual(calls,['/courses/ai-pm/state']);
});
