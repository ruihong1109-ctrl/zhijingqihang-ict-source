import {episodeSummaries} from './episode-store.js';
import {episodeSummaries as legacyEpisodes} from './episode-v10-store.js';
import {CAREERS,CASES,getCase,getCaseHref,listCareerProgress} from './careers.js';
import {loadStore,saveStore,startRun,setActiveRun,updateProfile} from './career-store.js';

const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let store=loadStore(),pendingCase=null,profileTrigger=null;
function status(message){$('save-status').textContent=message;}
function save(){const res=saveStore(store);if(!res.ok)status(res.error||'暂时无法保存。页面中的输入仍在，请保留此页。');return res.ok;}
function render(){
  $('profile-button').textContent=store.profile?.name||'设置称呼';
  $('career-grid').innerHTML=CAREERS.map(c=>`<article class="career-card"><div class="career-card-heading"><h3>${esc(c.name)}</h3><p>${esc(c.summary)}</p></div>${c.caseIds.map(id=>{
    const item=getCase(id),progress=listCareerProgress(store,id).filter(p=>p.mode==='learner'),last=progress.find(p=>!p.completed);
    const taskText=item.id==='campus-agent'?'负责校园助手的新用户体验：先试用现有产品，再分析问题、提出需求、协调研发并验收版本。':item.assignment+'：'+item.goal;
    if(item.id==='campus-agent'){const episodes=episodeSummaries(),active=episodes.find(r=>!r.finished);return `<section class="case-option"><h4>校园助手 · 新用户体验优化</h4><p>${esc(taskText)}</p><p class="case-meta">AI 产品经理 · 产品迭代项目</p><div class="actions">${active?`<a class="button primary" href="./apprentice.html?run=${encodeURIComponent(active.id)}">继续项目</a>`:''}<button type="button" ${active?'':'class="primary"'} data-start-case="campus-agent">${active?'新开一次':'了解产品并开始'}</button></div></section>`;}
    return `<section class="case-option"><h4>${esc(item.id==='campus-agent'?'校园助手 · 入门':item.careerId==='pm'?'FlowDesk · 进阶':item.productName+' · '+item.level)}</h4><p>${esc(taskText)}</p><p class="case-meta">${esc(item.duration)} · 可体验${item.tasks?' · '+item.tasks.length+'件工作':''}</p><div class="actions">${last?`<button type="button" class="primary" data-resume="${esc(last.runId)}">继续：${esc(last.title)}</button><button type="button" data-start-case="${esc(id)}">新开一次</button>`:`<button type="button" class="primary" data-start-case="${esc(id)}">${progress.length?'再体验一次':'开始这份工作'}</button>`}</div></section>`;
  }).join('')}</article>`).join('');
  const episodes=episodeSummaries();
  const legacy=legacyEpisodes();
  const legacyHistory=legacy.length?`<details><summary>此前版本的项目记录（v10）</summary><ul class="history-list">${legacy.map(p=>`<li class="history-item"><div><strong>校园助手 · v10</strong><p>${p.finished?'已完成':'进行中'}</p></div><a href="./apprentice-v10.html?run=${encodeURIComponent(p.id)}">继续此前记录</a></li>`).join('')}</ul></details>`:'';
  const episodeHistory=episodes.length?`<ul class="history-list">${episodes.map(p=>`<li class="history-item"><div><strong>校园助手 · 新用户体验优化</strong><p>${p.finished?'已完成':'进度：'+(p.phase+1)+' / 9'} · ${esc(String(p.updatedAt||'').slice(0,16).replace('T',' '))}</p></div><a href="./apprentice.html?run=${encodeURIComponent(p.id)}">${p.finished?'查看项目记录':'继续这次体验'}</a></li>`).join('')}</ul>`:'';
  const runs=CASES.flatMap(c=>listCareerProgress(store,c.id)).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
  $('career-history').innerHTML=episodeHistory+legacyHistory+(runs.length?`<ul class="history-list">${runs.map(p=>`<li class="history-item"><div><strong>${esc(getCase(p.caseId)?.title||p.caseId)}</strong><p>${p.mode==='presentation'?'教师演示 · ':''}${p.completed?'已完成':'待继续'} · ${esc(p.title)} · ${esc(String(p.updatedAt||'').slice(0,16).replace('T',' '))}</p></div><button type="button" data-resume="${esc(p.runId)}">${p.completed?'查看本次成果':'继续本次体验'}</button></li>`).join('')}</ul>`:'<p class="section-note">开始一份工作后，这里会记下你到达的任务和留下的材料。</p>');
}
function openProfile(trigger){profileTrigger=trigger;$('player-name').value=store.profile?.name||'';$('profile-error').textContent='';$('profile-dialog').showModal();$('player-name').focus();}
function runHref(run){const base=run.caseId==='campus-agent'?'./apprentice-v09.html':getCaseHref(run.caseId),params=new URLSearchParams({run:run.runId});if(run.mode==='presentation')params.set('presentation','1');return `${base}${base.includes('?')?'&':'?'}${params}`;}
function launch(caseId){
  if(caseId==='campus-agent'){location.href='./apprentice.html?new=1';return;}
  store=loadStore();const c=getCase(caseId);if(!c||c.status!=='available')return;
  if(!store.profile?.registered){pendingCase=caseId;openProfile(document.activeElement);return;}
  const run=startRun(store,{careerId:c.careerId,caseId:c.id,mode:'learner'});
  if(!save())return;
  location.href=runHref(run);
}
function resume(runId){
  store=loadStore();const run=store.runs[runId];if(!run){status('未找到这次记录，请从职业目录开始。');render();return;}
  const res=setActiveRun(store,runId);if(!res.ok){status(res.error);return;}if(!save())return;
  location.href=runHref(run);
}
document.addEventListener('click',e=>{
  const start=e.target.closest('[data-start-case]'),record=e.target.closest('[data-resume]');
  if(start)launch(start.dataset.startCase);else if(record)resume(record.dataset.resume);
});
$('profile-button').onclick=e=>{store=loadStore();pendingCase=null;openProfile(e.currentTarget);};
function commitName(name){
  store=loadStore();const res=updateProfile(store,{name,avatar:store.profile?.avatar||'leaf',registered:true});
  if(!res.ok){$('profile-error').textContent=res.error||'请填写一个可用的称呼。';return;}
  if(!save())return;$('profile-dialog').close();render();
  if(pendingCase){const id=pendingCase;pendingCase=null;launch(id);}else status('称呼已保存，已有工作记录继续保留。');
}
$('profile-form').onsubmit=e=>{e.preventDefault();commitName($('player-name').value.trim());};
$('default-name').onclick=()=>commitName('新同学');
$('profile-close').onclick=()=>{$('profile-dialog').close();pendingCase=null;};
$('profile-dialog').addEventListener('close',()=>profileTrigger?.focus());
window.addEventListener('storage',()=>{store=loadStore();render();});
render();
