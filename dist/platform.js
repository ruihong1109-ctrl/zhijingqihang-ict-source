/* Platform shell. Account, progress and evidence are owned by the API. */
import {mountExams, hasGuestSampleDraft, guestImportNotice} from './platform-exams.js';
import {safeNext, entryDecision, finishDestination, headerModule} from './platform-entry.js';
import {renderWelcome, renderLearningHome, renderOnboarding} from './platform-welcome.js';
import {renderNewsLearning} from './platform-news-learning.js';
const $ = (selector, root = document) => root.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const list = value => Array.isArray(value) ? value : [];
const text = value => typeof value === 'string' ? value : value == null ? '' : JSON.stringify(value, null, 2);
const encoded = value => encodeURIComponent(String(value));
const date = value => { if (!value) return '时间未提供'; const d = new Date(value); return Number.isNaN(d.getTime()) ? '时间未提供' : d.toLocaleString('zh-CN', {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}); };
const icons = {
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',chevron:'<path d="m9 5 7 7-7 7"/>',check:'<path d="m5 12 4 4L19 6"/>',
 book:'<path d="M12 5q-5-3-9 0v15q5-3 9 0 5-3 9 0V5q-4-3-9 0zM12 5v15"/>',
 briefcase:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V3h8v4M3 12q9 5 18 0M12 12v4"/>',
 doc:'<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 10v4M10 12h4"/>',
 shield:'<path d="m12 3 8 3v6q0 6-8 9-8-3-8-9V6z"/><path d="m8 12 3 3 5-6"/>',
 lab:'<path d="M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M7 15h10"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
 alert:'<path d="m12 3 10 18H2zM12 9v5M12 17v.1"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-3q0-5 8-5t8 5v3"/>',
 chart:'<path d="M4 3v18h17M8 16v-5M13 16V6M18 16V9"/>',logout:'<path d="M9 4H4v16h5M9 12h12m-4-4 4 4-4 4"/>',code:'<path d="m8 5-6 7 6 7m8-14 6 7-6 7M14 3l-4 18"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.doc}</svg>`;
const link = (label, path, style = 'button-primary', symbol = '') => `<a class="button ${style}" href="#/${esc(path)}">${esc(label)}${symbol ? icon(symbol) : ''}</a>`;
const tag = (label, style = '') => `<span class="tag ${style}">${esc(label)}</span>`;
const bullets = items => `<ul class="clean-list">${list(items).map(item => `<li>${esc(typeof item === 'string' ? item : item.title || item.description || '')}</li>`).join('')}</ul>`;
const breadcrumb = (label, parent = '首页', path = 'home') => `<nav class="breadcrumb" aria-label="当前位置"><a href="#/${esc(path)}">${esc(parent)}</a>${icon('chevron')}<span>${esc(label)}</span></nav>`;
const page = (title, description, body, crumbs = '') => `<div class="container page">${crumbs}<div class="page-heading"><h1>${esc(title)}</h1>${description ? `<p>${esc(description)}</p>` : ''}</div>${body}</div>`;
const empty = (title, description, action = '', error = false) => `<div class="empty-state ${error ? 'error-state' : ''}">${icon(error ? 'alert' : 'book')}<h2>${esc(title)}</h2><p>${esc(description)}</p><div class="actions">${action}</div></div>`;
const retryButton = '<button class="button button-secondary" type="button" data-action="reload">重新加载</button>';
const statePath = '/courses/ai-pm/state';
const app = {catalog:{CAREERS:[],COURSES:[],LESSONS:[],CASES:[],RUBRIC:[],DIAGNOSTIC:[],POSTTEST:[],PROJECT_BRIEF:{}},catalogError:'',user:null,csrfToken:'',authMode:null,authMethod:null,authOptions:null,authOptionsError:'',exams:null,transferDraft:null,transferRevision:null,transferConflict:false,signInPath:'',signOutPath:'',status:null,serviceError:'',sessionError:'',workspace:null,route:'',course:null,pendingLesson:null,lessonDrafts:new Map(),assessmentDrafts:new Map(),renderQueue:Promise.resolve(),menu:false};
Object.assign(app,{ui:null,journeyData:null,journeyError:'',sessionGeneration:0,explorationStep:0,sceneIndex:0,sceneTarget:'workspace?day=1&view=overview',traceIndex:0,explorationDraft:null,explorationSnapshot:null,explorationDirty:false,activityDrafts:new Map(),activitySnapshots:new Map(),activityPreviews:new Map(),portfolioDraft:null,portfolioSnapshot:'',portfolioDirty:false});
Object.assign(app,{explorationChatBusy:false,explorationChatSaved:false,explorationChatError:'',explorationImportBusy:false,explorationSaveBusy:false});
Object.assign(app,{sessionPending:true,surface:'welcome',onboardingStep:0,onboardingBusy:false,onboardingError:'',enrollmentBusy:false});
const notificationState = {errors:new Map(),failures:new Map(),errorNode:null,infoNode:null,infoTimer:null};
const courses = () => list(app.catalog.COURSES);
const lessons = () => list(app.catalog.LESSONS);
const careers = () => list(app.catalog.CAREERS);
const active = course => course?.id === 'ai-pm' && course.status === 'active';
const courseTitle = () => courses().find(c => c.id === 'ai-pm')?.title || 'AI 产品经理：校园助手 Agent 项目';
const statusLabel = course => active(course) ? '开放学习' : course?.status === 'development' ? '开发中' : '规划中';
export const nextProjectDay = value => [1,2,3,4,5].find(day => !completed(value).includes(day)) ?? null;
const completed = value => Array.isArray(value) ? [...new Set(value.map(Number).filter(n => n >= 1 && n <= 5))] : [];
function resetUserCaches(clearGuest = false) {
 clearNotifications();
 setExplorationImportBusy(false);app.explorationSaveBusy=false;
 app.sessionGeneration++;app.course=null;app.pendingLesson=null;app.lessonDrafts.clear();app.assessmentDrafts.clear();app.transferDraft=null;app.transferRevision=null;app.transferConflict=false;
 app.onboardingStep=0;app.onboardingBusy=false;app.onboardingError='';app.enrollmentBusy=false;
 app.explorationDraft=null;app.explorationSnapshot=null;app.explorationDirty=false;app.explorationChatBusy=false;app.explorationChatSaved=false;app.explorationChatError='';app.activityDrafts.clear();app.activitySnapshots.clear();app.activityPreviews.clear();app.portfolioDraft=null;app.portfolioSnapshot='';app.portfolioDirty=false;app.sceneIndex=0;app.traceIndex=0;app.explorationStep=0;
 if(clearGuest)app.ui?.clearGuestExploration();
}
function setSession(data) {
 if((app.user?.id || null)!==(data.user?.id || null))resetUserCaches(!!app.user);
 app.user = data.user || null; app.csrfToken = data.csrfToken || '';
 app.authMethod=data.authMethod || null;
 app.authMode = data.authMode === 'sites' ? 'sites' : data.authMode === 'local' ? 'local' : null;
 app.signInPath = safeServerPath(data.signInPath); app.signOutPath = safeServerPath(data.signOutPath);
 app.sessionPending=false;app.sessionError = ''; updateHeader();
}
function safeServerPath(path) {
 if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || /[\\\u0000-\u001f]/.test(path)) return '';
 try { return new URL(path, location.origin).origin === location.origin ? path : ''; } catch { return ''; }
}
export async function api(path, {method = 'GET', body} = {}) {
 if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || path.includes('..')) throw new Error('无效的接口路径。');
 const modelRequest = /^\/(?:agent\/run|roles\/chat|courses\/ai-pm\/(?:submit|diagnostic|report\/retry))$/.test(path);
 const operation = `${method.toUpperCase()} ${path}:${[body?.role,body?.mode,body?.phase,body?.day].filter(value=>value!==undefined).join(':')}`;
 const generation=app.sessionGeneration;
 const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), modelRequest ? 85000 : 20000);
 try {
  const headers = {'Accept':'application/json'};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && app.csrfToken) headers['X-CSRF-Token'] = app.csrfToken;
  const response = await fetch(`/api/platform${path}`, {method,headers,credentials:'same-origin',cache:'no-store',signal:controller.signal,...(body !== undefined ? {body:JSON.stringify(body)} : {})});
  let data; try { data = await response.json(); } catch { const error = new Error('服务返回了无法读取的内容，请稍后重试。'); Object.assign(error,{status:response.status,code:'INVALID_RESPONSE'}); throw error; }
  if(generation!==app.sessionGeneration && !['/status','/auth/options'].includes(path) && !/^\/auth\/(?:login|register)$/.test(path))throw Object.assign(new Error('账户已变更，请重新读取当前账户记录。'),{code:'SESSION_CHANGED',status:409});
  if (!response.ok) { const error = new Error(data.error?.message || `请求失败（${response.status}）。`); Object.assign(error,{status:response.status,code:data.error?.code || 'REQUEST_FAILED',details:data.error?.details || data.details,...(data.run ? {run:data.run} : {}),...(data.revision !== undefined ? {revision:data.revision} : {}),...(data.state ? {state:data.state} : {})}); throw error; }
  if (path === '/session' || path === '/auth/login' || path === '/auth/register' || path === '/auth/bind/email' || path === '/auth/bind/chatgpt') setSession(data);
  if (!modelRequest && app.serviceError) { app.serviceError=''; updateService(); }
  if (!(modelRequest && (data.run?.status === 'failed' || ['failed','pending','running'].includes(data.reportJob?.status)))) clearNotificationErrors(operation);
  return data;
 } catch (error) {
  if (error.name === 'AbortError') { error = Object.assign(new Error('请求超时。请保留当前内容，稍后重试。'),{code:'TIMEOUT',status:0}); }
  const infrastructureFailure = /^STORAGE|^DATABASE|^DB_/i.test(error.code || '');
  if (infrastructureFailure || (!modelRequest && (!error.status || error.status >= 500 || error.code === 'INVALID_RESPONSE'))) { app.serviceError = error.message; updateService(); }
  if (error.status === 401 && error.code !== 'INVALID_CREDENTIALS' && error.code !== 'SITE_IDENTITY_REQUIRED') { resetUserCaches(true); app.user = null; app.csrfToken = ''; app.sessionPending=false; updateHeader(); }
  if (error.code !== 'SESSION_CHANGED') { notificationState.failures.set(operation,error.message); error.notificationOperation=operation; }
  throw error;
 } finally { clearTimeout(timeout); }
}
function renderNotificationErrors() {
 const entries=[...notificationState.errors.values()];
 if (!entries.length) { notificationState.errorNode?.remove(); notificationState.errorNode=null; return; }
 if (!notificationState.errorNode) { const item=document.createElement('div');item.className='notification error';item.setAttribute('role','alert');notificationState.errorNode=item;$('#notifications').append(item); }
 const latest=entries.at(-1),others=entries.slice(0,-1);
 notificationState.errorNode.innerHTML=`${icon('alert')}<div class="notification-body"><p>${esc(latest.message)}</p>${others.length?`<details><summary>查看其他未处理提示（${others.length}）</summary><ul>${others.map(entry=>`<li>${esc(entry.message)}</li>`).join('')}</ul></details>`:''}</div><button type="button" aria-label="关闭全部错误提示">${others.length?'全部关闭':icon('close')}</button>`;
 $('button',notificationState.errorNode).addEventListener('click',()=>clearNotificationErrors());
}
function clearNotificationErrors(operation) {
 if (operation === undefined) { notificationState.failures.clear();notificationState.errors.clear();renderNotificationErrors();return; }
 notificationState.failures.delete(operation);let changed=false;
 for (const [message,entry] of notificationState.errors) { if(entry.operations.delete(operation))changed=true;if(!entry.operations.size)notificationState.errors.delete(message); }
 if(changed)renderNotificationErrors();
}
function clearNotifications() {
 clearNotificationErrors();notificationState.infoNode?.remove();notificationState.infoNode=null;clearTimeout(notificationState.infoTimer);
}
export function notify(message, type = 'info', operation = '') {
 if (message && typeof message === 'object') { type=message.type || type;operation=message.notificationOperation || operation || message.operation || '';message=message.message || text(message); }
 message=String(message ?? '');
 if (type === 'error') {
  // Legacy workspace/exam callers pass strings. Match the failed API operation
  // so their errors are retired by that operation's successful retry as well.
  const operations=new Set([...notificationState.failures].filter(([,failure])=>failure && (message===failure || message.includes(failure))).map(([key])=>key));
  if(!operations.size)operations.add(operation || `notice:${app.route}:${message}`);
  for(const [previous,entry] of notificationState.errors) { if(previous===message)continue;for(const key of operations)entry.operations.delete(key);if(!entry.operations.size)notificationState.errors.delete(previous); }
  const entry=notificationState.errors.get(message) || {message,operations:new Set()};for(const key of operations)entry.operations.add(key);
  notificationState.errors.delete(message);notificationState.errors.set(message,entry);renderNotificationErrors();return;
 }
 if(operation)clearNotificationErrors(operation);
 notificationState.infoNode?.remove();clearTimeout(notificationState.infoTimer);
 const item=document.createElement('div');item.className='notification';item.setAttribute('role','status');
 item.innerHTML=`${icon('check')}<span>${esc(message)}</span><button type="button" aria-label="关闭提示">${icon('close')}</button>`;
 $('button',item).addEventListener('click',()=>{item.remove();if(notificationState.infoNode===item)notificationState.infoNode=null;});$('#notifications').append(item);notificationState.infoNode=item;
 notificationState.infoTimer=setTimeout(()=>{item.remove();if(notificationState.infoNode===item)notificationState.infoNode=null;},6500);
}
function updateService() {
 const messages = [];
 if (app.serviceError || app.sessionError) messages.push('账户或学习服务暂不可用。请保留当前内容，恢复后重试；原学习目标和已保存记录会保留。');
 else if (app.status?.storageConfigured === false) messages.push('学习记录服务尚未配置，暂时无法保存进度。');
 else if (app.status?.modelConfigured === false) messages.push('Agent 模型暂未配置。可阅读课程与微课，实训运行需等待服务配置。');
 if (app.catalogError) messages.push('课程内容加载失败，请重试。');
 const banner = $('#service-banner'); banner.hidden = !messages.length;
 banner.innerHTML = messages.length ? `${icon('alert')}<span>${esc(messages.join(' '))}</span><button type="button" data-action="retry-service">重试连接</button>` : '';
}
function updateHeader() {
 const module = headerModule(app.route),inApp=app.surface==='app' && !!app.user && !app.sessionPending;
 const next=safeNext(['login','register','onboarding'].includes(app.route.split('?')[0])?new URLSearchParams(app.route.split('?').slice(1).join('?')).get('next'):app.route);
 const nav=$('#primary-nav'),toggle=$('#nav-toggle');
 nav.innerHTML=inApp ? [['home','学习首页'],['careers','职业探索'],['courses','知识学习'],['training','项目实训'],['learning','我的学习']].map(([path,label])=>`<a href="#/${path}" data-nav="${path}">${label}</a>`).join('') : '<a href="#/welcome">平台介绍</a>';
 nav.hidden=app.surface==='auth' || app.surface==='onboarding';toggle.hidden=!inApp;
 if(document.body?.dataset)document.body.dataset.surface=app.surface;
 const brandTarget=app.user?'#/home':'#/welcome';
 document.querySelectorAll('.brand,.footer-brand').forEach(a=>a.setAttribute('href',brandTarget));
 document.querySelectorAll('[data-nav]').forEach(a => { if (a.dataset.nav === module) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
 $('#account-nav').innerHTML = app.user ? `<a href="#/${inApp?'profile':'home'}" data-nav="profile" ${module==='profile'?'aria-current="page"':''} class="account-profile">${icon('user')}<span>${esc(app.user.name || '学习者')}</span></a>` : link('登录',`login?next=${encoded(next)}`,'button-primary button-small');
}
export function navigate(path) { const value = String(path || 'home').replace(/^#?\/?/, ''); if (location.hash === `#/${value}`) void queueRender(); else location.hash = `#/${value}`; }
function parseRoute() {
 let path=location.hash.replace(/^#\/?/, '').replace(/\/$/, '') || 'welcome';
 if(/^v15-[a-z-]+$/.test(path))return 'welcome';
 if(/^learn(?:\/|\?|$)/.test(path)) {
  if(app.sessionPending || app.sessionError)return path;
  path=safeNext(path,'learning');
  try { const pending=sessionStorage.getItem('first-shift:v14:return');if(pending && app.user){path=safeNext(pending);sessionStorage.removeItem('first-shift:v14:return');} } catch {}
  history.replaceState(null,'',`#/${path}`);
 }
 return path;
}
function scrollWelcomeAnchor(hash = location.hash) {
 if(!/^#v15-[a-z-]+$/.test(hash))return false;
 const anchor=document.getElementById(hash.slice(1));if(!anchor)return false;
 anchor.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
 anchor.focus({preventScroll:true});return true;
}
function queueRender() {
 app.renderQueue = app.renderQueue.catch(() => {}).then(renderRoute); return app.renderQueue;
}
function signInAction(label = '登录后继续', next = 'learning') {
 return link(label, `login?next=${encoded(next)}`, 'button-primary', 'arrow');
}
function authRequired(title, next) {
 return page(title, '登录后，学习记录和作品会保存到你的账户。', empty('请登录后继续', '会话已结束。重新登录后回到当前学习位置。', signInAction('登录并继续', safeNext(next))));
}
function serviceFailure(title, error) { return page(title,'',empty('暂时无法读取学习记录',error.message,retryButton + link('浏览课程','courses','button-quiet'),true)); }
async function loadCourse() { const data = await api(statePath); app.course = data; return data; }
function courseButton(course, label = '开始技能提升') {
 return active(course) ? link(label,'improve/ai-pm','button-primary','arrow') : `<span class="tag tag-neutral">${esc(statusLabel(course))} · 暂未开放报名</span>`;
}
async function ensureCourse() {
 if(!app.user)return null;
 try { return await loadCourse(); } catch(error) { if(error.code!=='NOT_ENROLLED')throw error;return null; }
}
function enrollmentView(next, exploration = false) {
 return page(exploration?'开始 AI 产品经理岗位短体验':'开始校园助手学习项目','先确认开始，再为你建立课程记录。',empty(exploration?'试着观察、追问和提案':'把方法用到五天项目里',exploration?'开始后，观察和提案会保存在你的账户。':'开始后，微课、诊断与项目作品会保存在同一份学习记录中。',`<button type="button" class="button button-primary" data-action="start-course" data-next="${esc(safeNext(next))}">${exploration?'开始并保存岗位体验':'加入校园助手学习项目'}${icon('arrow')}</button>${link('先看知识微课','courses','button-secondary')}`));
}
async function enrollForAction() {
 const record=await ensureCourse();if(record)return record;
 await api('/enroll',{method:'POST',body:{courseId:'ai-pm'}});return loadCourse();
}
function journeyWriter() { return app.ui.createJourneyWriter({api,onRecord:record=>{app.course=record;}}); }
function journeyUnavailable() { return page('课程旅程暂未加载','',empty('请重新加载课程资料',app.journeyError || '岗位体验资料暂不可用。',retryButton,true)); }
const explorationImportProgress = '正在导入访客稿并更新页面，请稍候。当前文字会保留。';
function setExplorationImportBusy(value) {
 app.explorationImportBusy=value;
 const region=$('[data-exploration-area]'),controls=$('[data-exploration-import-controls]'),progress=$('[data-exploration-import-progress]');
 if(region)region.setAttribute('aria-busy',String(value));if(controls)controls.disabled=value;
 if(progress){progress.hidden=!value;progress.textContent=value?explorationImportProgress:'';}
}
async function explorationView(query = new URLSearchParams()) {
 if(!app.ui || !app.journeyData)return journeyUnavailable();
 if(query.has('step') && /^[0-3]$/.test(query.get('step')))app.explorationStep=Number(query.get('step'));
 const course=await ensureCourse();if(!course)return enrollmentView(`explore/ai-pm${query.size?'?'+query.toString():''}`,true);
 const saved=course?.state?.journey?.exploration || {},guest=app.ui.readGuestExploration();
 if(!app.explorationDirty)app.explorationSnapshot=saved;
 const draft=app.explorationDraft ?? (app.user?saved:guest || {});app.explorationDraft=draft;
 const content=app.ui.explorationMarkup(app.journeyData.EXPLORATION_TASK,draft,{user:app.user,traceIndex:app.traceIndex,guest,step:app.explorationStep,messages:course?.messages,chatBusy:app.explorationChatBusy,chatSaved:app.explorationChatSaved,chatError:app.explorationChatError});
 return page(app.journeyData.EXPLORATION_TASK.title,'先试着观察、追问和提案，留下自己的兴趣与判断。',`<div data-exploration-area aria-busy="${app.explorationImportBusy}"><p class="form-result" data-exploration-import-progress role="status" ${app.explorationImportBusy?'':'hidden'}>${app.explorationImportBusy?explorationImportProgress:''}</p><fieldset data-exploration-import-controls aria-label="岗位短体验" style="border:0;padding:0;margin:0;min-width:0" ${app.explorationImportBusy?'disabled':''}>${content}</fieldset></div>`,breadcrumb('岗位短体验','AI 产品经理','career/ai-pm'));
}
async function persistExploration(draft) {
 if(!app.user)throw new Error('请先登录，再保存到本人账户。');
 if(app.explorationImportBusy)throw new Error('正在导入访客稿，请等待导入完成后再保存或发送。');
 if(app.explorationSaveBusy)throw new Error('探索稿正在保存，请稍后继续。');
 const snapshot=app.explorationSnapshot || {},generation=app.sessionGeneration;app.explorationSaveBusy=true;
 try {
  const saved=await journeyWriter().write(record=>{
   const existing=record.state?.journey?.exploration || {};
   if(JSON.stringify(existing)!==JSON.stringify(snapshot))throw new Error('账户探索稿在其他页面更新了。你的文字仍保留，请重新读取后比较。');
   return {journey:{...record.state?.journey,intent:record.state?.journey?.intent || 'explore',exploration:{...existing,...draft}}};
  });
  if(generation!==app.sessionGeneration)throw Object.assign(new Error('账户已变更，请重新读取当前账户记录。'),{code:'SESSION_CHANGED'});
  app.explorationSnapshot=saved.state?.journey?.exploration || draft;
  app.explorationDirty=JSON.stringify(app.explorationDraft)!==JSON.stringify(draft);return saved;
 } finally {if(generation===app.sessionGeneration)app.explorationSaveBusy=false;}
}
async function importGuestExploration() {
 if(!app.user)throw new Error('请先登录，再导入本人访客稿。');
 if(app.explorationImportBusy)throw new Error('正在导入访客稿，请稍候。');
 if(app.explorationSaveBusy || app.explorationChatBusy)throw new Error('探索稿正在保存或小雨正在回复，请完成后再导入。');
 const guest=app.ui.readGuestExploration();if(!guest)throw new Error('没有找到本页访客稿，请回到探索页检查。');
 const generation=app.sessionGeneration,snapshot={...app.explorationSnapshot};setExplorationImportBusy(true);
 try {
  const record=await journeyWriter().write(current=>({journey:app.ui.importExploration(current.state?.journey,guest)}));
  if(generation!==app.sessionGeneration)throw Object.assign(new Error('账户已变更，请重新读取当前账户记录。'),{code:'SESSION_CHANGED'});
  const imported={...record.state?.journey?.exploration};
  const localEdits=Object.fromEntries(Object.entries(app.explorationDraft || {}).filter(([key,value])=>['observation','question','proposal','reflection'].includes(key) && value!==(snapshot[key] ?? '')));
  app.explorationSnapshot=imported;app.explorationDraft={...imported,...localEdits};app.explorationDirty=JSON.stringify(app.explorationDraft)!==JSON.stringify(imported);app.ui.clearGuestExploration();
  await queueRender();
  if(generation===app.sessionGeneration)notify(app.explorationDirty?'访客探索已导入，本页未保存文字已保留，请保存或发送。':'访客探索已导入，账户原稿已保留。');
 } finally {if(generation===app.sessionGeneration)setExplorationImportBusy(false);}
}
async function sendExplorationQuestion(question, onSaved = ()=>{}) {
 if(!app.user)throw new Error('登录后可以与小雨自由交流。');
 if(app.explorationImportBusy)throw new Error('正在导入访客稿，请等待导入完成后再发送。');
 if(app.explorationChatBusy)throw new Error('小雨正在回复，请稍后继续追问。');
 const message=String(question || '').trim();if(!message)throw new Error('先写一个想问小雨的问题。');
 const generation=app.sessionGeneration;
 app.explorationDraft={...app.explorationDraft,question:message};app.explorationDirty=true;app.explorationChatBusy=true;app.explorationChatSaved=false;app.explorationChatError='';
 try {
  await persistExploration({...app.explorationDraft});app.explorationChatSaved=true;onSaved();
  const result=await api('/roles/chat',{method:'POST',body:{courseId:'ai-pm',role:'user',message}});
  app.course={...app.course,revision:result.revision ?? app.course?.revision,messages:[...list(app.course?.messages).filter(m=>m.id!==result.message?.id),...(result.message?[result.message]:[])]};
  return result;
 } catch(error) { if(generation===app.sessionGeneration)app.explorationChatError=error.message;throw error; }
 finally { if(generation===app.sessionGeneration)app.explorationChatBusy=false; }
}
async function improvementView() {
 if(!app.ui || !app.journeyData)return journeyUnavailable();
 const record=await ensureCourse();
 if(!record)return enrollmentView('improve/ai-pm');
 return page('为 AI 产品经理的工作做准备','诊断可跳过，已掌握的知识可以免读。',`${record && app.ui.isFamiliar(record)?`<section class="improvement-start"><h2>继续已有项目</h2><p>已有作品和进度已保留。</p>${link(learningNextStep(record).label,learningNextStep(record).path,'button-primary','arrow')}</section>`:''}${app.ui.improvementMarkup(app.ui.diagnosticRecommendations(lessons(),record?.state || {},app.journeyData.LESSON_DIAGNOSTIC_MAP),{diagnosed:!!record?.state?.pretest})}`,breadcrumb('技能提升','课程','course/ai-pm'));
}
async function projectView(query) {
 if(!app.ui || !app.journeyData)return journeyUnavailable();
 const record=await ensureCourse();
 if(!record)return enrollmentView(`project/ai-pm${query.size?'?'+query.toString():''}`);
 const target=app.ui.workspaceTarget(query,nextProjectDay(record?.completedDays) || record?.state?.activeDay || 1);
 app.sceneTarget=`workspace?day=${target.initialDay}&view=${target.initialView}${target.initialDoc?`&doc=${target.initialDoc}`:''}`;
 if(!query.has('replay') && (record?.state?.journey?.orientationSeen || app.ui.isFamiliar(record))) {
  const next=learningNextStep(record);
  return page('校园助手 · 继续工作','已保留你的项目记录，可以直接继续，也能随时回看介绍。',`<div class="actions">${link(next.label,next.path,'button-primary','arrow')}${link('回看项目入场','project/ai-pm?replay=1','button-secondary')}</div>`);
 }
 return `<div class="container page project-entry">${breadcrumb('项目入场','课程','course/ai-pm')}<h1>走进校园助手项目</h1><p class="project-context">原创教学情境 · 介绍可跳过，工作可随时继续。</p><div id="project-scene">${app.ui.sceneMarkup(app.ui.sceneFrames(app.journeyData.PROJECT_SCENES.introduction),app.sceneIndex)}</div></div>`;
}
async function enterProject() {
 if(!app.user) { navigate(`login?next=${encoded(`project/ai-pm?${app.sceneTarget.split('?')[1] || ''}`)}`);return; }
 await enrollForAction();
 await journeyWriter().write(record=>({journey:{...record.state?.journey,intent:'improve',orientationSeen:true,sceneSeen:[...new Set([...list(record.state?.journey?.sceneSeen),...list(app.journeyData.PROJECT_SCENES.introduction).map(s=>s.id)])]}}));
 navigate(app.sceneTarget);
}
async function portfolioView() {
 if(!app.user)return authRequired('我的校园助手作品','portfolio');
 const course=await ensureCourse();if(!course)return enrollmentView('portfolio');if(!app.portfolioDirty)app.portfolioSnapshot=course.state?.journey?.portfolio || '';
 return page('我的校园助手作品','把工作材料、关键判断和修订过程整理成可以直接阅读的陈述。',app.ui.portfolioMarkup(course,app.journeyData.DOCUMENT_TEMPLATES,app.portfolioDraft),breadcrumb('作品','我的学习','learning'));
}
async function evidenceView(id) {
 if(!app.user)return authRequired('查看工作依据',`evidence/${encoded(id)}`);
 const course=await loadCourse(),learning=await api('/learning'),reports=[course.report,...list(learning.reports)].filter(Boolean),evidence=reports.flatMap(r=>list(r.evidence)).find(e=>e.id===id),run=list(course.runs).find(r=>r.id===id),message=list(course.messages).find(m=>m.id===id);
 const key=evidence?.docKey || id.match(/(?:^doc[s]?[.:/-]|:doc:)(brief|research|prd|review|retro)/)?.[1],doc=key && course.state?.docs?.[key];
 const source=evidence || run || message || (doc?{id,docKey:key}:null);
 if(!source)return page('这份依据暂时无法读取','当前记录中没有找到对应材料。',empty('请回看最新报告','作品修订后，旧依据可能仅保存在历史报告中。',link('查看最新学习反馈','learning/reports','button-primary'),true));
 const reference=evidence?.contentRef?reports.flatMap(r=>list(r.evidence)).find(e=>e.id===evidence.contentRef):null;
 const target=app.ui.evidenceTarget(source,course),content=evidence ? [reference?.content ?? evidence.content ?? evidence.excerpt,evidence.reply || evidence.output].filter(v=>v!==undefined).map(text).join('\n\n') : doc ?? (message?`${message.content}\n\n${message.reply}`:run?.output ?? run?.answer ?? text(run?.response || run));
 return page('核对这次判断的依据',`材料：${source.title || app.journeyData.DOCUMENT_TEMPLATES[key]?.title || (message?'角色对话':run?'实验记录':id)}`,`<article class="evidence-reading"><p class="small">${evidence?'报告引用的保存版本':'当前账户保存的记录'}${source.createdAt?` · ${date(source.createdAt)}`:''}${source.configVersion?` · 配置版本 ${esc(source.configVersion)}`:''}</p><div class="portfolio-text">${esc(text(content))}</div><div class="actions">${target?link('打开对应工作位置',target,'button-primary','arrow'):''}${link('返回学习反馈','learning/reports','button-secondary')}</div></article>`,breadcrumb('工作依据','作品','portfolio'));
}
async function homeView() {
 const results=await Promise.allSettled([api('/learning'),loadCourse()]);
 for(const result of results)if(result.status==='rejected' && (result.reason.status===401 || result.reason.code==='SESSION_CHANGED'))throw result.reason;
 const learning=results[0].status==='fulfilled'?results[0].value:null;
 const course=results[1].status==='fulfilled'?results[1].value:null;
 const errors=[];
 if(results[0].status==='rejected')errors.push(results[0].reason.message);
 if(results[1].status==='rejected' && results[1].reason.code!=='NOT_ENROLLED')errors.push(results[1].reason.message);
 if(!course && learning && list(learning.enrollments).some(e=>e.courseId==='ai-pm'))errors.push('课程记录暂未就绪，请重试读取已加入的项目。');
 return renderLearningHome({user:app.user,learning,course,error:errors.join('；')});
}
async function finishOnboarding(destination) {
 if(app.onboardingBusy)return;
 if(!app.user)throw new Error('请重新登录后保存导览状态。');
 const selected=finishDestination(new URLSearchParams(app.route.split('?').slice(1).join('?')).get('next'),destination);
 const route=app.route,generation=app.sessionGeneration;
 app.onboardingBusy=true;app.onboardingError='';
 const controls=[...document.querySelectorAll('[data-action^="onboard-"]')],disabled=controls.map(control=>control.disabled);
 controls.forEach(control=>{control.disabled=true;});
 const panel=$('[data-onboarding-error]');if(panel)panel.hidden=true;
 try {
  const data=await api('/profile',{method:'PATCH',body:{onboardingVersion:1,...(selected.learningIntent?{learningIntent:selected.learningIntent}:{})}});
  if(generation!==app.sessionGeneration)throw Object.assign(new Error('账户已变更，请重新读取当前账户记录。'),{code:'SESSION_CHANGED'});
  if(!data.user || data.user.id!==app.user?.id || Number(data.user.profile?.onboardingVersion || 0)<1)throw new Error('导览状态尚未确认保存，请重试。');
  app.user=data.user;updateHeader();
  if(app.route===route)navigate(selected.route);
 } catch(error) {
  if(generation===app.sessionGeneration){app.onboardingError=error.message;if(panel){panel.textContent='导览状态保存失败：'+error.message+' 请重试，原学习目标已保留。';panel.hidden=false;}}
  if(error.status===401 && !app.user)await queueRender();
  throw error;
 } finally {
  if(generation===app.sessionGeneration)app.onboardingBusy=false;
  controls.forEach((control,index)=>{if(control.isConnected)control.disabled=disabled[index];});
 }
}
function samplePaper() {
 return `<div class="sample-paper"><div class="paper-header"><strong>问题简报 · 校园助手</strong><span>教学样例 / 非学员作品</span></div><div class="paper-row"><span>目标用户</span><p>收到两份报名通知、准备提交材料的本科生。</p></div><div class="paper-row"><span>遇到的问题</span><p>通知更新后，助手仍给出旧截止时间，学生需要回到原文重新核对。</p></div><div class="paper-row"><span>改进方向</span><p>先检索有效通知，再核对适用对象与原文，生成带来源的准备清单。</p></div><div class="paper-row"><span>检查结果</span><p>截止时间与有效通知一致；对象或时区不明时，先向用户确认。</p></div></div>`;
}
function careersView(filter = '') {
 const categories = [...new Set(careers().map(c => c.category))];
 const visible = careers().filter(c => !filter || c.category === filter);
 return page('找到你想深入了解的职业','从日常工作与能力要求出发，看看自己想解决哪一类问题。',`<div class="tabs" aria-label="按职业方向筛选"><button class="button button-small button-quiet" data-action="career-filter" data-filter="" aria-pressed="${!filter}">全部方向</button>${categories.map(c => `<button class="button button-small button-quiet" data-action="career-filter" data-filter="${esc(c)}" aria-pressed="${filter === c}">${esc(c)}</button>`).join('')}</div><div class="career-list">${visible.map(c => `<a class="career-row" href="#/career/${encoded(c.id)}"><div class="career-symbol">${icon(c.categoryId === 'engineering' ? 'code' : c.categoryId === 'data' ? 'chart' : 'briefcase')}</div><div><h2>${esc(c.title)}</h2><p>${esc(c.summary)}</p><p class="small">介绍可阅读 · ${c.id === 'ai-pm' ? '岗位短体验已开放' : '短体验正在准备'}</p></div><div class="career-skills">${list(c.skills).slice(0,3).map(s => tag(s,'tag-neutral')).join('')}</div>${icon('arrow')}</a>`).join('')}</div>${visible.length ? '' : empty('暂无职业内容','请稍后重新加载课程目录。',retryButton)}`);
}
function careerView(id) {
 const c = careers().find(c => c.id === id); if (!c) return notFound();
 const related = courses().filter(course => list(c.courseIds).includes(course.id));
 return page(c.title,c.summary,`<div class="detail-columns"><div><section class="content-section"><h2>日常负责什么</h2>${bullets(c.responsibilities)}</section>${c.id === 'ai-pm' ? `<section class="career-first-task"><img src="./assets/narrative/bg-office-morning.webp" alt="校园助手教学工作场景"><div><h2>先试一次产品经理的工作</h2><p>看一段学生的首次任务，自由记录观察、追问与小改动，判断自己愿意继续做什么。</p><div class="actions">${link('开始岗位短体验','explore/ai-pm','button-primary','arrow')}</div></div></section>` : `<p class="read-only-note">岗位介绍可阅读；短体验正在准备。</p>`}<section class="content-section"><h2>需要建立的能力</h2><div class="career-skills">${list(c.skills).map(s => tag(s)).join('')}</div></section><section class="content-section"><h2>可以怎样成长</h2>${bullets(c.path)}</section>${c.id === 'ai-pm' ? `<section class="content-section"><h2>选择一个项目练习</h2><div class="sidebar-note"><h3>AI 资讯助手 · 定时简报</h3><p>从真实资讯阅读开始，研究用户的阅读习惯，设计定时简报，与 AI 同事讨论并验证自己的方案。</p>${link('认识资讯助手项目','news-training','button-primary button-small')}</div><h3>校园助手 · 首次任务优化</h3><p>${esc(app.catalog.PROJECT_BRIEF?.product?.description || '')}</p><div class="curriculum">${list(app.catalog.PROJECT_BRIEF?.days).map(d => `<details><summary><span class="day">第 ${esc(d.day)} 天</span><h3>${esc(d.title)}</h3>${icon('chevron')}</summary><div class="curriculum-body"><p>${esc(d.background)}</p><h4>今日目标</h4><p>${esc(d.objective)}</p><h4>交付内容</h4>${bullets(d.deliverables)}</div></details>`).join('')}</div></section>` : ''}</div><aside><h2 style="font-size:22px">进一步了解学习安排</h2><p class="small">读过职责、做过短体验后，再按需要选择知识或项目。</p>${related.map(course => `<div class="sidebar-note">${tag(statusLabel(course),active(course) ? '' : 'tag-neutral')}<h3 style="margin-top:14px">${esc(course.title)}</h3><p>${esc(active(course) ? '按需学习基础方法，再选择资讯助手或校园助手项目。' : '课程任务正在设计，当前可先了解岗位职责。')}</p><div class="actions" style="margin-top:18px">${link('查看课程安排',`course/${encoded(course.id)}`,'button-secondary button-small')}</div></div>`).join('')}</aside></div>`,breadcrumb(c.title,'职业','careers'));
}
function coursesView(filter = '') {
 const visible = courses().filter(c => filter !== 'active' || active(c));
 return page('知识学习','先选需要的方法，再看课程与项目安排。四篇基础微课已开放，可按需阅读；项目实训在连续任务中运用这些方法。',`<section class="content-section"><h2>四篇基础方法微课</h2><p>每篇都包含方法、示例和练习。阅读内容无需先加入项目；保存完成状态或练习时，再确认建立课程记录。</p><ul class="lesson-links">${lessons().map(lesson=>`<li><a href="#/lesson/${encoded(lesson.id)}">${icon('book')}<span>${esc(lesson.title)}</span><span class="muted">${esc(lesson.duration)} 分钟</span></a></li>`).join('')}</ul>${lessons().length?'':empty('微课目录暂未加载','请重新读取课程资料。',retryButton,true)}</section><section class="content-section"><h2>课程与项目安排</h2><p>AI 产品经理有资讯助手与校园助手两个实训项目。下方课程介绍保留校园助手的五天安排；可到项目实训选择资讯助手。</p><div class="tabs"><button class="button button-small button-quiet" data-action="course-filter" data-filter="" aria-pressed="${!filter}">全部课程</button><button class="button button-small button-quiet" data-action="course-filter" data-filter="active" aria-pressed="${filter === 'active'}">已开放</button></div><div class="course-list">${visible.map(c => `<article class="course-row"><div class="course-cover ${active(c) ? '' : 'empty-cover'}">${active(c) ? '<img src="./assets/narrative/bg-meeting-day.webp" width="1672" height="941" alt="校园助手项目会议空间" loading="lazy">' : icon('book')}</div><div>${tag(statusLabel(c),active(c) ? '' : 'tag-neutral')}<h2><a href="#/course/${encoded(c.id)}">${esc(c.title)}</a></h2><p>${esc(active(c) ? c.description : '围绕岗位职责的实践课程正在设计。可查看学习目标，暂未开放报名。')}</p>${active(c) ? '<div class="course-meta"><span>'+icon('clock')+'五天项目 · 每天约 90 分钟</span><span>'+icon('user')+'无需编程背景</span></div>' : ''}<div class="actions">${link('查看课程',`course/${encoded(c.id)}`,'button-secondary button-small')}${active(c) ? courseButton(c) : ''}</div></div></article>`).join('')}</div></section>`);
}
function courseView(id) {
 const c = courses().find(c => c.id === id); if (!c) return notFound(); const brief = app.catalog.PROJECT_BRIEF || {};
 return `<div class="container page">${breadcrumb(c.title,'课程','courses')}<div class="detail-hero"><div>${tag(statusLabel(c),active(c) ? '' : 'tag-neutral')}<h1>${esc(c.title)}</h1><p>${esc(active(c) ? c.description : '围绕岗位职责的实践课程正在设计。当前可以了解学习方向，完整任务尚未开放。')}</p><div class="course-meta"><span>${icon('user')}${esc(c.audience)}</span></div>${active(c) ? `<p class="small">${esc(c.duration)}</p><a class="text-link" href="#/career/${encoded(c.careerId)}">了解对应职业${icon('arrow')}</a>` : ''}</div><aside class="detail-enroll"><img src="./assets/narrative/bg-desk-day.webp" width="1672" height="941" alt="教学项目工作桌"><h2>${active(c) ? '选择自己的学习起点' : '课程正在建设'}</h2><p>${active(c) ? '选择基础诊断或直接进入项目。按知识点补方法，在五天任务中形成作品。' : '任务、学习材料和考核安排完成后再开放报名。'}</p>${active(c) ? link('选择实训项目','training','button-primary','arrow') : courseButton(c)}${active(c) ? `${link('先做岗位短体验','career/ai-pm','button-quiet button-small')}<a class="text-link small" style="margin-top:18px" href="#/lesson/${encoded(c.lessonIds?.[0] || '')}">先读一篇微课${icon('arrow')}</a>` : ''}</aside></div><div class="detail-columns"><div><section class="content-section"><h2>学完能够做什么</h2>${bullets(c.objectives)}</section>${courseFacts(c)}${active(c) ? `<section class="content-section"><h2>你要改进的产品</h2><h3>${esc(brief.product?.name)}</h3><p>${esc(brief.product?.description)}</p><div class="paper-row"><span>服务谁</span><p>${esc(brief.product?.targetUsers)}</p></div><div class="paper-row"><span>本次任务</span><p>${esc(brief.challenge)}</p></div></section><section class="content-section"><h2>先建立方法，再进入项目</h2><ul class="lesson-links">${lessons().filter(l => list(c.lessonIds).includes(l.id)).map(l => `<li><a href="#/lesson/${encoded(l.id)}">${icon('book')}<span>${esc(l.title)}</span><span class="muted">${esc(l.duration)} 分钟</span></a></li>`).join('')}</ul></section><section class="content-section"><h2>五天项目安排</h2><div class="curriculum">${list(c.tasks).map((d,i) => `<details ${i === 0 ? 'open' : ''}><summary><span class="day">第 ${esc(d.day)} 天</span><h3>${esc(d.title)}</h3>${icon('chevron')}</summary><div class="curriculum-body"><p>${esc(d.background)}</p><h4>当天目标</h4><p>${esc(d.objective)}</p><h4>动手做</h4>${bullets(d.actions)}<h4 style="margin-top:16px">交付什么</h4>${bullets(d.deliverables)}<p class="small">下一步：${esc(d.next)}</p></div></details>`).join('')}</div></section><section class="content-section"><h2>学习与作品怎样反馈</h2><p>前后测帮助你回看概念理解；项目文档、运行记录和关键取舍共同形成作品反馈。</p><div style="margin-top:20px">${list(app.catalog.RUBRIC).map(r => `<div class="rubric-row"><strong>${esc(r.title)}</strong><p>${esc(r.description)}</p></div>`).join('')}</div></section>` : empty('尚未开放学习任务','当前可以探索岗位方向，或者从已开放的 AI 产品经理课程开始。',link('查看开放课程','courses','button-primary'))}</div><aside class="detail-sidebar"><div class="sidebar-note"><h3>适合谁</h3><p>${esc(c.audience)}</p></div><div class="sidebar-note"><h3>学习准备</h3><p>${active(c) ? '能阅读中文校园通知，愿意记录自己的判断。登录后可按需阅读微课；开始项目或保存练习时确认建立课程记录。' : '课程开放后提供完整准备清单。'}</p></div>${active(c) ? `<div class="sidebar-note"><h3>最终留下什么</h3><p>问题简报、任务研究、需求说明、评估与修订记录、交接复盘，以及前后测与学习反馈。</p></div>` : ''}</aside></div></div>`;
}
function sourceList(sources) {
 return `<ul class="clean-list">${list(sources).map(s=>`<li>${s.url ? `<a href="${esc(safeReference(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.title || s.publisher || s.id)}</a>` : esc(s.title || s.id)}${s.publisher?` · ${esc(s.publisher)}`:''}${s.usageScope?`<p class="small">${esc(s.usageScope)}</p>`:''}${s.verificationStatus==='inherited-not-rechecked'?'<p class="small">沿用既有方法参考，本次未重核原文。</p>':''}</li>`).join('')}</ul>`;
}
function provenanceMarkup(item) {
 const provenance=item.provenance || {};
 return `<section class="content-provenance"><h2>事实与教学内容来源</h2>${item.sourceLabel?`<p>${esc(item.sourceLabel)}${item.sourceLevel?` · 来源等级 ${esc(item.sourceLevel)}`:''}</p>`:''}${[['facts','公开事实'],['adaptations','教学改编'],['fiction','虚构教学内容']].map(([key,label])=>list(provenance[key]).length?`<h3>${label}</h3><ul class="clean-list">${provenance[key].map(v=>`<li>${esc(typeof v==='string'?v:v.claim || v.description)}${list(v.sourceIds).length?`<div>${v.sourceIds.map(id=>{const source=list(item.sources).find(s=>s.id===id); return source?`<a href="${esc(safeReference(source.url))}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a>`:'';}).join(' · ')}</div>`:''}</li>`).join('')}</ul>`:'').join('')}${provenance.methodSourceScope?`<p class="small">${esc(provenance.methodSourceScope)}</p>`:''}${item.realEmployerPartnership===false?'<p class="small">平台未与该企业建立案例合作或获得企业认证。</p>':''}${list(item.sources).length?`<details class="sidebar-note"><summary>查看参考资料与使用范围</summary>${sourceList(item.sources)}</details>`:''}${item.review?.humanReviewStatus==='pending'?'<p class="small">内容已做初步核对，真实教研人员签审待完成。</p>':''}</section>`;
}
function courseFacts(c) {
 return `<section class="content-section"><h2>学习准备与内容版本</h2><dl class="course-facts"><div><dt>适合人群</dt><dd>${list(c.targetAudience).map(esc).join('；') || esc(c.audience)}</dd></div><div><dt>先修准备</dt><dd>${list(c.prerequisites).map(esc).join('；') || '按课程任务准备，无额外先修要求'}</dd></div><div><dt>难度</dt><dd>${esc(c.difficulty?.label || '难度尚未评定')}${c.difficulty?.calibrated===false?' · 教学预测，尚未试做校准':''}</dd></div><div><dt>版本</dt><dd>${esc(c.version || '未提供')} · 更新 ${esc(c.updatedAt || '未提供')}</dd></div><div><dt>教学方法</dt><dd>${list(c.teachingMethods).map(esc).join(' / ') || '开放后公布'}</dd></div><div><dt>时长安排</dt><dd>${list(c.durationBreakdown).map(d=>`${esc(d.label)} ${esc(d.minutes)} 分钟`).join('；') || esc(c.duration)}${c.durationBasis?`<p class="small">${esc(c.durationBasis)}</p>`:''}</dd></div></dl>${list(c.sources).length?`<details><summary>查看课程参考来源</summary>${sourceList(c.sources)}</details>`:''}${list(c.publicCaseStudyIds).length?`<div class="sidebar-note"><h3>延伸公开资料研究</h3>${c.publicCaseStudyIds.map(id=>{const item=list(app.catalog.PUBLIC_CASE_STUDIES).find(v=>v.id===id);return item?`<p><a href="#/case/${encoded(id)}">${esc(item.title)}</a> · 案例介绍</p>`:'';}).join('')}</div>`:''}</section>`;
}
function publicCasesSection() {
 const items=list(app.catalog.PUBLIC_CASE_STUDIES);
 return items.length?`<section class="public-case-section"><h2>企业公开资料研究</h2><p>根据公开资料研究产品机制，分清事实与原创练习假设。</p>${items.map(c=>`<article class="case-preview">${tag('案例研究介绍','tag-neutral')}<h3>${esc(c.title)}</h3><p>${esc(c.description)}</p><p class="small">${esc(c.sourceLabel)} · 连续实训尚未建设</p>${link('阅读公开资料案例',`case/${encoded(c.id)}`,'button-secondary button-small')}</article>`).join('')}</section>`:'';
}
function publicCaseView(c) {
 return page(c.title,c.description,`<article class="public-case-reading"><h2>带着问题阅读</h2><p>${esc(c.readingQuestion)}</p>${list(c.introductionSections).map(s=>`<section class="content-section"><h2>${esc(s.label)}</h2><p>${esc(s.text)}</p></section>`).join('')}<div class="lesson-callout"><h3>原创练习假设</h3><p>${esc(c.practiceHypothesis)}</p></div>${provenanceMarkup(c)}<section class="content-section"><h2>可以尝试记录</h2>${bullets(c.expectedArtifacts)}</section><div class="actions">${link('返回案例目录','cases','button-secondary')}</div></article>`,breadcrumb(c.title,'案例','cases'));
}
function casesView() {
 return page('看看方法怎样变成作品','从校园助手的具体任务出发，参考问题简报、来源核对与发布判断。',`<div class="case-grid">${list(app.catalog.CASES).map((c,i) => `<article class="case-preview">${tag(i === 0 ? '连续项目' : '针对练习','tag-warm')}<h2>${esc(c.title)}</h2><p>${esc(c.description?.split('。').slice(0,1).join('。') + '。')}</p><div class="career-skills">${list(c.expectedArtifacts).map(a => tag(({brief:'问题简报',research:'任务研究',prd:'需求说明',review:'评估记录',retro:'交接复盘'})[a] || a,'tag-neutral')).join('')}</div><div class="actions" style="margin-top:22px">${link('查看案例与示范',`case/${encoded(c.id)}`,'button-secondary button-small','arrow')}</div></article>`).join('')}</div><p class="read-only-note">本页展示教学情境与示范作品，可作为练习参考。</p>${publicCasesSection()}`);
}
function caseView(id) {
 const study=list(app.catalog.PUBLIC_CASE_STUDIES).find(c=>c.id===id); if(study) return publicCaseView(study);
 const c = list(app.catalog.CASES).find(c => c.id === id); if (!c) return notFound();
 if(!['campus-main','notice-conflict','tool-recovery','release-evidence'].includes(id)) return page(c.title,c.description,`<article><h2>阅读与练习问题</h2><p>${esc(c.readingQuestion || c.practicePrompt || c.prompt || '依据以下资料，记录自己的判断。')}</p>${list(c.introductionSections).map(s=>`<section class="content-section"><h3>${esc(s.label || s.title)}</h3><p>${esc(s.text || s.body)}</p></section>`).join('')}${provenanceMarkup(c)}${c.canStartTraining===true && c.entry?.courseId ? link('查看对应课程',`course/${encoded(c.entry.courseId)}`,'button-secondary') : ''}</article>`,breadcrumb(c.title,'案例','cases'));
 const example = id === 'campus-main' ? samplePaper() : `<div class="sample-paper"><div class="paper-header"><strong>${esc(c.title)} · 示范思路</strong><span>教学样例</span></div>${(id === 'notice-conflict' ? [['先核对','两份通知是否对应同一事项、同一群体，更新关系是否明确。'],['再确认','用户属于本科生还是研究生？通知中的时间采用哪个时区？'],['写出结论','对适用本科生，新通知的截止时间为 10 月 20 日 12:00（香港时间）；研究生要求仍需核对。']] : id === 'tool-recovery' ? [['当前状态','找到候选资料，原文读取失败，关键事实尚未核实。'],['恢复流程','按错误类型检查资料标识与读取条件；有限重试失败后，提示补充原文。'],['验收条件','读取失败时保留未确认项；原文可用后，核对要求并更新清单。']] : [['已知问题','一条评估记录缺运行 ID，另一个样本混淆适用对象。'],['发布建议','先限定验证范围，补齐缺失记录，修复对象核对流程后复测。'],['下一步','明确补证、修复和复测责任，记录回退条件，再讨论发布。']]).map(([a,b]) => `<div class="paper-row"><span>${esc(a)}</span><p>${esc(b)}</p></div>`).join('')}</div>`;
 return page(c.title,c.description?.split('。').slice(0,1).join('。') + '。',`<div class="sample-layout case-detail"><div class="sample-intro">${tag('教学案例','tag-warm')}<h2>带着一个问题阅读</h2><p>${esc(id === 'notice-conflict' ? '资料更新之后，哪些条件必须确认，才可以给出新的截止时间？' : id === 'tool-recovery' ? '搜索已经完成，读取却失败了。用户应该看到什么，下一步怎样恢复？' : id === 'release-evidence' ? '面对缺失证据和一个已知失败，你会怎样向团队提出发布建议？' : '学生收到通知后，怎样知道自己要做什么，依据在哪里？')}</p><h3>可以产出</h3>${bullets(c.expectedArtifacts.map(a => ({brief:'问题简报',research:'任务研究',prd:'需求说明',review:'评估记录',retro:'交接复盘'})[a] || a))}<div class="actions" style="margin-top:24px">${link('查看完整项目','course/ai-pm','button-primary','arrow')}</div></div>${example}</div>${provenanceMarkup(c)}`,breadcrumb(c.title,'案例','cases'));
}
function loginView(register, query) {
 const next = safeNext(query.get('next'));
 if (app.user) return page('你已登录','可以继续学习，或修改自己的档案。',`<div class="actions">${link('继续学习',next,'button-primary','arrow')}${link('个人档案','profile','button-secondary')}</div>`);
 const options = app.authOptions; const emailAvailable = options?.emailPassword === true;
 const chatPath = options?.chatgpt ? safeServerPath(options.signInPath || app.signInPath) : '';
 const emailForm = emailAvailable ? `<form data-form="auth" data-mode="${register ? 'register' : 'login'}" data-next="${esc(next)}">${register ? '<label class="form-field"><span>称呼</span><input name="name" autocomplete="nickname" required maxlength="80" placeholder="学习档案里怎样称呼你"></label>' : ''}<label class="form-field"><span>邮箱</span><input name="email" type="email" required autocomplete="email" maxlength="254" placeholder="你的常用邮箱"></label><label class="form-field"><span>密码</span><div class="password-control"><input name="password" aria-label="密码" type="password" required minlength="10" maxlength="128" autocomplete="${register ? 'new-password' : 'current-password'}" placeholder="至少 10 个字符"><button type="button" data-action="password" aria-label="显示密码" aria-pressed="false">显示</button></div></label>${register ? '<label class="option consent-option"><input type="checkbox" name="consent" required><span>我已阅读并同意<a href="#/privacy" target="_blank" rel="noopener">隐私与数据说明</a>，同意保存账户和学习记录。</span></label>' : ''}<div class="form-error" data-form-error role="alert" hidden></div><button class="button button-primary button-wide" type="submit">${register ? '创建邮箱账户' : '邮箱登录'}${icon('arrow')}</button></form><div class="auth-switch">${register ? '已经有账户？' : '第一次来？'} <a href="#/${register ? 'login' : 'register'}?next=${encoded(next)}">${register ? '邮箱登录' : '创建邮箱账户'}</a></div>` : `<div class="form-error" role="alert">${esc(app.authOptionsError || '邮箱密码登录暂未开放，请稍后重试。')}</div>${retryButton}`;
 const chat = chatPath ? `<section class="optional-auth"><h2>其他登录方式</h2><label class="option consent-option"><input type="checkbox" data-chat-consent><span>我已阅读并同意<a href="#/privacy" target="_blank" rel="noopener">隐私与数据说明</a>。</span></label><a class="button button-secondary button-wide" aria-disabled="true" data-chat-signin data-path="${esc(chatPath)}" target="_top">使用 ChatGPT 登录（可选）</a></section>` : '';
 return `<div class="container page"><div class="auth-layout"><aside class="auth-aside"><h2>让每一次练习，<br>都成为自己的积累。</h2><p>学习方法、完成项目、回看进步。你的下一次职业选择，可以从这里多一份依据。</p><img src="./assets/narrative/bg-lounge-day.webp" width="1672" height="941" alt="教学项目交流空间"></aside><div class="auth-form-area"><h1>${register ? '建立你的学习账户' : '登录并保存学习进度'}</h1><p>${register ? '保存自己的探索、课程与练习记录。' : '登录后回到刚才的位置，继续自己的探索或项目。'}</p>${emailForm}${chat}<p class="privacy-note">账户用于保存自己的学习过程。<a href="#/help">查看登录帮助</a></p></div></div></div>`;
}
function field(name, label, value, options = {}) {
 return `<label class="form-field"><span>${esc(label)}</span>${options.choices ? `<select name="${esc(name)}" ${options.required ? 'required' : ''}><option value="">请选择</option>${options.choices.map(v => `<option value="${esc(v)}" ${value === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}${value && !options.choices.includes(value) ? `<option value="${esc(value)}" selected>${esc(value)}</option>` : ''}</select>` : options.multiline ? `<textarea name="${esc(name)}" maxlength="2000" placeholder="${esc(options.placeholder || '')}">${esc(value)}</textarea>` : `<input name="${esc(name)}" type="${options.type || 'text'}" value="${esc(value)}" ${options.required ? 'required' : ''} ${options.type === 'number' ? 'min="0" max="168" step="1"' : 'maxlength="120"'} placeholder="${esc(options.placeholder || '')}">`}${options.hint ? `<small class="form-hint">${esc(options.hint)}</small>` : ''}</label>`;
}
async function profileView(query = new URLSearchParams()) {
 if (!app.user) return authRequired('个人中心','profile'); const p = app.user.profile || {}; const next = safeNext(query.get('next')); const chosenCourse = next === 'assessment/pre' || next === 'course/ai-pm' || next === 'workspace'; const staff = ['admin','teacher'].includes(app.user.role); const identities=await identityMarkup();
 return page('个人中心','让学习目标与自己的背景、时间安排对齐。',`<div class="profile-layout"><aside class="profile-summary"><div class="profile-avatar">${esc((app.user.name || '学').slice(0,1))}</div><h2>${esc(app.user.name || '学习者')}</h2><p>${esc(app.user.email)}</p>${tag(({admin:'管理员',teacher:'教师',student:'学习者'})[app.user.role] || '学习者')}<div class="actions">${app.authMethod === 'chatgpt' && app.signOutPath ? `<a href="${esc(app.signOutPath)}" target="_top" class="button button-secondary button-small">退出登录${icon('logout')}</a>` : `<button class="button button-secondary button-small" data-action="logout">退出登录${icon('logout')}</button>`}</div>${link('重看平台导览','onboarding?next=home','button-quiet button-small')}${staff ? `<div class="sidebar-note"><h3>教学管理</h3><p>查看当前账户被授权的班级与学习报告。</p>${link('进入授权视图','admin','button-secondary button-small')}${link('题目审核','exams/admin','button-secondary button-small')}</div>` : ''}</aside><form class="profile-form" data-form="profile" data-next="${esc(next)}"><h2>学习档案</h2>${chosenCourse ? `<div class="lesson-callout"><strong>已选择：${esc(courseTitle())}</strong><p style="margin-top:6px">保存学习目标后，可以直接继续这门课程。</p></div>` : ''}<div class="form-grid">${field('name','称呼',app.user.name,{required:true})}${field('major','所学专业',p.major,{placeholder:'例如：经济学、计算机、设计'})}${field('year','年级 / 学习阶段',p.year,{choices:['大一','大二','大三','大四','硕士研究生','博士研究生','已毕业','其他']})}${field('careerGoal','职业目标',p.careerGoal || p.goal,{placeholder:'例如：探索 AI 产品经理'})}${field('weeklyHours','每周可投入时间（小时）',p.weeklyHours,{type:'number',hint:'可选，填写 0–168 小时；留空保留原设置。'})}</div>${field('experience','已有经历与想补足的地方',p.experience,{multiline:true,placeholder:'简要写下课程项目、实践经历，或目前想了解的问题。'})}<div class="form-error" data-form-error role="alert" hidden></div><div class="form-result" data-form-result role="status" hidden></div><div class="actions"><button type="submit" class="button button-primary">保存档案${icon('check')}</button>${link(chosenCourse ? '开始已选课程' : '继续学习',next,'button-secondary')}</div></form></div>${identities}`);
}
async function identityMarkup() {
 let data; try { data=await api('/auth/identities'); } catch(error) { return `<section class="identity-panel"><h2>账户登录身份</h2><p class="form-error">${esc(error.message)}</p>${retryButton}</section>`; }
 const identities=list(data.identities),cap=data.capabilities || {};
 const email=identities.some(i=>i.type==='email'),chat=identities.some(i=>i.type==='chatgpt');
 return `<section class="identity-panel"><h2>账户登录身份</h2><p>当前通过${app.authMethod==='chatgpt'?' ChatGPT ':'邮箱密码'}登录。绑定成功后使用同一学习档案；已有独立账户不会自动合并。</p>${identities.map(i=>`<div class="identity-row"><strong>${esc(i.type==='email'?'邮箱密码':'ChatGPT')}</strong><span>${esc(i.label)}</span><span>${i.type==='chatgpt'&&i.verified?'平台身份已验证':'邮件验证尚未开放'}</span></div>`).join('')}${!email && cap.bindEmail ? `<form data-form="bind-email"><h3>为当前账户添加邮箱密码</h3><p>设置常用邮箱与新密码，之后可用邮箱恢复当前学习档案。</p>${field('email','邮箱','',{type:'email',required:true})}<label class="form-field"><span>设置密码</span><input name="password" type="password" required minlength="10" maxlength="128" autocomplete="new-password"></label>${app.authMethod==='email'?'<label class="form-field"><span>当前邮箱密码</span><input name="currentPassword" type="password" required minlength="10" maxlength="128" autocomplete="current-password"></label>':''}<label class="option consent-option"><input name="consent" type="checkbox" required><span>我同意<a href="#/privacy" target="_blank" rel="noopener">隐私与数据说明</a>，确认将此身份绑定到当前学习账户。</span></label><div class="form-error" data-form-error role="alert" hidden></div><button type="submit" class="button button-secondary">绑定邮箱身份</button></form>`:''}${email && !chat && cap.bindChatgpt ? `<form data-form="bind-chatgpt"><h3>绑定 ChatGPT 身份（可选）</h3><p>需当前邮箱密码和已验证的 ChatGPT 身份；原邮箱会话会保留。已建立独立档案的身份不能自动合并。</p><label class="form-field"><span>当前邮箱密码</span><input name="password" type="password" required minlength="10" maxlength="128" autocomplete="current-password"></label><label class="option consent-option"><input name="consent" type="checkbox" required><span>我同意<a href="#/privacy" target="_blank" rel="noopener">隐私与数据说明</a>，确认绑定当前验证的 ChatGPT 身份。</span></label><div class="form-error" data-form-error role="alert" hidden></div><div data-bind-verification></div><button type="submit" class="button button-secondary">验证并绑定 ChatGPT</button></form>`:''}<p class="small">短信、微信、QQ、邮件验证与找回、身份解绑、账户合并尚未开放。</p></section>`;
}
function scoreText(result) { if (!result) return '未完成'; const score = result.score ?? result.correctCount ?? result.totalScore; const maximum = result.maxScore ?? (result.maxPoints != null ? 100 : result.total ?? result.questionCount); return score == null ? '已提交' : `${score}${maximum != null ? ` / ${maximum}` : ''}`; }
function diagnosticResult(result, phase) {
 const questions = list(phase === 'post' ? app.catalog.POSTTEST : app.catalog.DIAGNOSTIC);
 return `<div class="result-summary"><div class="result-score">${esc(scoreText(result))}<small>${phase === 'post' ? '后测' : '前测'} · 概念理解</small></div><div><h2>学习起点与收获，留一份记录</h2><p>${esc(result.summary || result.interpretation || result.explanation || '结合每题解释，回看自己的判断，再把需要补足的方法用到项目里。')}</p><p class="small">${esc(date(result.createdAt || result.completedAt))}</p></div></div><div class="result-details">${questions.map((q,i) => { const detail = list(result.items || result.details).find(d => d.questionId === q.id || d.id === q.id); const answer = result.answers?.[q.id] ?? detail?.answer; return `<details><summary>${i+1}. ${esc(q.question)}</summary>${answer != null ? `<p>你的答案：${esc(list(q.options).find(o => o.id === answer)?.text || answer)}</p>` : ''}<p>${esc(detail?.explanation || q.explanation)}</p></details>`; }).join('')}</div>`;
}
async function assessmentView(phase = '') {
 if (!phase) return page('学习能力自检','前后测检查课程方法的理解与迁移；前测可跳过，测评不生成心理或职业适配结论。',`<div class="comparison"><section><h2>学习前测</h2><p>在微课与项目之前，检查自己的概念理解；也可以跳过，直接开始学习。</p>${link('开始前测','assessment/pre','button-primary','arrow')}</section><section><h2>学习后测</h2><p>完成项目后，在新的情境里应用方法，再与自己的前测记录对照。</p>${link('进入后测','assessment/post','button-secondary','arrow')}</section></div>`);
 if (!['pre','post'].includes(phase)) return notFound(); if (!app.user) return authRequired(phase === 'post' ? '学习后测' : '学习前测',`assessment/${phase}`);
 let course; try { course = await loadCourse(); } catch (error) { if (error.code === 'NOT_ENROLLED') return page('先加入课程','测评与校园助手课程一起保存在你的学习记录中。',empty('从了解项目开始','报名后可以提交前测，再进入微课与实训。',courseButton(courses().find(active)))); throw error; }
 const existing = course.state?.[phase === 'post' ? 'posttest' : 'pretest'];
 if (existing) return page(phase === 'post' ? '学习后测记录' : '学习前测记录','回看每项选择与解释，继续完善自己的学习。',`${diagnosticResult(existing,phase)}<div class="actions" style="margin-top:28px">${phase === 'pre' && app.ui ? app.ui.improvementMarkup(app.ui.diagnosticRecommendations(lessons(),course.state,app.journeyData.LESSON_DIAGNOSTIC_MAP),{diagnosed:!!course.state.pretest}) : ''}${link(phase === 'pre' ? '领取项目任务' : '查看学习反馈',phase === 'pre' ? 'project/ai-pm' : 'learning/reports','button-primary','arrow')}${link('返回我的学习','learning','button-secondary')}</div>`);
 if (phase === 'post' && completed(course.completedDays).length < 5) return page('学习后测','在五天项目结束后，回看自己怎样运用方法。',empty('先完成五天项目','当前项目尚未完成。可以继续实训，保留自己的判断与修订过程。',link('继续项目','workspace','button-primary','arrow')));
 const questions = list(phase === 'post' ? app.catalog.POSTTEST : app.catalog.DIAGNOSTIC); const draft = app.assessmentDrafts.get(phase) || {};
 return page(phase === 'post' ? '学习后测' : '学习前测',phase === 'post' ? '用新的工作情境，检查自己怎样运用方法。' : '按当前理解作答，找到接下来值得重点学习的地方。',`${phase === 'pre' ? '<div class="assessment-optional"><p>前测可选：找到需要补的方法，或直接进入项目。</p><button type="button" class="button button-secondary button-small" data-action="skip-diagnostic">跳过前测，开始学习</button></div>' : ''}${phase === 'pre' && course.state?.diagnosticSkipped ? '<div class="form-result" role="status">你已跳过前测，可继续学习，也可随时补做。</div>' : ''}<div class="assessment-layout"><form data-form="diagnostic" data-phase="${phase}" class="assessment-form">${questions.map((q,i) => `<fieldset class="question"><legend><span>${i+1} / ${questions.length}</span>${esc(q.question)}</legend>${list(q.options).map(o => `<label class="option"><input type="radio" name="${esc(q.id)}" value="${esc(o.id)}" required ${draft[q.id] === o.id ? 'checked' : ''}><span>${esc(o.text)}</span></label>`).join('')}</fieldset>`).join('')}<div class="form-error" data-form-error role="alert" hidden></div><div class="actions"><button type="submit" class="button button-primary" ${questions.length ? '' : 'disabled'}>提交${phase === 'post' ? '后测' : '前测'}${icon('arrow')}</button>${phase === 'pre' ? '<button type="button" class="button button-secondary" data-action="skip-diagnostic">跳过前测，开始学习</button>' : link('稍后继续','learning','button-quiet')}</div></form><aside class="assessment-sidebar"><h2>按自己的判断作答</h2><p>${questions.length} 道情境题，涵盖用户问题、资料研究、工具流程、评估、交付与复盘。</p><p>提交后查看解释。未提交的选择只保留在本次页面会话里。</p><div class="clean-list small">完成后${phase === 'pre' ? '按知识点推荐方法，已掌握可免读。' : '回到我的学习查看记录与反馈。'}</div></aside></div>`);
}
async function lessonView(id) {
 const lesson = lessons().find(l => l.id === id); if (!lesson) return notFound();
 let record = null; let recordError = ''; if (app.user) try { record = await loadCourse(); } catch (error) { if(error.status===401 || error.code==='SESSION_CHANGED')throw error;if (error.code !== 'NOT_ENROLLED') recordError = error.message; }
 const done = list(record?.state?.lessonIds).includes(id); const index = lessons().findIndex(l => l.id === id); const draft = app.lessonDrafts.get(id) || '';
 if(!app.activityDrafts.has(id))app.activitySnapshots.set(id,record?.state?.journey?.activities?.[id]);
 const sections = list(lesson.sections);
 return `<div class="container page">${breadcrumb('基础微课','知识学习','courses')}<div class="lesson-layout"><aside class="lesson-sidebar"><h2>AI 产品经理 · 基础方法</h2><nav aria-label="微课目录">${lessons().map(l => `<a href="#/lesson/${encoded(l.id)}" ${l.id === id ? 'aria-current="page"' : ''}>${icon(list(record?.state?.lessonIds).includes(l.id) ? 'check' : 'book')}<span>${esc(l.title)}</span></a>`).join('')}</nav><div class="sidebar-note"><h3>把方法用到工作里</h3><p>读完后选择一个实训项目，把方法用在自己的工作文档中。</p>${link('查看项目实训','training','button-secondary button-small')}</div></aside><article class="lesson-article"><div class="course-meta"><span>${icon('clock')}${esc(lesson.duration)} 分钟</span><span>${icon('book')}第 ${index+1} / ${lessons().length} 篇</span>${done ? tag('已完成阅读') : ''}</div><h1>${esc(lesson.title)}</h1><p>${esc(lesson.summary)}</p><div class="lesson-callout"><h2 style="font-size:16px;margin-bottom:10px">这一篇要掌握</h2>${bullets(lesson.objectives)}</div>${sections.map((s,i) => `<section class="reading-section"><h2>${esc(s.title)}</h2>${splitParagraphs(s.body).map(p => `<p>${esc(p)}</p>`).join('')}${s.example ? `<div class="lesson-example"><strong>示范</strong><div style="margin-top:10px">${esc(s.example)}</div></div>` : ''}</section>`).join('')}${lesson.check ? `<section class="practice-area"><h2>先做一个判断</h2><form data-form="lesson-check" data-lesson="${esc(id)}"><fieldset class="question"><legend>${esc(lesson.check.question)}</legend>${list(lesson.check.options).map(o => `<label class="option"><input type="radio" name="answer" value="${esc(o.id)}" required><span>${esc(o.text)}</span></label>`).join('')}</fieldset><button class="button button-secondary" type="submit" style="margin-top:16px">检查思路</button><div class="form-result" data-form-result role="status" hidden></div></form></section>` : ''}${app.ui ? app.ui.activityMarkup(lesson,record?.state?.journey?.activities?.[id],app.activityDrafts.get(id),app.journeyData.DOCUMENT_TEMPLATES) : ''}${list(lesson.sources).length ? `<details class="sidebar-note"><summary>延伸阅读与来源</summary><ul class="lesson-links">${list(lesson.sources).map(s => `<li><a href="${esc(safeReference(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></li>`).join('')}</ul></details>` : ''}<div class="lesson-bottom"><div><p class="save-status ${recordError ? 'error' : ''}" id="lesson-save-status" role="status">${icon(recordError ? 'alert' : done ? 'check' : 'book')}${esc(recordError || (done ? '完成状态已保存到学习记录' : app.user ? '阅读完成后，记录到学习进度' : '请登录后阅读与保存学习记录'))}</p></div><div class="actions"><button class="button button-primary" data-action="complete-lesson" data-lesson="${esc(id)}" ${done ? 'disabled' : ''}>${done ? '已完成阅读' : '完成本篇'}${icon('check')}</button>${link(index < lessons().length - 1 ? '下一篇' : '选择实训项目',index < lessons().length - 1 ? `lesson/${encoded(lessons()[index+1].id)}` : 'training','button-secondary','arrow')}${record && index < lessons().length - 1 ? link('返回当前项目','workspace','button-secondary') : ''}</div></div></article></div></div>`;
}
function splitParagraphs(body) {
 const paragraphs = String(body || '').split(/\n\s*\n/).filter(Boolean);
 if (paragraphs.length > 1) return paragraphs;
 const sentences = String(body || '').match(/[^。！？]+[。！？]?/g) || []; const result=[]; let current='';
 for (const sentence of sentences) { current += sentence; if (current.length >= 105) { result.push(current); current=''; } } if (current) result.push(current); return result;
}
function safeReference(url) { try { const parsed = new URL(url); return parsed.protocol === 'https:' ? parsed.href : '#/help'; } catch { return '#/help'; } }
function writableState(raw = {}) {
 return {schemaVersion:1,activeDay:Math.min(5,Math.max(1,Number(raw.activeDay)||1)),lessonIds:list(raw.lessonIds),docs:Object.fromEntries(['brief','research','prd','review','retro'].map(k => [k,typeof raw.docs?.[k] === 'string' ? raw.docs[k] : ''])),agentConfig:{systemPrompt:raw.agentConfig?.systemPrompt || '',enabledTools:list(raw.agentConfig?.enabledTools)},decisions:Object.fromEntries(['scope','priority','release','rationale'].map(k => [k,typeof raw.decisions?.[k] === 'string' ? raw.decisions[k] : ''])),board:list(raw.board),notes:typeof raw.notes === 'string' ? raw.notes : ''};
}
async function saveLesson(id, draft) {
 if (!app.user) { navigate(`login?next=${encoded(`lesson/${id}`)}`); return false; }
 let record; try { record = await loadCourse(); } catch (error) { if (error.code === 'NOT_ENROLLED') { await api('/enroll',{method:'POST',body:{courseId:'ai-pm'}}); record = await loadCourse(); } else throw error; }
 const state = draft === undefined ? {lessonIds:list(record.state?.lessonIds)} : {notes:record.state?.notes || ''};
 if (draft !== undefined) { const lesson = lessons().find(l => l.id === id); const entry = `微课练习：${lesson.title}\n${draft}`; if (!state.notes.includes(entry)) state.notes = `${state.notes}${state.notes ? '\n\n' : ''}${entry}`; if (state.notes.length > 10000) throw new Error('项目笔记已达到容量上限。请先整理工作台笔记，再保存本次练习稿；当前文字仍保留。'); }
 else state.lessonIds = [...new Set([...state.lessonIds,id])];
 app.pendingLesson = {id,draft,state,revision:record.revision};
 try { app.course = await api(statePath,{method:'PUT',body:{revision:record.revision,state}}); app.pendingLesson = null; return true; }
 catch (error) { if (error.status === 409) error.message = '进度在其他页面更新了。当前练习稿仍保留，请点击保存重试，系统会读取最新版本后追加。'; throw error; }
}
function reportView(report) {
 if (!report) return empty('还没有学习报告','完成五天项目后，报告会结合你的文档、运行记录与关键判断生成。',link('继续项目','workspace','button-primary','arrow'));
 const dimensions = list(report.dimensions || report.assessment?.dimensions);
 return `<article class="report"><div class="actions" style="margin-bottom:18px">${tag(report.stale ? '内容已更新 · 待重新评估' : report.provisional === false ? '已复核' : '教学建议 · 待复核',report.stale ? 'tag-warm' : '')}${tag(date(report.createdAt),'tag-neutral')}</div><h2>校园助手项目 · 学习报告</h2><p>${esc(report.summary || report.assessment?.summary || '查看各项判断的反馈与下一步建议。')}</p>${dimensions.map(d => `<section class="dimension"><div class="dimension-top"><h3>${esc(list(app.catalog.RUBRIC).find(r => r.id === d.id)?.title || d.title || d.id)}</h3><span class="dimension-score">${d.score == null ? '待补材料' : `${esc(d.score)} / 4`}</span></div><p>${esc(d.reason || d.explanation || '')}</p>${d.improvement ? `<p><strong>下一步：</strong>${esc(d.improvement)}</p>` : ''}<div class="evidence-list">${list(d.evidenceIds).map((id,i) => `<a href="#/evidence/${encoded(id)}">查看依据 ${i+1}</a>`).join('')}</div></section>`).join('')}${list(report.recommendations || report.assessment?.recommendations).length ? `<section class="content-section" style="margin-top:30px"><h2>可以继续改进</h2>${bullets(report.recommendations || report.assessment?.recommendations)}</section>` : ''}${list(report.reviews).length ? `<section class="content-section"><h2>教师复核记录</h2>${list(report.reviews).map(r => `<div class="dimension"><p>${esc(r.notes)}</p><p class="small">${esc(date(r.createdAt))}</p>${Object.entries(r.scores || {}).map(([k,v]) => `<p class="small">${esc(list(app.catalog.RUBRIC).find(d => d.id === k)?.title || k)}：${esc(v ?? '待补材料')}</p>`).join('')}</div>`).join('')}</section>` : ''}</article>`;
}
export function learningNextStep(course) {
 if(app.ui)return app.ui.nextLearningStep(course,lessons());
 const state=course?.state || {};
 if(!state.pretest && !state.diagnosticSkipped) return {message:'可以先做前测，也可直接阅读微课。',label:'查看可选前测',path:'assessment/pre',optionalPre:true};
 const lesson=lessons().find(l=>!list(state.lessonIds).includes(l.id));
 if(lesson) return {message:'继续基础微课，把练习稿用到项目文档里。',label:'继续未完成微课',path:`lesson/${encoded(lesson.id)}`};
 const day=nextProjectDay(course?.completedDays);
 if(day) return {message:`继续第 ${day} 天的项目任务。`,label:`继续第 ${day} 天项目`,path:'workspace'};
 if(!state.posttest) return {message:'五天项目已完成，可以进行学习后测与复盘。',label:'完成后测',path:'assessment/post'};
 return {message:'回看报告与自己的判断，修订作品说明。',label:'查看学习报告',path:'learning/reports'};
}
function learningArchiveProfile(user) {
 const profile = user?.profile && typeof user.profile === 'object' ? user.profile : {};
 const name = String(user?.name || '学习者');
 const value = raw => raw == null || String(raw).trim() === '' ? '<span class="learning-archive__missing">尚未填写</span>' : esc(raw);
 const hours = profile.weeklyHours == null || String(profile.weeklyHours).trim() === '' ? '' : String(profile.weeklyHours) + ' 小时 / 周';
 const fields = [
  ['所学专业', profile.major],
  ['年级 / 学习阶段', profile.year],
  ['职业目标', profile.careerGoal || profile.goal],
  ['每周可投入时间', hours],
 ];
 const role = ({admin:'管理员',teacher:'教师',student:'学习者'})[user?.role] || '学习者';
 return `<section class="learning-archive__profile" aria-labelledby="learning-profile-title">
  <header class="learning-archive__profile-head">
   <div class="learning-archive__avatar" aria-hidden="true">${esc([...name][0] || '学')}</div>
   <div class="learning-archive__identity"><h2 id="learning-profile-title">${esc(name)}</h2><p>${value(user?.email)}</p></div>
   ${tag(role)}
  </header>
  <dl class="learning-archive__profile-grid">${fields.map(([label,raw]) => `<div><dt>${label}</dt><dd>${value(raw)}</dd></div>`).join('')}</dl>
  <div class="learning-archive__experience"><h3>已有经历与想补足的地方</h3><p>${value(profile.experience)}</p></div>
 </section>`;
}
function learningArchiveSummary({enrollmentCount, enrollment, days, lessonCount, totalLessons, reportCount}) {
 const metrics = [
  ['课程记录', enrollmentCount, '门'],
  ['校园助手任务', enrollment ? days.length + ' / 5' : '暂无', enrollment ? '天已完成' : '尚无记录'],
  ['微课真实阅读', enrollment ? lessonCount + ' / ' + totalLessons : '暂无', enrollment ? '篇' : '尚无记录'],
  ['学习报告', reportCount, '份'],
 ];
 return `<dl class="learning-archive__summary" aria-label="学习记录概况">${metrics.map(([label,value,unit]) => `<div><dt>${label}</dt><dd><strong>${esc(value)}</strong><span>${unit}</span></dd></div>`).join('')}</dl>`;
}
function learningArchiveShell({user, tab, tabs, content, summary}) {
 const selected = tabs.find(([id]) => id === tab);
 const title = selected?.[1] || '学习记录';
 return `<div class="container page learning-archive">
  <header class="learning-archive__heading">
   <div><h1>我的学习档案</h1><p>课程进度、项目材料与学习反馈，按真实记录归档。</p></div>
   ${link('编辑个人档案','profile','button-secondary button-small')}
  </header>
  <div class="learning-archive__layout">
   <aside class="learning-archive__rail" aria-label="学习档案导航">
    <p class="learning-archive__rail-title">记录分类</p>
    <div class="learning-tabs learning-archive__tabs" role="tablist" aria-label="学习档案分类">${tabs.map(([id,label]) => `<button type="button" class="learning-archive__tab" role="tab" aria-selected="${tab === id}" aria-controls="learning-panel" id="tab-${id}" tabindex="${tab === id ? '0' : '-1'}" data-action="learning-tab" data-tab="${id}"><span class="learning-archive__tab-mark" aria-hidden="true"></span><span>${label}</span></button>`).join('')}</div>
   </aside>
   <div class="learning-archive__main">
    ${learningArchiveProfile(user)}
    ${summary}
    <section id="learning-panel" class="learning-archive__panel" role="tabpanel" aria-labelledby="tab-${esc(tab)}" tabindex="0">
     <h2 class="learning-archive__panel-title">${esc(title)}</h2>
     ${content}
    </section>
   </div>
  </div>
 </div>`;
}
async function learningView(tab = 'overview') {
 if (!app.user) return authRequired('我的学习','learning'); const learning = await api('/learning');
 if (tab === 'history' && learning.newsLearning) learning.newsLearning = (await api('/export')).newsLearning;
 const enrollment = list(learning.enrollments).find(e => e.courseId === 'ai-pm'); const course = enrollment ? await loadCourse() : null;
 const days = completed(course?.completedDays); const nextStep = learningNextStep(course);
 const methodStatus = app.ui?.diagnosticRecommendations(lessons(),course?.state || {},app.journeyData?.LESSON_DIAGNOSTIC_MAP || {}) || lessons().map(lesson=>({status:list(course?.state?.lessonIds).includes(lesson.id)?'read':'unassessed'}));
 const lessonCount=methodStatus.filter(lesson=>lesson.status==='read').length,waivedCount=methodStatus.filter(lesson=>lesson.status==='mastered').length;
 const lessonAction=methodStatus.length && lessonCount+waivedCount===methodStatus.length?'按需回看微课':'学习微课';
 const tabs = [['overview','我的课程'],['documents','项目文档'],['reports','学习报告'],['assessments','前后测'],['export','导出'],['history','历史作品']];
 const overview = enrollment ? `<div class="learning-overview"><article class="enrollment"><img src="./assets/narrative/bg-desk-day.webp" alt="校园助手项目工作桌" width="140" height="175"><div>${tag((app.ui ? app.ui.courseComplete(course,lessons(),app.journeyData.LESSON_DIAGNOSTIC_MAP) : days.length === 5 && !!course?.state?.posttest) ? '课程已完成' : '正在学习')}<h2>${esc(courseTitle())}</h2><p>上次更新：${esc(date(course?.updatedAt || enrollment.updatedAt))}</p><div class="progress-caption"><span>项目已完成 ${days.length} / 5 天</span><span>微课真实阅读 ${lessonCount} / ${lessons().length}</span></div>${waivedCount?`<p class="lesson-waiver-summary">诊断已掌握 ${waivedCount} 项免读，可按需回看微课。</p>`:''}<div class="progress-track" role="progressbar" aria-label="五天项目进度" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${days.length}"><span style="width:${days.length*20}%"></span></div><div class="actions">${link(nextStep.label,nextStep.path,'button-primary button-small','arrow')}${link(lessonAction,`lesson/${encoded(lessons()[0]?.id || '')}`,'button-secondary button-small')}</div></div></article><aside class="learning-next"><h2>接下来可以做</h2><p>${esc(nextStep.message)}</p>${nextStep.optionalPre ? link('直接阅读微课',`lesson/${encoded(lessons()[0]?.id || '')}`,'button-quiet button-small') : ''}</aside></div>` : learning.newsLearning ? '' : empty('还没有加入课程','从 AI 产品经理的校园助手项目开始，学方法、做任务，保存自己的实践作品。',courseButton(courses().find(active)));
 let content;
 if (tab === 'overview') content = `${overview}<section class="learning-extras"><div><h2>新情境迁移练习</h2><p>把课程方法用到新任务，保存自己的判断并对照观察标准自检。</p>${link('进入可选练习','transfer','button-secondary button-small')}${link('能力自检','assessment','button-quiet button-small')}</div></section>${enrollment ? `<section class="content-section"><h2>项目提交记录</h2>${list(course?.submissions).length ? `<div class="document-list">${list(course.submissions).map(s => `<div class="document-row">${icon('check')}<div><h3>第 ${esc(s.day)} 天 · ${esc(list(app.catalog.PROJECT_BRIEF?.days).find(d => d.day === s.day)?.title || '项目任务')}</h3><p>${esc(date(s.createdAt))} · ${s.stale ? '文档已更新，需重新提交' : '已提交'}</p></div>${tag(s.stale ? '待更新' : '已保存',s.stale ? 'tag-warm' : '')}</div>`).join('')}</div>` : '<p>还没有项目提交记录。进入工作台，完成当前任务后再提交。</p>'}</section>` : ''}`;
 else if (tab === 'documents') { const names = Object.fromEntries(Object.entries(app.journeyData?.DOCUMENT_TEMPLATES || {brief:{title:'问题简报'},research:{title:'用户任务与资料研究'},prd:{title:'需求与取舍'},review:{title:'评估与修订'},retro:{title:'交接与复盘'}}).map(([key,value])=>[key,value.title])); const docs = Object.entries(course?.state?.docs || {}).filter(([,v]) => typeof v === 'string' && v.trim()); content = (docs.length || course?.state?.notes) ? `<div class="document-list">${docs.map(([key,value]) => `<article class="document-row">${icon('doc')}<div><h3>${esc(names[key] || key)}</h3><p>项目文档 · 已从账户读取</p></div>${link('去编辑',`workspace?day=${Object.keys(names).indexOf(key)+1}&view=docs&doc=${key}`,'button-secondary button-small')}<details><summary>阅读全文</summary><div class="document-content">${esc(value)}</div></details></article>`).join('')}</div>${course?.state?.notes ? `<section class="content-section" style="margin-top:30px"><h2>项目笔记与微课练习</h2><div class="document-content">${esc(course.state.notes)}</div></section>` : ''}` : learning.newsLearning ? '' : empty('还没有项目文档','在工作台保存问题简报、需求说明或复盘后，它们会显示在这里。',link('进入项目','workspace','button-primary','arrow')); }
 else if (tab === 'reports') { const reports = list(learning.reports); content = reports.length ? reports.map(reportView).join('<hr>') : reportView(course?.report); content = (app.ui?.reportJobMarkup(course?.reportJob,course?.report?.stale) || '') + content; content += `<div class="actions">${link('阅读与修订作品','portfolio','button-primary')}</div><div class="sidebar-note"><h3>换一个情境，再练一次</h3><p>用新任务检验课程方法，保存独立练习稿并自检。</p>${link('进入迁移练习','transfer','button-secondary button-small')}</div>`; }
 else if (tab === 'assessments') content = `<div class="comparison">${[['pre','学习前测','pretest'],['post','学习后测','posttest']].map(([phase,title,key]) => `<section><h2>${title}</h2>${course?.state?.[key] ? `<div class="result-score">${esc(scoreText(course.state[key]))}</div><p>${esc(date(course.state[key].createdAt))}</p>${link('回看答案与解释',`assessment/${phase}`,'button-secondary button-small')}` : `<p>${phase === 'pre' && course?.state?.diagnosticSkipped ? '已跳过前测（尚无测评记录）' : `尚未完成${phase === 'pre' ? '前测' : '后测'}。`}</p>${link(phase === 'pre' ? '进入前测' : '查看后测安排',`assessment/${phase}`,'button-secondary button-small')}`}</section>`).join('')}</div>`;
 else if (tab === 'export') content = `<section class="export-panel"><h2>把自己的学习记录带走</h2><p>下载当前账户的 JSON 档案，包含课程状态、文档、报告、运行记录、资讯助手提交版本与同事评审历史。内容来自服务器保存的最新记录。</p><button type="button" class="button button-primary" data-action="export">下载学习档案${icon('download')}</button></section>`;
 else if (tab === 'history') content = `${list(learning.artifacts).length ? `<div class="document-list">${list(learning.artifacts).map(a => `<article class="document-row">${icon('doc')}<div><h3>${esc(a.title)}</h3><p>${esc(a.sourceVersion)} · ${esc(date(a.createdAt))}</p></div>${tag('历史教学作品','tag-warm')}<details><summary>查看内容</summary><div class="document-content">${esc(text(a.content))}</div></details></article>`).join('')}</div>` : (learning.newsLearning ? '' : empty('还没有历史作品','可以将本人旧版体验中导出的内容，作为历史教学作品保存在账户中。'))}<section class="history-import"><h3>导入本人历史作品</h3><p class="small" style="margin-bottom:20px">历史作品单独归档，不计入当前课程进度。</p><form data-form="legacy">${field('title','作品标题','',{required:true,placeholder:'例如：我的校园助手历史项目'})}${field('sourceVersion','来源版本','v11',{required:true})}${field('content','作品内容','',{multiline:true,placeholder:'粘贴本人导出的作品文本。'})}<label class="option"><input type="checkbox" name="confirm" required><span>我确认这是本人的历史教学作品，并同意将内容保存到当前账户。</span></label><div class="form-error" data-form-error role="alert" hidden></div><button class="button button-secondary" type="submit">保存历史作品${icon('doc')}</button></form></section>`;
 else return notFound();
 if (learning.newsLearning) {
  if (tab === 'reports' && !enrollment && !list(learning.reports).length) content = '';
  content = renderNewsLearning(learning.newsLearning,{view:tab}) + content;
 }
 return learningArchiveShell({user:app.user,tab,tabs,content,summary:tab === 'overview' ? learningArchiveSummary({enrollmentCount:list(learning.enrollments).length,enrollment,days,lessonCount,totalLessons:lessons().length,reportCount:list(learning.reports).length || (course?.report ? 1 : 0)}) : ''});
}
function trainingView() {
 return page('项目实训','在连续任务中理解岗位，留下可以解释的工作过程。',`<nav class="secondary-nav" aria-label="项目实训二级导航"><a href="#/training" aria-current="page">项目实训</a><a href="#/cases">案例与作品示范</a></nav><section class="training-feature"><img src="./assets/narrative/bg-office-morning.webp" alt="资讯助手教学团队办公室" width="1672" height="941"><div>${tag('AI 产品经理')}<h2>AI 资讯助手 · 定时简报</h2><p>先试用真实资讯产品，再分析阅读习惯、比较方案、写 PRD，与 AI 同事评审并走查。设计从自然语言创建到集中管理的两期功能。</p><p class="small">连续教学项目 · 可分阶段完成 · 业务数据与团队为教学模拟</p><div class="actions">${link('认识产品与团队','news-training','button-primary','arrow')}${link('先补工作方法','courses','button-secondary')}</div></div></section><section class="training-feature"><img src="./assets/narrative/bg-meeting-day.webp" alt="校园助手教学项目会议空间" width="1672" height="941"><div>${tag('开放学习')}<h2>校园助手 · AI 产品经理</h2><p>四篇微课与五天连续任务：分析问题、研究用户、写需求、评审协作、评估与交接。</p><p class="small">原创教学情境 · 团队与业务资料为教学模拟</p><div class="actions">${link('查看实训安排','course/ai-pm','button-primary','arrow')}${link('进入校园助手','workspace','button-secondary')}</div></div></section>${publicCasesSection()}`);
}
function examsView() {
 return `<div class="container page"><div class="page-heading"><h1>招聘笔试</h1><p>按岗位与知识点练习，在限时试卷中检查方法与时间分配。</p></div><div id="exams-container" aria-label="招聘笔试模块"></div></div>`;
}
function transferFeedback(feedback) {
 if (!feedback) return '';
 return `<section class="sidebar-note"><h2>观察标准自检</h2><p>${esc(feedback.summary || '对照以下标准，回看自己的判断并继续修改。')}</p><p class="small">自检观察标准，不产生心理或职业适配分数。</p>${list(feedback.criteria).map(c=>`<div class="rubric-row"><strong>${esc(c.label)}</strong><p>${esc(c.description)}</p></div>`).join('')}</section>`;
}
async function transferView() {
 if (!app.user) return authRequired('新情境迁移练习','transfer');
 let data; try { data=await api('/courses/ai-pm/transfer'); } catch(error) { if(error.code==='NOT_ENROLLED') return page('新情境迁移练习','课程报名后，可随时做这项可选练习。',empty('先加入校园助手课程','先了解课程任务，再写下自己对新情境的判断。',courseButton(courses().find(active)))); throw error; }
 if(app.transferDraft===null || app.transferRevision===null) { app.transferRevision=data.revision; app.transferConflict=false; }
 const response=app.transferDraft ?? data.submission?.response ?? '';
 const task=data.task || {};
 return page(task.title || '新情境迁移练习','可选独立练习：将课程方法应用到新情境，保存后对照观察标准自检。',`<article class="transfer-card"><h2>新任务情境</h2><div class="transfer-scenario">${esc(task.scenario)}</div><p class="transfer-prompt">${esc(task.prompt)}</p><details class="sidebar-note"><summary>查看观察标准</summary>${list(task.criteria).map(c=>`<div class="rubric-row"><strong>${esc(c.label)}</strong><p>${esc(c.description)}</p></div>`).join('')}</details><form data-form="transfer"><label class="form-field"><span>你的独立判断</span><textarea name="response" minlength="80" maxlength="6000" required rows="10" aria-describedby="transfer-count" placeholder="依据情境写下自己的判断、依据和行动。">${esc(response)}</textarea><small id="transfer-count" class="form-hint">${response.length} / 6000 字</small></label><div id="transfer-conflict" class="form-error" ${app.transferConflict ? '' : 'hidden'}>${app.transferConflict ? '<p>重新读取并确认最新记录后保存。</p><button type="button" class="button button-secondary" data-action="reload-transfer">读取最新记录并保留输入</button>' : ''}</div><div class="form-error" data-form-error role="alert" hidden></div><div class="form-result" data-form-result role="status" hidden></div><div class="actions"><button type="submit" class="button button-primary">保存迁移练习${icon('check')}</button>${link('返回我的学习','learning','button-secondary')}</div><p class="small" id="transfer-saved-at" role="status">${data.submission ? `上次保存：${esc(date(data.submission.updatedAt || data.submission.createdAt))}` : '当前尚无已保存练习。'} · 点击保存后可刷新恢复。</p></form><div id="transfer-feedback">${transferFeedback(data.submission?.feedback)}</div></article>`,breadcrumb('迁移练习','我的学习','learning'));
}
async function workspaceView(query = new URLSearchParams()) {
 if (!app.user) return authRequired('项目实训',`workspace${query.size?'?'+query.toString():''}`);
 try { await loadCourse(); } catch (error) { if (error.code === 'NOT_ENROLLED') return page('加入校园助手项目','先了解产品与学习安排，再开始自己的实践。',empty('你还没有加入这门课','报名后，微课、测评与项目记录会一起保存在账户里。',courseButton(courses().find(active)))); throw error; }
 return `<div class="workspace-page">${breadcrumb('项目实训','我的学习','learning')}<div class="workspace-context"><div><h1>校园助手 · AI 产品经理项目</h1><p>沿着当前任务，查资料、做判断、留下作品。</p></div>${link('回看项目入场','project/ai-pm?replay=1','button-quiet button-small')}${link('学习记录','learning','button-secondary button-small')}</div><div id="workspace-container" class="workspace-container"><div class="initial-loading workspace-shell-loading" role="status"><span class="spinner" aria-hidden="true"></span>正在加载实训工作台…</div></div></div>`;
}
async function adminView() {
 if (!app.user) return authRequired('教学管理','admin'); if (!['teacher','admin'].includes(app.user.role)) return page('教学管理','',empty('当前账户没有教学管理权限','请使用获授权的教师或管理员账户。',link('返回我的学习','learning','button-primary')));
 const overview = await api('/admin/overview');
 const users = list(overview.users || overview.students || overview.learners); const reports = [...list(overview.reports),...users.flatMap(u => list(u.reports).map(r => ({...r,userName:u.name || u.email})))]; const classItems = list(overview.classes);
 return page('授权教学视图','查看当前账户获得授权的班级与学习报告。',`${classItems.length ? `<section class="content-section"><h2>授权班级</h2>${bullets(classItems.map(c => c.name || c.title || c.id))}</section>` : ''}${users.length ? `<section class="content-section"><h2>学习者</h2><div class="data-table-wrap"><table class="data-table"><thead><tr><th>学习者</th><th>邮箱</th><th>学习阶段</th></tr></thead><tbody>${users.map(u => `<tr><td>${esc(u.name || u.id)}</td><td>${esc(u.email)}</td><td>${esc(u.profile?.year || '未填写')}</td></tr>`).join('')}</tbody></table></div></section>` : empty('当前没有可查看的学习者','授权班级中暂无学习记录，或当前账户尚未分配班级。')}${reports.length ? `<section class="content-section"><h2>可复核报告</h2>${reports.map(r => `<details class="dimension"><summary>${esc(r.title || r.userName || r.id)}</summary>${reportView(r)}<form data-form="review" data-report="${esc(r.id)}"><div class="form-grid">${list(app.catalog.RUBRIC).map(d => `<label class="form-field"><span>${esc(d.title)}</span><select name="${esc(d.id)}" ${r.stale || !list(r.dimensions).find(item => item.id === d.id)?.evidenceIds?.length ? 'disabled' : ''}><option value="">待补材料</option>${[0,1,2,3,4].map(n => `<option value="${n}">${n} / 4</option>`).join('')}</select></label>`).join('')}</div>${field('notes','复核意见','',{multiline:true})}<div class="form-error" data-form-error role="alert" hidden></div><button class="button button-primary" type="submit" ${r.stale ? 'disabled' : ''}>保存复核记录</button></form></details>`).join('')}</section>` : ''}<section class="content-section" style="margin-top:32px"><h2>后续建设计划</h2><p>可视化课程发布、班级排课与统一运营管理尚未开放。学生端教学目录目前随平台版本更新。</p></section>`);
}
function infoView(route) {
 const pages = {
 about:['关于职场前传',`<p>职场前传是一套面向大学生的 AI 职前教育平台。通过职业介绍、概念微课与连续项目，帮助学习者了解岗位的实际工作，并积累可以解释的实践作品。</p><h2>现在从哪里开始</h2><p>登录后从岗位列表或知识学习目录开始。当前开放 AI 产品经理的资讯助手与校园助手教学项目。其他职业可浏览岗位职责与学习方向，课程任务逐步建设。</p><h2>怎样学习</h2><p>想探索职业，可以先认识岗位、做短体验并记录兴趣；想提升技能，可以选择基础诊断，再按知识点补课或直接进入项目。五天项目后，通过后测和作品反馈回看判断。</p><h2>教学情境</h2><p>项目中的团队、人物与校园资料为教学模拟；自己的作品、账户记录及模型运行状态按实际完成情况保存。</p><p><a href="#/course/ai-pm">查看开放课程</a></p>`],
 help:['学习帮助',`<details open><summary>第一次来，应该从哪里开始？</summary><p>先阅读平台介绍，登录后看三步简短导览。了解职业从岗位列表开始；提升能力从知识目录开始，再按需要做诊断、读微课或加入项目。</p></details><details><summary>哪些页面需要登录？</summary><p>平台介绍、学习帮助、隐私与联系页公开。岗位介绍、知识微课、项目和我的学习在登录后访问；完成或跳过首次导览后，下一次会直接回到学习目标。</p></details><details><summary>为什么有些课程不能开始？</summary><p>当前开放 AI 产品经理课程。开发中和规划中的课程可查看方向，任务完整后才会开放学习。</p></details><details><summary>保存失败或提示版本冲突怎么办？</summary><p>保存状态会显示在编辑页面。失败时保留文字并重试。遇到版本冲突，请查看最新记录再合并；离开工作台时，平台会等待保存完成。</p></details><details><summary>模型运行不可用，还能学习吗？</summary><p>可以继续阅读微课、查看案例。运行实验需要模型服务；错误会明确反馈，恢复后再执行。</p></details><details><summary>在哪里查看自己的文档和报告？</summary><p>我的学习提供课程进度、项目文档、前后测、报告、历史作品和 JSON 导出。没有完成的内容会显示为空。</p></details><details><summary>如何导入以前做过的作品？</summary><p>在我的学习的历史作品页粘贴本人导出的内容，确认后保存。历史作品单独归档，不计入本课程进度。</p></details><p>${app.user?'<a href="#/onboarding?next=home">重看平台导览</a> · ':''}<a href="#/learning">进入我的学习</a> · <a href="#/contact">反馈问题</a></p>`],
 privacy:['隐私与数据',`<p>平台保存账户身份、你填写的学习档案、课程进度、工作文档、测评记录、对话与运行记录。它们用于恢复学习过程和形成教学反馈。</p><h2>账户与访问</h2><p>邮箱密码是默认登录方式，ChatGPT按当前服务配置作为可选入口。注册时需要主动同意本说明。浏览器前台不会将密码写入本地存储。个人数据由服务端根据账户权限读取。</p><h2>旧版本机草稿</h2><p>旧版岗位短体验或样例练习可能在本机留有草稿。登录后，只有主动确认导入，才会保存到当前账户；已有账户作品会保留。新版学习入口统一在登录后使用。</p><h2>填写什么</h2><p>档案包括专业、年级、职业目标、经历与每周投入时间。课程使用脱敏教学校园资料；请在文档和对话中避免填写身份证件、验证码、真实校园账户密码或他人的个人信息。</p><h2>模型处理</h2><p>Agent 运行与角色对话会将本次任务、相关课程资料和必要上下文发送到服务端配置的模型服务。运行记录展示输出、工具调用与结果摘要。</p><h2>导出与管理</h2><p>在我的学习可导出本人学习档案。退出登录可结束当前账户会话。账户删除的自助功能尚未开放；如需处理数据，请通过本站分享者或课程负责人联系维护者。</p><p><a href="#/learning/export">导出学习档案</a> · <a href="#/contact">联系与反馈</a></p>`],
 contact:['联系与反馈',`<p>如遇到学习、保存或访问问题，请通过分享本站的项目维护者、课程教师或已有课程沟通渠道反馈。目前没有公开客服邮箱。</p><h2>反馈时提供什么</h2><p>说明出现问题的页面、操作步骤、发生时间，以及页面显示的错误提示。可以附上已脱敏截图；请隐藏账号、个人资料和敏感内容。</p><h2>生成一份可复制的反馈说明</h2><form data-form="feedback">${field('issue','问题与复现步骤','',{multiline:true,placeholder:'在哪个页面，做了什么，期待什么，实际发生什么？'})}<button class="button button-secondary" type="submit">整理反馈说明</button><div class="form-result" data-form-result role="status" hidden></div></form><p class="small">此页面整理反馈文本，请复制后通过已有沟通渠道发送。</p>`]
 }; const item=pages[route]; return item ? `<article class="container info-page"><h1>${item[0]}</h1>${item[1]}</article>` : notFound();
}
function notFound() { return `<div class="container not-found"><h1>这个页面暂未找到</h1><p>可以回到课程目录，继续了解或学习。</p>${link('返回课程目录','courses','button-primary','arrow')}</div>`; }
async function renderRoute() {
 if(app.route==='welcome' && !app.sessionPending && !app.sessionError && scrollWelcomeAnchor())return;
 let desired = parseRoute();
 if (app.exams) { try { await app.exams.destroy(); app.exams = null; } catch (error) { history.replaceState(null,'',`#/${app.route}`); notify(`答题尚未保存：${error.message}。请重试保存后离开。`,'error'); return; } }
 if (app.workspace) {
  try { await app.workspace.destroy(); app.workspace = null; app.course = null; }
  catch (error) { history.replaceState(null,'',`#/${app.route}`); notify(`离开前保存失败：${error.message}。请保留当前页面并重试。`,'error'); return; }
 }
 const decision=entryDecision({route:desired,user:app.user,session:app.sessionPending?'pending':app.sessionError?'error':'ready'});
 app.surface=decision.surface;
 if(decision.hold) {
  updateHeader();const main=$('#main-content');
  main.innerHTML=app.sessionError?page('暂时无法确认登录状态','原学习目标已保留。恢复连接后继续。',empty('请重试账户连接',app.sessionError,retryButton,true)):'<div class="container initial-loading" role="status"><span class="spinner" aria-hidden="true"></span>正在确认登录状态…</div>';
  return;
 }
 desired=decision.route;if(desired!==parseRoute())history.replaceState(null,'',`#/${desired}`);
 if(!desired.startsWith('onboarding'))app.onboardingError='';
 if(desired.startsWith('project/') && desired!==app.route)app.sceneIndex=0;
 app.route = desired; app.menu=false; $('#primary-nav').classList.remove('open'); $('#nav-toggle').setAttribute('aria-expanded','false'); $('#nav-toggle').setAttribute('aria-label','展开导航'); updateHeader();
 const queryAt=desired.indexOf('?'); const pathname=queryAt<0?desired:desired.slice(0,queryAt),search=queryAt<0?'':desired.slice(queryAt+1); const [route,id] = pathname.split('/'); const query = new URLSearchParams(search);
 const main = $('#main-content'); main.setAttribute('aria-busy','true'); main.innerHTML = '<div class="container initial-loading" role="status"><span class="spinner" aria-hidden="true"></span>正在加载页面…</div>';
 let html;
 try {
  if(route==='news-training'){location.assign('/platform-news.html');return;}
  if (route === 'welcome') html=renderWelcome({user:app.user});
  else if (route === 'onboarding') {app.onboardingStep=/^[0-2]$/.test(query.get('step') || '')?Number(query.get('step')):0;html=renderOnboarding({user:app.user,step:app.onboardingStep,next:safeNext(query.get('next'))})+`<div class="container form-error" data-onboarding-error role="alert" ${app.onboardingError?'':'hidden'}>${esc(app.onboardingError)}</div>`;}
  else if (route === 'home') html=await homeView(); else if (route === 'careers') html=careersView(query.get('category') || ''); else if (route === 'career') html=careerView(decodeURIComponent(id || '')); else if (route === 'courses') html=coursesView(query.get('filter') || ''); else if (route === 'course') html=courseView(decodeURIComponent(id || '')); else if (route === 'cases') html=casesView(); else if (route === 'case') html=caseView(decodeURIComponent(id || '')); else if (route === 'login' || route === 'register') html=loginView(route === 'register',query); else if (route === 'profile') html=await profileView(query); else if (route === 'assessment') html=await assessmentView(id); else if (route === 'lesson') html=await lessonView(decodeURIComponent(id || '')); else if (route === 'learning') html=await learningView(id); else if (route === 'training') html=trainingView(); else if (route === 'exams') html=examsView(); else if (route === 'transfer') html=await transferView(); else if (route === 'explore') html=id==='ai-pm'?await explorationView(query):notFound(); else if (route === 'improve') html=id==='ai-pm'?await improvementView():notFound(); else if (route === 'project') html=id==='ai-pm'?await projectView(query):notFound(); else if (route === 'portfolio') html=await portfolioView(); else if (route === 'evidence') html=await evidenceView(decodeURIComponent(id || '')); else if (route === 'workspace') html=await workspaceView(query); else if (route === 'admin') html=await adminView(); else if (route === 'report') html=await learningView('reports'); else html=infoView(route);
  main.innerHTML=(app.user && app.surface==='app' && hasGuestSampleDraft() && !(route === 'exams' && id === 'samples') ? guestImportNotice() : '')+html;
  if (route === 'exams') app.exams=await mountExams($('#exams-container'),{api,notify,navigate,user:app.user,route:id || '',query,catalog:app.catalog});
  if (route === 'workspace' && $('#workspace-container')) {
   try { const module = await import('./platform-workspace.js'); app.workspace = await module.mountWorkspace($('#workspace-container'), {api,notify,navigate,user:app.user,courseId:'ai-pm',...(app.ui?.workspaceTarget(query,nextProjectDay(app.course?.completedDays) || 5) || {})}); }
   catch (error) { $('#workspace-container').innerHTML=empty('工作台暂时无法加载',error.message,retryButton,true); }
  }
 } catch (error) { if(error.status===401){app.surface='auth';updateHeader();main.innerHTML=authRequired('登录后继续',desired);}else main.innerHTML=serviceFailure(route === 'admin' ? '教学管理' : '学习记录',error); }
 finally { main.removeAttribute('aria-busy'); }
 $('#site-footer').hidden = route === 'workspace'; document.title=`${({welcome:'在实习之前，了解岗位、练习工作',onboarding:'平台导览',home:'学习首页',careers:'职业探索',career:'职业详情',explore:'岗位短体验',improve:'能力准备',project:'项目入场',courses:'知识学习',course:'课程安排',cases:'教学案例',case:'案例示范',lesson:'基础微课',learning:'我的学习',portfolio:'我的作品',evidence:'工作依据',workspace:'项目实训',assessment:'学习能力自检',training:'项目实训',exams:'招聘笔试',transfer:'新情境迁移练习',profile:'账户与学习档案',login:'登录',register:'学习账户',admin:'教学管理',about:'关于平台',help:'学习帮助',privacy:'隐私与数据',contact:'联系与反馈'})[route] || '学习平台'} · 职场前传`;
 if(route==='welcome' && scrollWelcomeAnchor())return;
 window.scrollTo({top:0,behavior:'instant'}); const focus=$('h1',main)||main; if (focus !== main) focus.setAttribute('tabindex','-1'); focus.focus({preventScroll:true});
}
async function busy(element, action, label = '处理中…') { if(element.disabled || element.getAttribute?.('aria-busy')==='true')return;const old = element.innerHTML; const disabled = element.disabled; element.disabled=true; element.setAttribute('aria-busy','true'); element.innerHTML=`<span class="spinner" aria-hidden="true"></span>${esc(label)}`; try { return await action(); } finally { if (element.isConnected) { element.innerHTML=old; element.disabled=disabled; element.removeAttribute('aria-busy'); } } }
const formNoticeOperation = form => `form:${form.dataset.form}:${form.dataset.lesson || form.dataset.phase || form.dataset.mode || form.dataset.report || ''}`;
function formError(form,error) { const node=$('[data-form-error]',form); if (node) { node.textContent=error.message || String(error); node.hidden=false; node.focus?.(); } if(form.dataset.form==='exploration-chat')formResult(form,app.explorationChatSaved?'追问稿已保存，暂未收到小雨回复。请稍后重试。':'文字仍在当前页面，尚未发送。请先重试保存。'); notify(error,'error',formNoticeOperation(form)); }
function formResult(form,message) { const node=$('[data-form-result]',form); if (node) { node.textContent=message; node.hidden=false; } }
async function refreshService() {
 app.serviceError=''; app.sessionError='';app.sessionPending=true;updateHeader();
 const result = await Promise.allSettled([api('/status'),api('/session'),api('/auth/options')]);
 if (result[2].status === 'fulfilled') { app.authOptions=result[2].value; app.authOptionsError=''; } else { app.authOptions=null; app.authOptionsError=result[2].reason.message; }
 if (result[0].status === 'fulfilled') app.status=result[0].value; else app.serviceError=result[0].reason.message;
 if (result[1].status === 'rejected') app.sessionError=result[1].reason.message;
 app.sessionPending=false;
 if (app.catalogError) try { app.catalog=await import('./platform-catalog.js'); app.catalogError=''; } catch (error) { app.catalogError=error.message; }
 if (app.journeyError) try { app.ui=await import('./platform-journey-ui.js'); app.journeyData=await import('./platform-journey.js'); app.journeyError=''; } catch(error) { app.journeyError=error.message; }
 updateService();
}
function repaintScene() {
 const scene=$('#project-scene'); if(!scene)return;
 scene.innerHTML=app.ui.sceneMarkup(app.ui.sceneFrames(app.journeyData.PROJECT_SCENES.introduction),app.sceneIndex);
 $('.scene-line',scene)?.focus({preventScroll:true});
}
async function previewActivity(id) {
 const form=$(`[data-form="lesson-activity"][data-lesson="${id}"]`);if(!form)return;
 const lesson=lessons().find(l=>l.id===id),drafts=Object.fromEntries(new FormData(form));app.activityDrafts.set(id,drafts);
 if(!app.user) { navigate(`login?next=${encoded(`lesson/${id}`)}`);return; }
 const record=await ensureCourse(),saved=record.state?.journey?.activities?.[id],snapshot=app.activitySnapshots.get(id);
 if(JSON.stringify(saved ?? null)!==JSON.stringify(snapshot ?? null)) {
  $('[data-activity-preview]',form).innerHTML=`<div class="form-error"><p>账户练习已更新。当前输入仍保留，请与以下已保存稿比较。</p><div class="document-content">${esc(text(saved))}</div><button class="button button-secondary" type="button" data-action="accept-activity-latest" data-lesson="${esc(id)}">已比较，使用当前输入继续</button></div>`;return;
 }
 const docKey=lesson.activity?.docKey || lesson.activity?.targetDoc || lesson.activity?.documentKey || lesson.practice?.documentKey || app.ui.activityDocument(id);
 const expectedDocument=record.state?.docs?.[docKey] || '';
 const options={lessonId:id,...drafts,expectedActivity:saved,docKey,title:lesson.title,merge:true,expectedDocument};
 const patch=app.ui.activityPatch(record,options);app.activityPreviews.set(id,{options,revision:record.revision});
 $('[data-activity-preview]',form).innerHTML=`<section class="activity-merge"><h3>确认追加到${esc(app.journeyData.DOCUMENT_TEMPLATES[docKey]?.title || '文档')}</h3><details><summary>查看当前文档</summary><div class="document-content">${esc(expectedDocument || '当前文档为空。')}</div></details><h4>追加内容</h4><div class="document-content">${esc(patch.docs[docKey].slice(expectedDocument.length))}</div><label class="option"><input type="checkbox" data-merge-consent><span>我已核对原文，确认追加这份工作材料。</span></label><button class="button button-primary" type="button" data-action="merge-activity" data-lesson="${esc(id)}" disabled>确认并合并文档</button></section>`;
}
document.addEventListener('click', async event => {
 if (event.target.closest('.skip-link')) { event.preventDefault(); $('#main-content').focus({preventScroll:true}); $('#main-content').scrollIntoView(); return; }
 const introAnchor=event.target.closest('a[href^="#v15-"]');
 if(introAnchor){if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button>0)return;event.preventDefault();const hash=introAnchor.getAttribute('href');history.pushState(null,'',hash);scrollWelcomeAnchor(hash);return;}
 if(app.explorationImportBusy && event.target.closest('[data-exploration-area]')){event.preventDefault();return;}
 const button=event.target.closest('[data-action]'); if (!button || button.disabled || button.closest('#workspace-container') || button.closest('#exams-container')) return;
 try {
  const action=button.dataset.action;
  if (action === 'reload' || action === 'retry-service') { await busy(button,refreshService); await queueRender(); }
  else if(action==='onboard-next' || action==='onboard-back') {if(app.onboardingBusy)return;const step=Math.min(2,Math.max(0,app.onboardingStep+(action==='onboard-next'?1:-1))),next=safeNext(new URLSearchParams(app.route.split('?').slice(1).join('?')).get('next'));navigate(`onboarding?next=${encoded(next)}&step=${step}`);}
  else if(action==='onboard-finish' || action==='onboard-skip') await busy(button,()=>finishOnboarding(action==='onboard-finish'?button.dataset.destination:undefined),'正在保存导览状态…');
  else if(action==='start-course') {if(app.enrollmentBusy)return;const generation=app.sessionGeneration;app.enrollmentBusy=true;try{await busy(button,async()=>{await enrollForAction();navigate(safeNext(button.dataset.next));},'正在建立课程记录…');}finally{if(generation===app.sessionGeneration)app.enrollmentBusy=false;}}
  else if (action === 'career-filter') navigate(button.dataset.filter ? `careers?category=${encoded(button.dataset.filter)}` : 'careers');
  else if (action === 'course-filter') navigate(button.dataset.filter ? `courses?filter=${encoded(button.dataset.filter)}` : 'courses');
  else if (action === 'learning-tab') navigate(`learning/${button.dataset.tab}`);
  else if (action === 'enroll') navigate('improve/ai-pm');
  else if (action === 'scene-prev') { app.sceneIndex=Math.max(0,app.sceneIndex-1);repaintScene(); }
  else if (action === 'scene-replay') { app.sceneIndex=0;repaintScene(); }
  else if (action === 'scene-next') { const frames=app.ui.sceneFrames(app.journeyData.PROJECT_SCENES.introduction);if(app.sceneIndex<frames.length-1) { app.sceneIndex++;repaintScene(); } else await busy(button,enterProject,'正在保存进入位置…'); }
  else if (action === 'scene-skip') await busy(button,enterProject,'正在进入任务…');
  else if (action === 'exploration-step') { const form=$('[data-form="exploration"],[data-form="exploration-chat"]');if(form)app.explorationDraft={...app.explorationDraft,...Object.fromEntries(new FormData(form))};app.explorationStep=Math.min(3,Math.max(0,Number(button.dataset.step)||0));navigate(`explore/ai-pm?step=${app.explorationStep}`);$('[data-form="exploration"] textarea,[data-form="exploration-chat"] textarea')?.focus({preventScroll:true}); }
  else if (action === 'trace-prev' || action === 'trace-next') { app.traceIndex=Math.min(app.journeyData.EXPLORATION_TASK.exampleTrace.length-1,Math.max(0,app.traceIndex+(action==='trace-next'?1:-1)));await queueRender(); }
  else if (action === 'preview-activity') await busy(button,()=>previewActivity(button.dataset.lesson),'读取合并预览…');
  else if (action === 'accept-activity-latest') { const id=button.dataset.lesson,record=await loadCourse();app.activitySnapshots.set(id,record.state?.journey?.activities?.[id]);await previewActivity(id); }
  else if (action === 'merge-activity') await busy(button,async()=>{
   const id=button.dataset.lesson,preview=app.activityPreviews.get(id),form=button.closest('form');
   if(!preview || !$('[data-merge-consent]',form)?.checked)throw new Error('请先核对合并预览并主动确认。');
   const current=Object.fromEntries(new FormData(form));if(current.draft!==preview.options.draft || current.revised!==preview.options.revised)throw new Error('练习文字已修改，请重新查看合并预览。');
   await journeyWriter().write(record=>app.ui.activityPatch(record,preview.options));app.activityDrafts.delete(id);app.activitySnapshots.set(id,app.course.state?.journey?.activities?.[id]);app.activityPreviews.delete(id);notify('工作材料已追加到文档，原文已保留。');await queueRender();
  },'正在合并文档…');
  else if (action === 'retry-report') await busy(button,async()=>{ const record=await loadCourse();app.course=await api('/courses/ai-pm/report/retry',{method:'POST',body:{revision:record.revision}});notify(app.course.reportJob?.status==='failed'?'作品已保存，反馈暂未生成，可稍后重试。':'学习反馈状态已更新。');await queueRender(); },'正在生成反馈…');
  else if (action === 'complete-lesson') await busy(button,async () => { const saved = await saveLesson(button.dataset.lesson); if (saved) { notify('本篇完成状态已保存。'); await queueRender(); } });
  else if (action === 'skip-diagnostic') await busy(button,async () => { const result=await api('/courses/ai-pm/diagnostic/skip',{method:'POST',body:{}}); app.course={...app.course,...result}; app.assessmentDrafts.delete('pre'); notify('已跳过诊断，可以先进入项目，按需补方法。'); navigate('project/ai-pm'); });
  else if (action === 'reload-transfer') await busy(button,async () => { const latest=await api('/courses/ai-pm/transfer'); app.transferRevision=latest.revision; app.transferConflict=false; const panel=$('#transfer-conflict'); if(panel) { panel.innerHTML=`<h3>已读取最新账户记录</h3><p>以下是另一页面保存的练习，请与当前输入比较；你的输入仍保留。</p><div class="document-content">${esc(latest.submission?.response || '暂无已保存内容')}</div><p>确认合并到当前输入后，点击保存。</p>`; } });
  else if (action === 'password') { const input=$('input',button.parentElement); const show=input.type === 'password'; input.type=show ? 'text' : 'password'; button.textContent=show ? '隐藏' : '显示'; button.setAttribute('aria-label',show ? '隐藏密码' : '显示密码'); button.setAttribute('aria-pressed',String(show)); }
  else if (action === 'logout') await busy(button,async () => { await api('/auth/logout',{method:'POST'}); resetUserCaches(true); app.user=null; app.csrfToken=''; app.course=null; app.lessonDrafts.clear(); app.assessmentDrafts.clear(); app.pendingLesson=null; app.transferDraft=null; app.transferRevision=null; app.transferConflict=false;app.explorationDraft=null;app.explorationSnapshot=null;app.explorationDirty=false;app.activityDrafts.clear();app.activitySnapshots.clear();app.activityPreviews.clear();app.portfolioDraft=null;app.portfolioDirty=false; await refreshService(); notify('已退出当前学习账户。'); navigate('welcome'); });
  else if (action === 'export') await busy(button,async () => { const data=await api('/export'); const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}); const url=URL.createObjectURL(blob); const anchor=document.createElement('a'); anchor.href=url; anchor.download=`职场前传_学习档案_${new Date().toISOString().slice(0,10)}.json`; document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url),1000); notify('学习档案已准备下载。'); });
 } catch (error) { if (button.dataset.action === 'complete-lesson') { const status=$('#lesson-save-status'); if (status) { status.textContent=`保存失败：${error.message}`; status.classList.add('error'); } } notify(error.message,'error'); }
});
const submittingForms=new WeakSet();
document.addEventListener('submit',async event => {
 const form=event.target.closest('[data-form]'); if (!form || form.closest('#workspace-container') || form.closest('#exams-container')) return; event.preventDefault(); const button=$('button[type="submit"]',form); const values=new FormData(form); const oldError=$('[data-form-error]',form); if (oldError) oldError.hidden=true;
 if(app.explorationImportBusy && ['exploration','exploration-chat','import-exploration'].includes(form.dataset.form))return;
 if(submittingForms.has(form))return;submittingForms.add(form);
 try { await busy(button,async () => {
  const kind=form.dataset.form;
  if(kind==='exploration') {
   const draft={...app.explorationDraft,...Object.fromEntries(values)};app.explorationDraft=draft;app.explorationDirty=true;
   if(!Object.values(draft).some(v=>v.trim()))throw new Error('先记录一个观察或问题，再保存这次探索。');
   if(!app.user) { app.ui.saveGuestExploration(draft);app.explorationDirty=false;formResult(form,'已在本标签页暂存。登录后可确认导入。');return; }
   await persistExploration(draft);formResult(form,'探索已保存。可以继续追问，也可选择技能提升。');
  }
  else if(kind==='exploration-chat') {
   await sendExplorationQuestion(String(values.get('question') || ''),()=>formResult(form,'追问稿已保存，小雨正在回复…'));if(app.route.startsWith('explore/'))await queueRender();
  }
  else if(kind==='import-exploration') {
   if(!values.get('confirm'))throw new Error('请主动确认导入这份访客探索稿。');
   await importGuestExploration();
  }
  else if(kind==='lesson-activity') {
   const id=form.dataset.lesson,draft=Object.fromEntries(values);app.activityDrafts.set(id,draft);
   if(!app.user) { navigate(`login?next=${encoded(`lesson/${id}`)}`);return; }
   await enrollForAction();await journeyWriter().write(record=>app.ui.activityPatch(record,{lessonId:id,...draft,expectedActivity:app.activitySnapshots.get(id)}));app.activitySnapshots.set(id,app.course.state?.journey?.activities?.[id]);app.activityDrafts.delete(id);app.activityPreviews.delete(id);notify('原稿与修订已保存。');await queueRender();
  }
  else if(kind==='portfolio') {
   const draft=String(values.get('portfolio') || '');app.portfolioDraft=draft;app.portfolioDirty=true;
   await journeyWriter().write(record=>{
    if((record.state?.journey?.portfolio || '')!==app.portfolioSnapshot)throw new Error('作品陈述在其他页面更新了。你的文字仍保留，请重新读取后比较。');
    return {journey:{...record.state?.journey,portfolio:draft}};
   });app.portfolioSnapshot=draft;app.portfolioDirty=false;formResult(form,'作品陈述已保存，可继续阅读下方工作材料。');
  }
  else if (kind === 'auth') { const body={email:String(values.get('email')).trim(),password:String(values.get('password'))}; if (form.dataset.mode === 'register') { if(!values.get('consent')) throw new Error('请阅读并主动同意隐私与数据说明。'); body.name=String(values.get('name')).trim(); body.consent=true; } await api(`/auth/${form.dataset.mode}`,{method:'POST',body}); form.reset(); notify('登录成功，学习记录已连接。'); const next=entryDecision({route:`login?next=${encoded(safeNext(form.dataset.next))}`,user:app.user,session:'ready'}); navigate(next.route); }
  else if (kind === 'bind-email' || kind === 'bind-chatgpt') { if(!values.get('consent')) throw new Error('请主动确认身份绑定与隐私说明。'); const body={password:String(values.get('password')),consent:true}; if(kind==='bind-email') { body.email=String(values.get('email')).trim(); if(values.get('currentPassword')) body.currentPassword=String(values.get('currentPassword')); } try { await api(kind==='bind-email'?'/auth/bind/email':'/auth/bind/chatgpt',{method:'POST',body}); form.reset(); notify('登录身份已绑定到当前学习账户。'); await queueRender(); } catch(error) { if(error.code==='SITE_IDENTITY_REQUIRED') { const path=safeServerPath(error.details?.signInPath || app.authOptions?.signInPath); const node=$('[data-bind-verification]',form); if(path && node) { const url=new URL(path,location.origin); url.searchParams.set('return_to','/platform.html#/profile'); node.innerHTML=`<p class="small">请先验证 ChatGPT 身份，再返回此页用当前邮箱密码确认绑定。</p><a class="button button-secondary" href="${esc(url.pathname+url.search)}" target="_top">验证 ChatGPT 身份</a>`; } } throw error; } }
  else if (kind === 'transfer') { const response=String(values.get('response') || '').trim(); app.transferDraft=response; if(response.length<80 || response.length>6000) throw new Error('请写下 80 至 6000 字的独立判断。'); if(app.transferConflict) throw new Error('请先重新读取并确认最新记录，再保存当前输入。'); try { const data=await api('/courses/ai-pm/transfer',{method:'POST',body:{response,revision:app.transferRevision}}); app.transferRevision=data.revision; app.transferDraft=null; formResult(form,'迁移练习已保存到当前账户。以下观察标准供你自检。'); const savedAt=$('#transfer-saved-at'); if(savedAt) savedAt.textContent=`上次保存：${date(data.submission?.updatedAt || data.submission?.createdAt)} · 已保存到账户，可刷新恢复。`; const feedback=$('#transfer-feedback'); if(feedback) feedback.innerHTML=transferFeedback(data.submission?.feedback); } catch(error) { if(error.status===409) { app.transferConflict=true; const panel=$('#transfer-conflict'); panel.hidden=false; panel.innerHTML='<h3>另一页面更新了练习</h3><p>你的输入已保留。重新读取最新内容，比较并确认后再保存。</p><button type="button" class="button button-secondary" data-action="reload-transfer">读取最新记录并保留输入</button>'; } throw error; } }
  else if (kind === 'profile') { const body={name:String(values.get('name')).trim(),major:String(values.get('major')).trim(),year:String(values.get('year')).trim(),careerGoal:String(values.get('careerGoal')).trim(),experience:String(values.get('experience')).trim()}; const weeklyRaw=String(values.get('weeklyHours') ?? '').trim(); if (weeklyRaw !== '') { const weeklyHours=Number(weeklyRaw); if (!Number.isFinite(weeklyHours) || weeklyHours < 0 || weeklyHours > 168) throw new Error('每周学习时间请填写 0 至 168 的数字，或留空。'); body.weeklyHours=weeklyHours; } const data=await api('/profile',{method:'PATCH',body}); app.user=data.user; updateHeader(); formResult(form,'学习档案已保存，可以继续探索或项目。'); notify('学习档案已保存。'); if (!$('[data-profile-next]',form) && (!form.dataset.next || form.dataset.next === 'learning')) { const next=document.createElement('div'); next.dataset.profileNext=''; next.className='actions'; next.style.marginTop='20px'; next.innerHTML=link('选择学习起点','improve/ai-pm','button-secondary','arrow'); form.append(next); } }
  else if (kind === 'diagnostic') { const phase=form.dataset.phase; const answers=Object.fromEntries(values); app.assessmentDrafts.set(phase,answers); const result=await api('/courses/ai-pm/diagnostic',{method:'POST',body:{phase,answers}}); app.assessmentDrafts.delete(phase); app.course={...app.course,state:result.state,revision:result.revision}; notify('测评已提交，记录已保存。'); await queueRender(); }
  else if (kind === 'lesson-check') { const lesson=lessons().find(l => l.id === form.dataset.lesson); const correct=values.get('answer') === lesson.check.answer; formResult(form,`${correct ? '这个判断抓住了重点。' : '再比较一下判断依据。'} ${lesson.check.explanation}`); }
  else if (kind === 'lesson-practice') { const draft=String(values.get('draft')).trim(); app.lessonDrafts.set(form.dataset.lesson,draft); const saved=await saveLesson(form.dataset.lesson,draft); if (saved) { formResult(form,`练习稿已保存到项目笔记。${lessons().find(l => l.id === form.dataset.lesson)?.practice?.review || ''}`); notify('练习稿已保存到项目笔记。'); } }
  else if (kind === 'legacy') { if (!values.get('confirm')) throw new Error('请确认本人历史作品后再导入。'); if (!String(values.get('content') || '').trim()) throw new Error('请粘贴需要保存的作品内容。'); await api('/imports/legacy',{method:'POST',body:{title:String(values.get('title')).trim(),content:String(values.get('content')),sourceVersion:String(values.get('sourceVersion')).trim()}}); notify('历史教学作品已保存。'); await queueRender(); }
  else if (kind === 'review') { const scores=Object.fromEntries(list(app.catalog.RUBRIC).map(d => [d.id,values.get(d.id) == null || values.get(d.id) === '' ? null : Number(values.get(d.id))])); await api('/admin/reviews',{method:'POST',body:{reportId:form.dataset.report,scores,notes:String(values.get('notes'))}}); notify('复核记录已保存。'); await queueRender(); }
  else if (kind === 'feedback') { const issue=String(values.get('issue') || '').trim(); if (!issue) throw new Error('请先说明遇到的问题。'); formResult(form,`职场前传问题反馈\n页面：${location.pathname}#/contact\n时间：${new Date().toLocaleString('zh-CN')}\n问题与步骤：\n${issue}\n\n请复制此说明，通过已有沟通渠道发送给维护者。`); }
 }, form.dataset.form === 'diagnostic' && form.dataset.phase === 'post' ? '正在保存答案并准备学习反馈…' : '处理中…');clearNotificationErrors(formNoticeOperation(form)); } catch (error) { formError(form,error); } finally {submittingForms.delete(form);}
});
document.addEventListener('input',event => {
 const form=event.target.closest('[data-form]');if(!form || form.closest('#workspace-container') || form.closest('#exams-container'))return;
 if(['exploration','exploration-chat'].includes(form.dataset.form)) { const preview=$('[data-proposal-preview]');if(preview && event.target.name==='proposal')preview.textContent=event.target.value || '你的提案会显示在这里。'; app.explorationDraft={...app.explorationDraft,...Object.fromEntries(new FormData(form))};app.explorationDirty=true;if(!app.user)try { app.ui.saveGuestExploration(app.explorationDraft);app.explorationDirty=false; } catch(error) { formResult(form,error.message); } }
 if(form.dataset.form==='lesson-activity' && ['draft','revised'].includes(event.target.name)) { app.activityDrafts.set(form.dataset.lesson,Object.fromEntries(new FormData(form)));app.activityPreviews.delete(form.dataset.lesson);const merge=$('[data-action="merge-activity"]',form);if(merge)merge.disabled=true; }
 if(form.dataset.form==='portfolio') { app.portfolioDraft=event.target.value;app.portfolioDirty=true; }
 if(form.dataset.form==='transfer') { app.transferDraft=event.target.value;const count=$('#transfer-count');if(count)count.textContent=`${event.target.value.length} / 6000 字`; }
 if(form.dataset.form==='lesson-practice')app.lessonDrafts.set(form.dataset.lesson,event.target.value);
});
document.addEventListener('change',event => {
 if(event.target.closest('#workspace-container') || event.target.closest('#exams-container'))return;
 if(event.target.matches('[data-merge-consent]')) { const form=event.target.closest('form'),button=$('[data-action="merge-activity"]',form);if(button)button.disabled=!event.target.checked || !app.activityPreviews.has(form.dataset.lesson); }
 if(event.target.matches('[data-chat-consent]')) { const anchor=$('[data-chat-signin]');anchor.setAttribute('aria-disabled',String(!event.target.checked));if(event.target.checked) { const next=safeNext(new URLSearchParams(app.route.split('?').slice(1).join('?')).get('next'));try { sessionStorage.setItem('first-shift:v14:return',next); } catch {} const url=new URL(anchor.dataset.path,location.origin);url.searchParams.set('return_to',`/platform.html#/${next}`);anchor.href=url.pathname+url.search; } else anchor.removeAttribute('href'); }
 const form=event.target.closest('[data-form="diagnostic"]');if(form)app.assessmentDrafts.set(form.dataset.phase,Object.fromEntries(new FormData(form)));
});
document.addEventListener('keydown',event => {
 if (event.key === 'Escape' && app.menu) { app.menu=false; $('#primary-nav').classList.remove('open'); $('#nav-toggle').setAttribute('aria-expanded','false'); $('#nav-toggle').setAttribute('aria-label','展开导航'); $('#nav-toggle').focus(); }
 const tab=event.target.closest('.learning-tabs [role="tab"]'); if (!tab || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
 event.preventDefault(); const tabs=[...document.querySelectorAll('.learning-tabs [role="tab"]')]; const current=tabs.indexOf(tab); const next=event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length-1 : (current+(['ArrowRight','ArrowDown'].includes(event.key) ? 1 : -1)+tabs.length)%tabs.length; tabs[next].focus(); tabs[next].click();
});
$('#nav-toggle').addEventListener('click',() => { app.menu=!app.menu; $('#primary-nav').classList.toggle('open',app.menu); $('#nav-toggle').setAttribute('aria-expanded',String(app.menu)); $('#nav-toggle').setAttribute('aria-label',app.menu ? '收起导航' : '展开导航'); });
window.addEventListener('hashchange',() => { void queueRender().catch(error => notify(error.message,'error')); });
window.addEventListener('beforeunload',event => { if (app.pendingLesson || app.transferDraft !== null || app.explorationDirty || app.activityDrafts.size || app.portfolioDirty) { event.preventDefault(); event.returnValue=''; } });
async function start() {
 const results=await Promise.allSettled([import('./platform-catalog.js'),refreshService(),import('./platform-journey-ui.js'),import('./platform-journey.js')]);
 if(results[2].status==='fulfilled')app.ui=results[2].value;else app.journeyError=results[2].reason.message;
 if(results[3].status==='fulfilled')app.journeyData=results[3].value;else app.journeyError=results[3].reason.message;
 if (results[0].status === 'fulfilled') app.catalog=results[0].value; else app.catalogError=results[0].reason.message;
 updateService(); await queueRender();
}
void start().catch(error => { $('#main-content').innerHTML=page('学习平台','',empty('页面暂时无法加载',error.message,retryButton,true)); notify(error.message,'error'); });
