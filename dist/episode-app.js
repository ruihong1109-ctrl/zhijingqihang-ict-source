import {createState,reduce,readiness,buildDocuments} from './episode-engine.js';
import {PHASES} from './episode-data.js';
import {productBriefHTML} from './episode-overview.js';
import {renderActivity,escapeHTML as esc} from './episode-views.js';
import {SCENES,MENTOR} from './episode-story.js';
import {readEpisodes,saveEpisode,existingName,EPISODE_KEY} from './episode-store.js';

const app=document.getElementById('app'),dialog=document.getElementById('dialog'),live=document.getElementById('live');
const params=new URLSearchParams(location.search),legacyId=params.get('run')?.startsWith('episode-')?params.get('run'):null,shelf=readEpisodes();
let record=shelf.runs[params.get('run')||shelf.activeId],redirected=false;
// v09 links continue their original run. No old progress is converted into new work evidence.
if(params.get('run')&&!record&&!params.get('run').startsWith('episode-')&&!params.get('run').startsWith('pm-')){
  let old;try{old=JSON.parse(localStorage.getItem('first-shift-careers-v3')||'null');}catch{}
  if(old?.runs?.[params.get('run')]){redirected=true;location.replace(`./apprentice-v09.html?${params}`);}
}
if(params.has('new')||!record||record.state?.schema!==11||!Number.isInteger(record.state.phase)||record.state.phase<0||record.state.phase>8){
  record={state:createState(existingName()),ui:{scene:true,beat:0,drafts:{},seen:[]},createdAt:new Date().toISOString()};
  record.state.id=`pm-${globalThis.crypto?.randomUUID?.()||Date.now().toString(36)}`;
}
record.snapshots??={};
record.ui={scene:!record.state.started,beat:0,drafts:{},seen:[],...record.ui};
params.delete('new');params.set('run',record.state.id);
try{history.replaceState(null,'',`${location.pathname}?${params}`);}catch{}
let notice=shelf.error|| (legacyId?'已开启新版体验。此前的工作记录保留在旧版入口。':''),viewPhase=null,modalTrigger=null,modalAction=null,formTimer,conflict=false;
const phase=()=>PHASES[record.state.phase];
const substitute=text=>String(text||'').replaceAll('{name}，',record.state.name?record.state.name+'，':'').replaceAll('{name}',record.state.name||'你');
function persist(){if(conflict)return false;const result=saveEpisode(record);if(!result.ok){notice=result.error;live.textContent=notice;}return result.ok;}
function announce(message){notice=message||'';live.textContent=notice;}
function button(text,action,extra=''){return `<button type="button" data-shell="${action}" ${extra}>${text}</button>`;}
function focusHeading(){requestAnimationFrame(()=>app.querySelector('h1')?.focus({preventScroll:true}));}
function shellHeader(){return `<header class="ep-header"><a class="ep-brand" href="./career.html" aria-label="职场前传，前往职业目录"><span aria-hidden="true">前</span><div>职场前传<small>校园助手 · 新用户体验优化</small></div></a><div class="ep-header-actions">${button(esc(record.state.name||'设置称呼'),'profile')}${button('产品资料','brief')}${button('项目文档','documents')}${button('咨询带教','mentor','class="ep-help"')}</div></header>`;}
function renderScene(){
  const scene=SCENES[phase().id],beats=scene?.beats||[],index=Math.min(record.ui.beat,Math.max(0,beats.length-1)),beat=beats[index]||{},intro=phase().id==='overview';
  const title=intro?'校园助手<br>新用户体验优化':esc(phase().title);
  const brief=intro?`<dl class="ep-scene-brief"><div><dt>你的岗位</dt><dd>AI 产品经理</dd></div><div><dt>负责产品</dt><dd>为大学生整理公告、活动和学习材料的 AI 助手</dd></div><div><dt>本次任务</dt><dd>改善新用户第一次发起任务的体验</dd></div></dl>`:'';
  return `<main class="ep-scene ${intro?'ep-scene-intro':''}" id="current-task" aria-label="${esc(scene?.location||'工作场景')}"><img class="ep-scene-bg" src="${esc(scene?.bg||'./assets/narrative/bg-office-morning.webp')}" alt=""><img class="ep-scene-person" src="${esc(beat.portrait||'./assets/narrative/linlan-neutral.webp')}" alt="${esc(beat.speaker||'林岚')}"><div class="ep-scene-copy"><h1 tabindex="-1">${title}</h1>${brief}<div class="ep-dialogue"><p class="ep-speaker">${esc(beat.speaker)} <span>${esc(beat.role)}</span></p><p class="ep-dialogue-text">${esc(substitute(beat.text))}</p></div><div class="ep-scene-controls">${index?button('上一段','scene-back'):''}${index<beats.length-1?button('继续对话','scene-next'):''}${button(intro?'试用现有产品':'进入'+phase().title,'scene-enter','class="ep-primary"')}<span>对话 ${index+1} / ${beats.length}</span></div><p class="ep-scene-location">${esc(scene?.location)}</p></div></main>`;
}
function render(){
  const s=record.state,p=phase();
  if(record.ui.scene&&viewPhase===null){app.innerHTML=`<div class="ep-shell">${shellHeader()}${renderScene()}<p class="ep-status" role="status">${esc(notice)}</p></div>`;return;}
  const shown=viewPhase===null?s:(record.snapshots[viewPhase]||{...s,phase:viewPhase}),pd=PHASES[shown.phase],gate=readiness(s);
  const nextHint=gate.reason||pd.hint;
  app.innerHTML=`<div class="ep-shell">${shellHeader()}<nav class="ep-progress" aria-label="工作进度">${PHASES.map((item,i)=>`<button type="button" data-shell="view-phase" data-value="${i}" ${i>s.phase?'disabled':''} ${i===shown.phase?'aria-current="step"':''}><span class="ep-progress-state">${i<s.phase?'已完成':i===s.phase?'当前阶段':'待开始'}</span><span>${esc(item.title)}</span></button>`).join('')}</nav><div class="ep-layout"><main class="ep-main" id="current-task"><div class="ep-heading">${viewPhase!==null?'<p class="ep-history-label">已完成阶段 · 只读回顾</p>':''}<h1 tabindex="-1">${esc(pd.title)}</h1><p>${esc(pd.goal)}</p></div>${shown.phase===0?'':`<section class="ep-task-context" aria-label="任务背景"><p><strong>任务背景</strong>${esc(pd.context)}</p><p><strong>本阶段产出</strong>${esc(pd.deliverable)}</p></section>`}<div id="activity" ${viewPhase!==null?'class="ep-readonly"':''}>${renderActivity(shown)}</div><p class="ep-status" role="status">${esc(notice)}</p><footer class="ep-footer">${viewPhase!==null?button('返回当前阶段','view-current','class="ep-primary"'):s.finished?`<div><strong>本次产品迭代体验已完成。</strong><p>项目文档已汇总需求、评审意见、测试记录与发布建议。</p></div>${button('查看项目文档','documents','class="ep-primary"')}`:s.phase<8?`<p>${esc(gate.ok?((pd.id==='experiment'&&gate.reason.includes('不匹配'))?gate.reason:'本阶段工作已记录，可以进入下一阶段。'):nextHint)}</p><button type="button" data-action="advance" class="ep-primary" ${gate.ok?'':'disabled'}>${esc(pd.cta||'进入下一阶段')}</button>`:`<p>${esc(gate.reason||'看过测试结果后，做出上线决定。')}</p>`}</footer></main><aside class="ep-aside"><div class="ep-colleague"><img src="./assets/narrative/linlan-listening.webp" alt="带教林岚"><div><strong>林岚</strong><span>产品负责人</span></div></div><p>林岚是你的带教，提供当前阶段的工作方法和判断依据。</p>${button('咨询带教','mentor')}${button('回顾场景对话','replay-scene','class="ep-quiet"')}<div class="ep-notebook"><span>项目文档</span><p>${s.completed.length} 个阶段已完成</p>${button('查看文档','documents','class="ep-quiet"')}</div></aside></div><footer class="ep-bottom"><a href="./career.html">职业目录</a>${button('关于本案例','about','class="ep-quiet"')}<span>进度保存在这台设备上</span></footer></div>`;
  if(viewPhase!==null){app.querySelectorAll('#activity button,#activity input,#activity textarea,#activity select').forEach(el=>el.disabled=true);}
  else restoreDrafts();
  const nav=app.querySelector('.ep-progress'),current=nav?.querySelector('[aria-current="step"]');if(nav&&current)nav.scrollLeft=Math.max(0,current.offsetLeft-nav.offsetLeft-nav.clientWidth/2+current.clientWidth/2);
}
function fieldKey(el){const form=el.closest('form[data-form]');return form&&el.name?`${form.dataset.form}:${el.name}`:null;}
function restoreDrafts(){const drafts=record.ui.drafts[record.state.phase]||{};app.querySelectorAll('input,textarea,select').forEach(el=>{const key=fieldKey(el);if(key&&Object.hasOwn(drafts,key)&&!['checkbox','radio'].includes(el.type))el.value=drafts[key];});}
function rememberInput(el){const key=fieldKey(el);if(!key)return;record.ui.drafts[record.state.phase]??={};record.ui.drafts[record.state.phase][key]=el.value;clearTimeout(formTimer);formTimer=setTimeout(persist,180);}
function dispatch(action){
  if(conflict){announce('另一个页面更新了这次体验。请先导出本页记录，再刷新后继续。');render();return;}
  const draftAction=action.type==='draft-switch'?'draft-edit':action.type==='audit-click'?'audit-edit':null;
  if(draftAction){const key=draftAction==='draft-edit'?'development':'audit',input=app.querySelector(`form[data-form="${draftAction}"] textarea[name="text"]`);if(input&&input.value!==record.state[key].draft){const edited=reduce(record.state,{type:draftAction,text:input.value});if(!edited.ok){announce(edited.message);render();return false;}record.state=edited.state;}if(record.ui.drafts[record.state.phase])delete record.ui.drafts[record.state.phase][draftAction+':text'];}
  if(['draft-confirm','audit-confirm'].includes(action.type)&&record.ui.drafts[record.state.phase])delete record.ui.drafts[record.state.phase][(action.type==='draft-confirm'?'draft-edit':'audit-edit')+':text'];
  const active=document.activeElement,focusAction=active?.dataset?.action,focusValue=active?.dataset?.value,focusName=active?.name,focusForm=active?.closest('form')?.dataset?.form;
  const before=record.state,previous=before.phase,result=reduce(before,action);
  if(!result||!result.state){announce('这次操作没有完成，请再试一次。');render();return;}
  record.state=result.state;const summaries={'overview-test':'已生成本次试用结果。',test:'本次评估已记录。',probe:'访谈信息已记录。',ask:'对话已记录。',pitch:'需求摘要已提交，团队意见已更新。',release:'发布建议已记录，可查看完整项目文档。'};announce(result.ok?(summaries[action.type]||result.message):result.message);
  if(result.ok&&['overview-test','overview-edit','ask','test','pitch','draft-edit','audit-edit','labels'].includes(action.type)){const drafts=record.ui.drafts[previous]||{};for(const key of Object.keys(drafts))if(key.startsWith(action.type+':'))delete drafts[key];}
  if(result.ok&&action.type==='overview-test'&&record.ui.drafts[previous])delete record.ui.drafts[previous]['overview-edit:text'];
  if(record.state.phase!==previous){record.snapshots[previous]=before;record.ui.scene=true;record.ui.beat=0;viewPhase=null;}
  persist();render();
  if(record.state.phase!==previous){window.scrollTo({top:0,behavior:'instant'});focusHeading();}
  else if(focusAction){const matches=[...app.querySelectorAll('[data-action]')];matches.find(el=>el.dataset.action===focusAction&&el.dataset.value===focusValue&&!el.disabled)?.focus({preventScroll:true});}
  else if(focusName&&focusForm){app.querySelector(`form[data-form="${CSS.escape(focusForm)}"] [name="${CSS.escape(focusName)}"]`)?.focus({preventScroll:true});}
  return result.ok;
}
function openModal(title,content){modalTrigger=document.activeElement;modalAction=modalTrigger?.dataset?.shell;dialog.innerHTML=`<div class="ep-modal-head"><h2 id="modal-title">${esc(title)}</h2>${button('关闭','close-modal','aria-label="关闭窗口"')}</div>${content}`;dialog.setAttribute('aria-labelledby','modal-title');if(!dialog.open)dialog.showModal();dialog.querySelector('input,textarea,button')?.focus();}
function closeModal(){dialog.close();}
dialog.addEventListener('close',()=>{if(modalTrigger?.isConnected)modalTrigger.focus();else app.querySelector(`[data-shell="${CSS.escape(modalAction||'documents')}"]`)?.focus();});
function documents(){const docs=buildDocuments(record.state);openModal('项目文档',`<p class="ep-muted">依据本次研究、方案选择和测试记录整理。可补充说明并导出。</p><div class="ep-docs">${docs.map(doc=>`<details><summary>${esc(doc.title)}</summary><pre>${esc(doc.body)}</pre><form data-form="note"><input type="hidden" name="id" value="${esc(doc.id)}"><label>补充说明<textarea name="text" rows="3" maxlength="4000">${esc(record.state.notes?.[doc.id]||'')}</textarea></label><button type="submit">保存说明</button></form></details>`).join('')}</div><div class="ep-modal-actions">${button('导出项目文档','export-docs','class="ep-primary"')}${button('保存完整存档','export-save')}</div><p id="modal-status" role="status"></p>`);}
function download(filename,body,type){const blob=new Blob([body],{type}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function handleShell(action,value){
  switch(action){
    case 'scene-next':record.ui.beat=Math.min(record.ui.beat+1,(SCENES[phase().id]?.beats?.length||1)-1);persist();render();break;
    case 'scene-back':record.ui.beat=Math.max(0,record.ui.beat-1);persist();render();break;
    case 'scene-enter':if(!record.state.started){const r=reduce(record.state,{type:'start',name:record.state.name});record.state=r.state;}record.ui.scene=false;if(!record.ui.seen.includes(phase().id))record.ui.seen.push(phase().id);announce('');persist();render();focusHeading();break;
    case 'replay-scene':viewPhase=null;record.ui.scene=true;record.ui.beat=0;persist();render();window.scrollTo({top:0,behavior:'instant'});break;
    case 'view-phase':if(Number(value)>record.state.phase)return;viewPhase=Number(value)===record.state.phase?null:Number(value);record.ui.scene=false;render();focusHeading();break;
    case 'view-current':viewPhase=null;render();focusHeading();break;
    case 'close-modal':closeModal();break;
    case 'profile':openModal('个人设置',`<form data-shell-form="profile"><label for="nickname">称呼</label><input id="nickname" name="name" maxlength="20" value="${esc(record.state.name)}" autocomplete="nickname" placeholder="可以先不填"><p class="ep-muted">称呼用于场景对话，修改后保留原有项目进度。</p><button class="ep-primary" type="submit">保存称呼</button></form><p id="modal-status" role="status"></p>`);dialog.querySelector('input')?.focus();break;
    case 'brief':openModal('产品与项目资料',productBriefHTML()+button('返回当前工作','close-modal','class="ep-primary"'));break;
    case 'mentor':openModal('带教建议 · '+phase().title,`<div class="ep-mentor-dialog"><img src="./assets/narrative/linlan-listening.webp" alt="林岚"><div><p>${esc(substitute(MENTOR[phase().id]||phase().hint))}</p><p><strong>操作建议：</strong>${esc(readiness(record.state).reason||phase().hint)}</p></div></div>${button('返回当前工作','close-modal','class="ep-primary"')}`);break;
    case 'documents':documents();break;
    case 'export-docs':download('职场前传_项目记录.md',`# 职场前传 · ${record.state.name||'我的'}项目记录\n\n`+buildDocuments(record.state).map(d=>`## ${d.title}\n\n${d.body}`).join('\n\n')+'\n\n---\n此记录来自校园助手情境体验，用户行为与决策在本机保存；案例人物、业务数据与测试情节为设计的练习场景。\n','text/markdown;charset=utf-8');break;
    case 'export-save':download('职场前传_v11_存档.json',JSON.stringify(record,null,2),'application/json');break;
    case 'about':openModal('关于本案例',`<p>你担任校园助手的 AI 产品经理，负责优化新用户首次任务体验。流程覆盖产品熟悉、问题分析、访谈、方案、评审、研发协作、AI 评估、验收与发布决策。</p><p>当前版本使用本地情境规则，尚未连接实时大模型。人物访谈、内测数据和研发交付为案例设定；入口匹配检查用于核对任务与功能的一致性，不能预测真实用户的使用效果。</p><p>你的决定和操作保存在本机，发布建议不会触发实际发布。</p><p>历史记录：<a href="./apprentice-v10.html${legacyId?'?run='+encodeURIComponent(legacyId):''}">v10 体验</a> · <a href="./apprentice-v09.html">v09 体验</a>。其他职业可从<a href="./career.html">职业目录</a>进入。</p>${button('返回当前工作','close-modal','class="ep-primary"')}`);break;
  }
}
document.addEventListener('click',event=>{
  const shell=event.target.closest('[data-shell]');if(shell){handleShell(shell.dataset.shell,shell.dataset.value);return;}
  const fill=event.target.closest('[data-fill]');if(fill){const input=fill.closest('form')?.querySelector('textarea[name="text"],input[name="text"]')||app.querySelector('#activity textarea[name="text"],#activity input[name="text"]');if(input){input.value=fill.dataset.fill;rememberInput(input);input.focus();}return;}
  const action=event.target.closest('[data-action]');if(action&&!action.disabled&&viewPhase===null){const type=action.dataset.action;if(type==='test'){const form=action.closest('form');if(form)return;}dispatch({type,value:action.dataset.value});}
});
document.addEventListener('submit',event=>{
  const form=event.target;event.preventDefault();
  if(form.dataset.shellForm==='profile'){const name=String(new FormData(form).get('name')||'').trim();if(name.length>20){document.getElementById('modal-status').textContent='称呼不能超过20个字。';return;}if(dispatch({type:'rename',name}))closeModal();else document.getElementById('modal-status').textContent=notice;return;}
  if(!form.dataset.form||viewPhase!==null)return;
  const action={...Object.fromEntries(new FormData(form)),type:form.dataset.form};
  if(action.type==='note'){const result=reduce(record.state,action);record.state=result.state;persist();document.getElementById('modal-status').textContent=result.message||'补充已保存。';return;}
  dispatch(action);
});
document.addEventListener('input',event=>{if(app.contains(event.target))rememberInput(event.target);});
document.addEventListener('change',event=>{if(app.contains(event.target))rememberInput(event.target);});
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist();});
window.addEventListener('pagehide',persist);
window.addEventListener('storage',event=>{if(event.key===EPISODE_KEY){let other;try{other=JSON.parse(event.newValue)?.runs?.[record.state.id];}catch{}if(!other||other.updatedAt===record.updatedAt)return;conflict=true;announce('另一个页面更新了这次体验。请先导出本页记录，再刷新后继续。');const status=app.querySelector('.ep-status');if(status)status.textContent=notice;}});
if(!redirected){persist();render();}
