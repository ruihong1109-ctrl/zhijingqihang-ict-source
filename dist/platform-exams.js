/* Recruitment exams use server-owned questions, clocks, revisions and results.
 * The public teaching sample is intentionally a separate learning surface. */
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr = value => Array.isArray(value) ? value : [];
const enc = value => encodeURIComponent(String(value ?? ''));
const modeName = mode => ({practice:'专项练习',mock:'限时试卷',wrong:'错题巩固',sample:'教学样例'})[mode] || '练习';
const competencyLabels = {'data-reasoning':'数据计算与证据判断','product-reasoning':'产品问题与需求判断','workplace-reasoning':'职场逻辑与协作判断'};
function competencyLabel(id, label = '', competencies = []) {
 const entry = arr(competencies).find(c => (typeof c === 'string' ? c : c.id) === id);
 return [label,entry?.label,entry?.title].find(value => typeof value === 'string' && value.trim() && value !== id) || competencyLabels[id] || '待标注知识点';
}
const time = value => value ? new Date(value).toLocaleString('zh-CN') : '未提供';
const button = (label, action, extra = '', style = 'button-secondary') => `<button type="button" class="button ${style}" data-exam-action="${action}" ${extra}>${esc(label)}</button>`;
const routeLink = (label, path, style = 'button-secondary') => `<a class="button ${style}" href="#/${esc(path)}">${esc(label)}</a>`;
const empty = (title, message, actions = '') => `<section class="exam-empty"><h2>${esc(title)}</h2><p>${esc(message)}</p><div class="actions">${actions}</div></section>`;
const tag = (label, style = '') => `<span class="tag ${style}">${esc(label)}</span>`;
export const SAMPLE_KEY = 'first-shift:v13:guest-sample';

function storage() { try { return globalThis.localStorage; } catch { return null; } }
export function readGuestSample(store = storage()) {
 try {
  const raw = JSON.parse(store?.getItem(SAMPLE_KEY) || 'null');
  if (!raw || typeof raw.sampleVersion !== 'string' || raw.sampleVersion.length > 80 || !raw.answers || Array.isArray(raw.answers)) return null;
  const answers = Object.fromEntries(Object.entries(raw.answers).filter(([key,value]) => /^sample-[a-z0-9-]{1,60}$/.test(key) && typeof value === 'string' && /^[A-Z0-9_-]{1,30}$/.test(value)).slice(0,4));
  return Object.keys(answers).length ? {sampleVersion:raw.sampleVersion,answers} : null;
 } catch { return null; }
}
export function saveGuestSample(sampleVersion, answers, questions, store = storage()) {
 const clean = sanitizeAnswers(answers, questions);
 try { if (!Object.keys(clean).length) store?.removeItem(SAMPLE_KEY); else store?.setItem(SAMPLE_KEY,JSON.stringify({sampleVersion,answers:clean})); return Boolean(store); } catch { return false; }
}
export function clearGuestSample(store = storage()) { try { store?.removeItem(SAMPLE_KEY); } catch { /* storage can be disabled */ } }
export function hasGuestSampleDraft() { return Boolean(readGuestSample()); }
export function guestImportNotice() {
 return '<aside class="guest-import-notice" aria-label="游客样例记录"><div><strong>这台设备上还有游客样例答案</strong><p>可以查看答案，再主动同意保存到当前账户。</p></div><a class="button button-secondary button-small" href="#/exams/samples?import=1">查看并选择导入</a></aside>';
}
export function sanitizeAnswers(answers, questions) {
 const clean = {};
 for (const q of arr(questions)) {
  const answer = answers?.[q.id]; const options = arr(q.options).map(o => String(o.id));
  if (Array.isArray(answer)) { const valid = [...new Set(answer.filter(a=>options.includes(a)))]; if (valid.length) clean[q.id]=valid; }
  else if (typeof answer === 'string' && (options.length ? options.includes(answer) : answer.length <= 6000 && answer.trim())) clean[q.id]=answer;
 }
 return clean;
}
export function answeredCount(questions, answers) { return arr(questions).filter(q => Array.isArray(answers?.[q.id]) ? answers[q.id].length > 0 : answers?.[q.id] != null && answers[q.id] !== '').length; }
export function filterQuestions(questions, filters) {
 return arr(questions).filter(q => (!filters.jobId || q.jobId === filters.jobId || q.job_id === filters.jobId) && (!filters.competencyId || q.competencyId === filters.competencyId || q.competency_id === filters.competencyId) && (!filters.difficulty || String(q.difficulty) === filters.difficulty));
}
export function deadlineSeconds(deadline, now = Date.now()) {
 const end = typeof deadline === 'number' ? deadline : Date.parse(deadline);
 return Number.isFinite(end) ? Math.max(0,Math.ceil((end-now)/1000)) : null;
}
export function isFinished(attempt) { return Boolean(attempt?.result) || ['submitted','completed','expired','graded'].includes(attempt?.status); }

/** Serializes autosaves without replacing edits made during a request. */
export function createAttemptController(initial, {api,onStatus=()=>{},onAttempt=()=>{},delay=650}) {
 let attempt=structuredClone(initial), answers=structuredClone(initial.answers || {}), changed=0, saved=0, timer=null, pending=null, conflict=null, closed=false;
 const status=(state,error)=>onStatus({state,error,conflict,dirty:changed!==saved});
 async function flush() {
  clearTimeout(timer);
  if (pending) { await pending; if (changed!==saved) return flush(); return attempt; }
  if (conflict) throw conflict;
  if (changed===saved || isFinished(attempt)) return attempt;
  const snapshot=structuredClone(answers), version=changed; status('saving');
  pending=(async()=>{
   try {
    const data=await api('/exams/attempt',{method:'PUT',body:{id:attempt.id,answers:snapshot,revision:attempt.revision}});
    attempt=data.attempt; saved=version;
    if(changed===version) answers=structuredClone(attempt.answers || snapshot);
    onAttempt(attempt,structuredClone(answers)); status(changed===saved ? 'saved' : 'dirty');
    return attempt;
   } catch(error) { if(error.status===409) conflict=error; status(error.status===409 ? 'conflict' : 'error',error); throw error; }
   finally { pending=null; }
  })();
  await pending;
  return changed===saved ? attempt : flush();
 }
 return {
  get attempt(){return attempt;}, get answers(){return structuredClone(answers);}, get dirty(){return changed!==saved;}, get conflict(){return conflict;},
  setAnswer(id,value) { if(closed || isFinished(attempt)) return; answers[id]=value; changed++; status('dirty'); clearTimeout(timer); timer=setTimeout(()=>void flush().catch(()=>{}),delay); },
  flush,
  async latest() { return (await api(`/exams/attempt?id=${enc(attempt.id)}`)).attempt; },
  acceptLatest(latest, keepCurrent=false) { if(isFinished(latest) && keepCurrent) throw new Error('服务端已交卷，不能继续覆盖答案。'); const own=answers; attempt=latest; answers=keepCurrent ? {...latest.answers,...own} : structuredClone(latest.answers || {}); conflict=null; changed++; if(!keepCurrent) saved=changed; onAttempt(attempt,structuredClone(answers)); status(keepCurrent?'dirty':'saved'); },
  async submit() { await flush(); const data=await api('/exams/submit',{method:'POST',body:{id:attempt.id,revision:attempt.revision}}); attempt={...data.attempt,result:data.result || data.attempt.result}; saved=changed; onAttempt(attempt,answers); status('submitted'); return {attempt,result:attempt.result}; },
  async destroy() { clearTimeout(timer); await flush(); closed=true; }
 };
}

function questionInputs(q, answers) {
 const selected=answers?.[q.id]; const multi=['multiple-choice','multiple','multi'].includes(q.type);
 if (!arr(q.options).length) return `<label class="form-field"><span>你的答案</span><textarea data-answer="${esc(q.id)}" maxlength="6000" rows="4">${esc(selected || '')}</textarea></label>`;
 return `<div class="exam-options">${q.options.map(o=>`<label class="option exam-option"><input data-answer="${esc(q.id)}" type="${multi?'checkbox':'radio'}" name="answer-${esc(q.id)}" value="${esc(o.id)}" ${(multi?arr(selected).includes(o.id):selected===o.id)?'checked':''}><span><b>${esc(o.id)}</b>${esc(o.text || o.label)}</span></label>`).join('')}</div>`;
}
function sourceMarkup(q) {
 const value=q.sourceUrl || q.source_url;
 let url=''; try { const parsed=new URL(value); if(parsed.protocol==='https:') url=parsed.href; } catch { /* no unsafe link */ }
 return `<span>${esc(({original:'原创教学题',licensed:'授权题',public_standard:'公开标准参考',sample:'教学样例'})[q.sourceType || q.source_type] || q.sourceLabel || '来源见题目记录')}</span>${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">查看参考来源</a>` : ''}`;
}
function resultsMarkup(attempt, result) {
 if(!result) return empty('交卷结果正在准备','请重新读取这份记录，获取服务器评分和解析。',routeLink('重新读取',`exams/attempt?id=${enc(attempt.id)}`));
 const sample=attempt.mode==='sample';
 return `<section class="exam-result"><div class="exam-result-header"><div><h2>${sample?'教学样例反馈':'交卷结果'}</h2><p>${sample?'单独学习记录，不计入职业能力报告。':'评分与答案解释由服务器返回。'}</p></div><strong class="exam-score">${esc(result.score ?? '—')}<small>${result.score!=null?' / 100':''}</small></strong></div><p class="small">${result.points!=null?`答对 ${esc(result.points)} / ${esc(result.total)} 题`:`共 ${esc(result.total ?? arr(result.items).length)} 题`} · ${esc(modeName(attempt.mode))} · ${esc(attempt.submittedAt || attempt.updatedAt ? time(attempt.submittedAt || attempt.updatedAt) : sample ? '尚未保存到账户' : '时间未提供')}</p><div class="exam-result-items">${arr(result.items).map((item,index)=>{
  const q=arr(attempt.questions).find(q=>q.id===item.questionId) || item;
  const answerLabel=value=>Array.isArray(value)?value.join('、'):String(value ?? '未作答');
  return `<article class="exam-result-item"><h3>${index+1}. ${esc(q.title || q.content || item.questionId)} ${tag(item.correct?'正确':'需要复习',item.correct?'':'tag-warm')}</h3>${q.content?`<p>${esc(q.content)}</p>`:''}${arr(q.options).length?`<ul class="exam-result-options">${q.options.map(o=>`<li>${esc(o.id)}. ${esc(o.text)}</li>`).join('')}</ul>`:''}<dl class="exam-answer-comparison"><div><dt>你的答案</dt><dd>${esc(answerLabel(item.provided ?? item.userAnswer ?? item.selectedAnswer ?? attempt.answers?.[item.questionId]))}</dd></div><div><dt>参考答案</dt><dd>${esc(answerLabel(item.answer))}</dd></div></dl><p class="exam-explanation">${esc(item.explanation)}</p>${!sample?`<details class="exam-appeal"><summary>对本题提出申诉</summary><form data-exam-form="appeal" data-question="${esc(item.questionId)}" data-attempt="${esc(attempt.id)}"><label class="form-field"><span>争议点与依据</span><textarea name="reason" required minlength="10" maxlength="2000" placeholder="说明题干、选项或解析中的具体问题。"></textarea></label><button class="button button-secondary button-small" type="submit">提交申诉</button><p class="exam-inline-status" data-form-status role="status"></p></form></details>`:''}</article>`;
 }).join('')}</div>${arr(result.recommendations).length?`<section class="sidebar-note"><h3>接下来可以复习</h3><ul class="clean-list">${result.recommendations.map(r=>`<li>${esc(typeof r==='string'?r:r.message || r.description || r.title || r.label)}</li>`).join('')}</ul></section>`:''}<div class="actions">${routeLink('练习记录','exams/history')}${!sample?routeLink('查看错题','exams/wrong'):''}${routeLink('返回笔试中心','exams','button-quiet')}</div></section>`;
}

export async function mountExams(container,{api,notify,navigate,user,route='',query=new URLSearchParams(),catalog={}}) {
 let controller=null, clock=null, clockOffset=0, currentIndex=0, latestConflict=null, disposed=false, submitting=false, sampleQuestions=[],sampleAnswers={},sampleVersion='',sampleFeedback=false,sampleSaved=false,sampleRecord=null;
 const listenerAbort=new AbortController();
 const render=html=>{ if(!disposed) container.innerHTML=html; };
 const status=(message,error=false)=>{ const node=container.querySelector('[data-exam-status]'); if(node) { node.textContent=message; node.classList.toggle('error',error); } };
 const requireUser=()=>{ if(user) return true; render(empty('登录后开始自己的练习','正式练习、限时试卷和错题保存在账户；游客可先做四题教学样例。',routeLink('邮箱登录',`login?next=${enc(`exams/${route}`)}`,'button-primary')+routeLink('四题教学样例','exams/samples'))); return false; };
 const tabs=()=>`<nav class="secondary-nav" aria-label="招聘笔试二级导航">${[['','专项练习'],['papers','限时试卷'],['wrong','错题本'],['history','练习记录'],['appeals','我的申诉'],['samples','教学样例']].map(([id,title])=>`<a href="#/exams${id?'/'+id:''}" ${route===id?'aria-current="page"':''}>${title}</a>`).join('')}<a href="#/assessment">学习能力自检</a>${['teacher','admin'].includes(user?.role)?`<a href="#/exams/admin" ${route==='admin'?'aria-current="page"':''}>题目审核</a>`:''}</nav>`;
 const prefix=()=>tabs();
 function renderAttempt() {
  const attempt=controller.attempt;
  if(isFinished(attempt)) { clearInterval(clock); render(prefix()+resultsMarkup(attempt,attempt.result)); return; }
  const questions=arr(attempt.questions),answers=controller.answers, q=questions[currentIndex];
  if(!q) { render(prefix()+empty('这份练习没有题目','请返回笔试中心重新选择。',routeLink('返回笔试中心','exams'))); return; }
  render(prefix()+`<div class="exam-attempt-bar"><div><h2>${esc(attempt.title || modeName(attempt.mode))}</h2><p data-progress>已作答 ${answeredCount(questions,answers)} / ${questions.length} 题</p></div><div class="exam-timing"><span>${attempt.deadlineAt?'剩余时间':'专项练习'}</span><strong data-exam-clock>${attempt.deadlineAt?'正在核对…':'不限时'}</strong></div></div><div class="exam-workspace"><article class="exam-question"><div class="exam-question-heading"><span>第 ${currentIndex+1} / ${questions.length} 题</span>${tag(q.type==='single-choice'?'单选题':q.type==='multiple-choice'?'多选题':'练习题','tag-neutral')}</div><h3>${esc(q.title || '请根据题目作答')}</h3><div class="exam-question-content">${esc(q.content)}</div>${questionInputs(q,answers)}<div class="exam-question-footer">${sourceMarkup(q)}</div><div class="actions">${button('上一题','previous',currentIndex===0?'disabled':'')}${button('下一题','next',currentIndex===questions.length-1?'disabled':'')}</div></article><aside class="exam-sidebar"><h3>答题卡</h3><div class="exam-answer-grid">${questions.map((q,i)=>`<button type="button" data-exam-action="jump" data-index="${i}" aria-label="第 ${i+1} 题，${answers[q.id]!==undefined?'已作答':'未作答'}" ${i===currentIndex?'aria-current="step"':''} class="${answers[q.id]!==undefined?'answered':''}">${i+1}</button>`).join('')}</div><p class="save-status" data-exam-status role="status">答案已从账户恢复；修改后自动保存。</p><div class="actions">${button('立即保存','save')}${button('交卷并查看解析','confirm-submit','','button-primary')}</div><p class="small">${attempt.deadlineAt?'计时由服务器校验。到时自动尝试交卷，刷新不会重置时间。':'修改后自动保存；交卷后才显示正式答案与解析。'}</p></aside></div><section data-exam-conflict class="form-error" hidden></section><section class="exam-submit-confirm" data-submit-confirm hidden><h3>确认交卷</h3><p data-submit-count></p><p>交卷后不能继续修改本次答案。</p><div class="actions">${button('确认交卷','submit','','button-primary')}${button('继续答题','cancel-submit')}</div></section>`);
  if(controller.conflict) saveState({state:'conflict',error:controller.conflict}); else if(controller.dirty) saveState({state:'dirty'});
  void tick();
 }
 async function tick() {
  if(!controller || isFinished(controller.attempt)) return;
  const remaining=deadlineSeconds(controller.attempt.deadlineAt,Date.now()+clockOffset); const node=container.querySelector('[data-exam-clock]');
  if(node && remaining!==null) { node.textContent=`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`; node.classList.toggle('urgent',remaining<60); }
  if(remaining===0 && !submitting) { clearInterval(clock); container.querySelectorAll('[data-answer]').forEach(input=>input.disabled=true); await submitAttempt(true); }
 }
 async function submitAttempt(expired=false) {
  if(submitting) return; submitting=true;
  container.querySelectorAll('[data-answer],[data-exam-action="submit"],[data-exam-action="confirm-submit"]').forEach(b=>b.disabled=true);
  try { status(expired?'时间已到，正在交卷…':'正在保存并交卷…'); await controller.submit(); renderAttempt(); notify('交卷完成，结果已保存。'); }
  catch(error) {
   if(['EXAM_EXPIRED','ATTEMPT_SUBMITTED'].includes(error.code)) {
    try { const latest=await controller.latest(); if(isFinished(latest)) { controller.acceptLatest(latest); renderAttempt(); notify(error.message); return; } } catch { /* keep the current page for retry */ }
   }
   status(`${expired?'到时交卷暂未完成':'交卷失败'}：${error.message}。请重试或重新读取记录。`,true); notify(error.message,'error');
  }
  finally { submitting=false; container.querySelectorAll('[data-exam-action="submit"],[data-exam-action="confirm-submit"]').forEach(b=>b.disabled=false); if(!expired) container.querySelectorAll('[data-answer]').forEach(b=>b.disabled=false); }
 }
 function saveState({state,error}) {
  const labels={dirty:'有修改，等待自动保存…',saving:'正在保存答案…',saved:'答案已保存到账户',submitted:'已交卷',error:`保存失败：${error?.message || ''}。答案仍在当前页面，请重试。`,conflict:'另一页面更新了答案。当前选择已保留，请读取最新版本后确认。'};
  status(labels[state] || '',['error','conflict'].includes(state));
  if(state==='conflict') { const panel=container.querySelector('[data-exam-conflict]'); if(panel) { panel.hidden=false; panel.innerHTML='<h3>答案版本冲突</h3><p>当前输入仍保留。读取最新记录后，选择恢复账户答案，或确认合并当前答案。</p>'+button('读取最新版本','load-latest'); } }
 }
 async function loadAttempt() {
  if(!requireUser()) return;
  const id=query.get('id'); if(!id) { render(prefix()+empty('缺少练习编号','请从练习记录中重新打开。',routeLink('练习记录','exams/history'))); return; }
  const data=await api(`/exams/attempt?id=${enc(id)}`);
  const initial={...data.attempt,...(data.result?{result:data.result}:{})};
  if(data.serverTime && Number.isFinite(Date.parse(data.serverTime))) clockOffset=Date.parse(data.serverTime)-Date.now();
  controller=createAttemptController(initial,{api,onStatus:saveState}); renderAttempt(); if(!isFinished(initial) && initial.deadlineAt) clock=setInterval(()=>void tick(),1000);
 }
 async function renderCatalog() {
  const data=await api('/exams/catalog'), questions=arr(data.questions),papers=arr(data.papers);
  const filters={jobId:query.get('jobId')||'',competencyId:query.get('competencyId')||'',difficulty:query.get('difficulty')||''};
  const jobs=[...new Set(questions.map(q=>q.jobId || q.job_id).filter(Boolean))];
  const competencies=(arr(data.competencies).length?data.competencies:[...new Set(questions.map(q=>q.competencyId || q.competency_id).filter(Boolean))].map(id=>({id}))).map(c=>{const id=typeof c==='string'?c:c.id;return {id,label:competencyLabel(id,'',[c])};});
  const difficulty=[...new Set(questions.map(q=>String(q.difficulty)).filter(v=>v!=='undefined'))];
  const select=(name,label,items)=>`<label class="form-field"><span>${label}</span><select name="${name}"><option value="">全部</option>${items.map(i=>`<option value="${esc(i.id)}" ${filters[name]===String(i.id)?'selected':''}>${esc(i.label || i.title || i.id)}</option>`).join('')}</select></label>`;
  const filterForm=`<form class="exam-filters" data-exam-form="filters">${select('jobId','岗位',jobs.map(id=>({id,label:arr(catalog.CAREERS).find(c=>c.id===id)?.title || id})))}${select('competencyId','知识点',competencies.map(c=>typeof c==='string'?{id:c,label:c}:c))}${select('difficulty','难度',difficulty.map(id=>({id,label:({easy:'基础',medium:'进阶',hard:'挑战','1':'基础','2':'进阶','3':'挑战'})[id] || id})))}<button class="button button-secondary" type="submit">筛选</button></form>`;
  const available=filterQuestions(questions,filters);
  const notice=`<div class="exam-catalog-note"><p>正式题目经来源核验与两名独立教研人员签审后开放。知识训练与课程能力自检分别记录。</p><a href="#/exams/samples">先做四题独立教学样例</a></div>`;
  if(route==='papers') {
   const usable=papers.filter(p=>p.status==='published' || p.available===true);
   render(prefix()+notice+`<section class="exam-paper-list"><h2>限时模拟试卷</h2>${usable.length?usable.map(p=>`<article class="exam-paper-row"><div><h3>${esc(p.title || p.name)}</h3><p>${esc(p.description || '原创岗位模拟训练')} · ${esc(p.questionCount ?? arr(p.questionIds).length)} 题 · ${esc(p.durationMinutes || Math.round((p.durationSeconds || 0)/60))} 分钟</p></div>${button('开始限时试卷','start',`data-mode="mock" data-paper="${esc(p.id)}"`,'button-primary')}</article>`).join(''):empty('正式试卷待开放','题目仍待教研双审与发布；现在可以先做教学样例。',routeLink('体验四题样例','exams/samples','button-primary'))}</section>`); return;
  }
  render(prefix()+notice+filterForm+`<div class="exam-list-heading"><h2>专项知识练习</h2><span>当前筛选 ${available.length} 题</span></div>${available.length?`<div class="exam-question-list">${available.map(q=>`<article class="exam-catalog-row"><div><h3>${esc(q.title)}</h3><div class="exam-row-meta">${tag(({easy:'基础',medium:'进阶',hard:'挑战'})[q.difficulty] || q.difficulty,'tag-neutral')}<span>${esc(competencyLabel(q.competencyId || q.competency_id,q.competencyLabel,competencies))}</span>${sourceMarkup(q)}</div></div></article>`).join('')}</div><div class="actions">${button('开始当前专项练习','start',`data-mode="practice" data-job="${esc(filters.jobId)}" data-competency="${esc(filters.competencyId)}" data-difficulty="${esc(filters.difficulty)}"`,'button-primary')}</div>`:empty(questions.length?'当前筛选没有题目':'正式题库待教研审核',questions.length?'换一组岗位、知识点或难度，查看已发布题目。':'正式题目仍待双人签审，尚未开放计分练习。可先体验独立教学样例。',routeLink('四题教学样例','exams/samples','button-primary')+(questions.length?routeLink('重置筛选','exams') : ''))}`);
 }
 async function renderHistory() {
  if(!requireUser()) return;
  const {attempts}=await api('/exams/history');
  render(prefix()+`<h2>我的练习记录</h2>${arr(attempts).length?`<div class="exam-history-list">${attempts.map(a=>`<article class="exam-history-row"><div><h3>${esc(a.title || modeName(a.mode))}</h3><p>${esc(time(a.startedAt || a.createdAt))} · ${esc(isFinished(a)?'已交卷':'进行中')} ${a.mode==='sample'?'· 独立教学样例':''}</p></div><span>${a.score!=null?`${esc(a.score)} / 100`:'—'}</span>${routeLink(isFinished(a)?'查看结果':'恢复答题',`exams/attempt?id=${enc(a.id)}`)}</article>`).join('')}</div>`:empty('还没有练习记录','完成教学样例并保存，或开始正式专项练习后，在这里恢复和回看。',routeLink('去做教学样例','exams/samples'))}`);
 }
 async function renderWrong() {
  if(!requireUser()) return; const {questions}=await api('/exams/wrong');
  render(prefix()+`<div class="exam-list-heading"><h2>我的错题</h2>${arr(questions).length?button('再次巩固错题','start','data-mode="wrong"','button-primary'):''}</div>${arr(questions).length?arr(questions).map(q=>`<article class="exam-catalog-row"><div><h3>${esc(q.title || q.content)}</h3><p>${esc(competencyLabel(q.competencyId || q.competency_id,q.competencyLabel))}</p><p class="small">${q.wrongCount!=null?`答错 ${esc(q.wrongCount)} 次`:''}</p>${q.explanation?`<details><summary>回看解析</summary><p>${esc(q.explanation)}</p></details>`:''}</div></article>`).join(''):empty('还没有正式练习错题','正式练习交卷后，需要巩固的题目会自动汇入这里。教学样例单独记录。',routeLink('返回专项练习','exams'))}`);
 }
 async function renderAppeals() {
  if(!requireUser()) return; const {appeals}=await api('/exams/appeals');
  render(prefix()+`<h2>我的题目申诉</h2>${arr(appeals).length?appeals.map(a=>`<article class="exam-catalog-row"><div><h3>题目 ${esc(a.questionId)} · v${esc(a.questionVersion)}</h3><p>${esc(a.reason)}</p><p class="small">${esc(a.status==='resolved'?'已处理':'待处理')} · ${esc(time(a.createdAt))}</p>${a.response?`<p>教研回复：${esc(a.response)}</p>`:''}${routeLink('回看本次练习',`exams/attempt?id=${enc(a.attemptId)}`,'button-quiet button-small')}</div></article>`).join(''):empty('还没有题目申诉','正式练习交卷后，可在题目解析中提交具体争议与依据。',routeLink('练习记录','exams/history'))}`);
 }
 function renderSamples() {
  const draft=readGuestSample(), mismatch=draft && draft.sampleVersion!==sampleVersion;
  const result=sampleFeedback?{score:sampleQuestions.length?Math.round(sampleQuestions.filter(q=>sampleAnswers[q.id]===q.answer).length/sampleQuestions.length*100):0,points:sampleQuestions.filter(q=>sampleAnswers[q.id]===q.answer).length,total:sampleQuestions.length,items:sampleQuestions.map(q=>({questionId:q.id,correct:sampleAnswers[q.id]===q.answer,answer:q.answer,explanation:q.explanation}))}:null;
  render(prefix()+`<section class="sample-introduction"><h2>四题教学样例</h2><p>用四道原创情境题熟悉练习方式。题目与解析来自独立教学样例接口，不是正式招聘卷。</p><p class="small">游客答案仅保存在本机；保存到账户需要登录与主动同意。样例不计入职业能力报告。</p></section>${mismatch?`<div class="form-error"><p>本机答案来自旧版样例，请先清除旧答案，再按新版重新练习。</p>${button('清除旧样例答案','clear-sample')}</div>`:''}${sampleFeedback?resultsMarkup(sampleRecord?.attempt || {mode:'sample',questions:sampleQuestions,answers:sampleAnswers},sampleRecord?.result || result)+`<div class="actions sample-edit-actions">${button('返回修改答案','edit-sample')}${button('重新练习','clear-sample')}</div>`:`<div class="sample-questions">${sampleQuestions.map((q,i)=>`<fieldset class="exam-sample-question"><legend>${i+1}. ${esc(q.title)}</legend><p>${esc(q.content)}</p>${questionInputs(q,sampleAnswers)}</fieldset>`).join('')}</div><div class="actions">${button('查看样例解析','sample-feedback',sampleQuestions.length?'':'disabled','button-primary')}${button('清除本机样例答案','clear-sample')}</div>`}<p data-exam-status role="status" class="save-status"></p>${user?`<section class="sample-record-panel"><h3>${draft?'主动导入游客练习记录':'保存这次教学样例'}</h3><p>保存到 ${esc(user.name || user.email || '当前账户')}，服务器将重新计算样例结果。</p>${sampleSaved?'<p class="form-result" role="status">样例已保存到账户，可在练习记录中查看。</p>'+routeLink('查看练习记录','exams/history'):`<form data-exam-form="sample-record"><label class="option consent-option"><input name="consent" type="checkbox" required ${mismatch?'disabled':''}><span>我确认这些是本人的样例答案，并同意保存到当前账户的独立教学记录。</span></label><button type="submit" class="button button-primary" ${mismatch || !Object.keys(sampleAnswers).length?'disabled':''}>${draft?'同意并导入练习记录':'同意并保存样例记录'}</button><p class="exam-inline-status" data-form-status role="status"></p></form>`}</section>`:`<section class="sample-record-panel"><h3>想留下这次练习？</h3><p>注册或登录后，可以查看答案并主动同意导入。</p><div class="actions">${routeLink('邮箱注册',`register?next=${enc('exams/samples?import=1')}`,'button-primary')}${routeLink('已有账户，登录',`login?next=${enc('exams/samples?import=1')}`)}</div></section>`}`);
 }
 async function loadSamples() {
  const data=await api('/exams/samples'); sampleQuestions=arr(data.questions); sampleVersion=data.sampleVersion;
  if(typeof sampleVersion!=='string' || !sampleQuestions.length) throw new Error('样例版本或题目尚未返回，请稍后重试。');
  const draft=readGuestSample(); if(draft?.sampleVersion===sampleVersion) sampleAnswers=sanitizeAnswers(draft.answers,sampleQuestions);
  renderSamples();
 }
 async function renderAdmin() {
  if(!requireUser()) return; if(!['teacher','admin'].includes(user.role)) { render(prefix()+empty('当前账户没有题审权限','请使用获授权的教师或管理员账户。',routeLink('返回笔试中心','exams'))); return; }
  const data=await api('/admin/questions');
  render(prefix()+`<section class="exam-admin-intro"><h2>教研审核与发布</h2><p>独立求解并核对来源、答案与解析后签审。两名不同真实账户批准当前版本后，管理员才可发布；命题者不能自审。</p></section><div class="exam-admin-list">${arr(data.questions).length?data.questions.map(q=>{
   const authorId=q.author?.userId || q.authorId || q.author_id || q.createdBy;
   const reviews=arr(q.reviewer || q.reviews), approvals=reviews.filter(r=>r.decision==='approve' && (r.version==null || Number(r.version)===Number(q.version)));
   const self=authorId===user.id || q.author===user.id || arr(q.authorIds).includes(user.id);
   const reviewed=reviews.some(r=>(r.reviewerId || r.reviewer_id || r.userId)===user.id && (r.version==null || Number(r.version)===Number(q.version)));
   const approvalCount=q.approvalCount ?? q.reviewCount ?? new Set(approvals.map(r=>r.reviewerId || r.reviewer_id || r.userId)).size;
   return `<details class="exam-admin-question"><summary><span><strong>${esc(q.title)}</strong><small>v${esc(q.version)} · ${esc(({draft:'草稿',reviewed:'已审核',published:'已发布',rejected:'已驳回',unpublished:'已下架'})[q.status] || q.status)} · ${approvalCount} 次批准</small></span></summary><div class="exam-admin-body"><p>${esc(q.content)}</p><ul class="clean-list">${arr(q.options).map(o=>`<li>${esc(o.id)}. ${esc(o.text)}</li>`).join('')}</ul><p><strong>参考答案：</strong>${esc(Array.isArray(q.answer)?q.answer.join('、'):q.answer)}</p><p><strong>解析：</strong>${esc(q.explanation)}</p><div class="exam-admin-metadata"><p>作者：${esc(q.author?.name || q.authorName || q.author || authorId || '待核对')}</p><p>来源：${sourceMarkup(q)}</p><p>授权记录：${esc(q.licenseId || q.license_id || '请核对题目来源适用范围')}</p><p>质量标记：${esc(arr(q.qualityFlags || q.quality_flags).join('、') || '暂无标记')}</p></div><section><h3>真实签审记录</h3>${reviews.length?reviews.map(r=>`<p>${esc(r.reviewerName || r.reviewerId || r.reviewer_id || r.userId)} · ${esc(r.decision)} · v${esc(r.version)} · ${esc(r.notes)}</p>`).join(''):'<p>当前暂无真实签审记录。</p>'}</section>${q.status!=='published'?`<form data-exam-form="review-question" data-question="${esc(q.id)}" data-version="${esc(q.version)}"><label class="form-field"><span>审校意见与独立解题依据</span><textarea name="notes" required minlength="10" maxlength="4000"></textarea></label><label class="form-field"><span>审核决定</span><select name="decision"><option value="approve">批准当前版本</option><option value="reject">驳回，需修订</option></select></label><button type="submit" class="button button-secondary" ${self?'disabled':''}>保存真实签审</button>${self?'<p class="small">命题者不能审核自己的题目。</p>':reviewed?'<p class="small">你已审核当前版本，可更新自己的签审意见。</p>':''}<p class="exam-inline-status" data-form-status role="status"></p></form>`:''}${user.role==='admin'?(q.status==='published'?`<form data-exam-form="unpublish-question" data-question="${esc(q.id)}"><label class="form-field"><span>下架原因</span><textarea name="reason" required minlength="10" maxlength="2000"></textarea></label><button type="submit" class="button button-secondary">下架题目</button><p data-form-status role="status"></p></form>`:`<p class="small">发布资格由服务器校验来源、授权与当前版本双审记录。</p>${button('发布当前版本','publish',`data-question="${esc(q.id)}" data-version="${esc(q.version)}" ${approvalCount<2?'disabled':''}`,'button-primary')}`):''}</div></details>`;
  }).join(''):empty('没有待审核题目','录入题目后，在这里完成真实独立审校。')}</div><section class="exam-admin-appeals"><h2>题目申诉</h2>${arr(data.appeals).length?data.appeals.map(a=>`<article class="exam-catalog-row"><div><h3>${esc(a.questionTitle || a.questionId)}</h3><p>${esc(a.reason)}</p><p class="small">${esc(time(a.createdAt))} · ${esc(({open:'待处理',resolved:'已处理'})[a.status] || '待处理')}</p>${a.response?`<p>处理意见：${esc(a.response)}</p>`:''}${user.role==='admin' && a.status==='open'?`<form data-exam-form="resolve-appeal" data-appeal="${esc(a.id)}" data-revision="${esc(a.revision)}"><label class="form-field"><span>处理意见</span><textarea name="response" required minlength="10" maxlength="6000"></textarea></label><button type="submit" class="button button-secondary">保存处理意见</button><p data-form-status role="status"></p></form>`:''}</div></article>`).join(''):'<p>当前没有题目申诉。</p>'}</section>`);
 }

 container.addEventListener('input',event=>{
  const input=event.target.closest('[data-answer]'); if(!input) return;
  const id=input.dataset.answer;
  let value=input.type==='checkbox'?[...container.querySelectorAll('[data-answer]')].filter(n=>n.dataset.answer===id && n.checked).map(n=>n.value):input.value;
  if(route==='samples') { sampleAnswers[id]=value; if(!user) status(saveGuestSample(sampleVersion,sampleAnswers,sampleQuestions)?'样例答案已保存在本机':'浏览器未允许本机存储，请保持此页面继续。'); const save=container.querySelector('[data-exam-form="sample-record"] button[type="submit"]'); if(save) save.disabled=false; }
  else if(controller) { controller.setAnswer(id,value); const progress=container.querySelector('[data-progress]'); if(progress) progress.textContent=`已作答 ${answeredCount(controller.attempt.questions,controller.answers)} / ${arr(controller.attempt.questions).length} 题`; const idx=arr(controller.attempt.questions).findIndex(q=>q.id===id); const tile=container.querySelector(`[data-exam-action="jump"][data-index="${idx}"]`); if(tile) { tile.classList.toggle('answered',Array.isArray(value)?value.length>0:value!==''); tile.setAttribute('aria-label',`第 ${idx+1} 题，${(Array.isArray(value)?value.length>0:value!=='')?'已作答':'未作答'}`); } }
 },{signal:listenerAbort.signal});
 container.addEventListener('click',async event=>{
  const control=event.target.closest('[data-exam-action]'); if(!control || control.disabled) return;
  control.disabled=true;
  try {
   const action=control.dataset.examAction;
   if(action==='start') {
    if(!user) { navigate(`login?next=${enc(route==='papers'?'exams/papers':'exams')}`); return; }
    const body={mode:control.dataset.mode}; for(const [key,field] of [['jobId','job'],['competencyId','competency'],['difficulty','difficulty'],['paperId','paper']]) if(control.dataset[field]) body[key]=control.dataset[field];
    const {attempt}=await api('/exams/start',{method:'POST',body}); navigate(`exams/attempt?id=${enc(attempt.id)}`);
   } else if(action==='previous' || action==='next' || action==='jump') { currentIndex=action==='jump'?Number(control.dataset.index):currentIndex+(action==='next'?1:-1); renderAttempt(); }
   else if(action==='save') await controller.flush();
   else if(action==='confirm-submit') { const panel=container.querySelector('[data-submit-confirm]'); panel.hidden=false; panel.querySelector('[data-submit-count]').textContent=`已答 ${answeredCount(controller.attempt.questions,controller.answers)} / ${arr(controller.attempt.questions).length} 题。${arr(controller.attempt.questions).length-answeredCount(controller.attempt.questions,controller.answers)} 题尚未作答。`; panel.scrollIntoView({block:'nearest'}); panel.querySelector('button').focus(); }
   else if(action==='cancel-submit') container.querySelector('[data-submit-confirm]').hidden=true;
   else if(action==='submit') await submitAttempt();
   else if(action==='load-latest') { latestConflict=await controller.latest(); const panel=container.querySelector('[data-exam-conflict]'); panel.innerHTML=`<h3>已读取最新版本</h3><p>账户中已作答 ${answeredCount(latestConflict.questions,latestConflict.answers)} 题；当前输入仍保留。</p><details><summary>比较账户中的答案</summary><pre>${esc(JSON.stringify(latestConflict.answers || {},null,2))}</pre></details><div class="actions">${button('使用账户答案','restore-latest')}${!isFinished(latestConflict)?button('确认保留当前答案并保存','merge-latest'):''}</div>`; }
   else if(action==='restore-latest' || action==='merge-latest') { controller.acceptLatest(latestConflict,action==='merge-latest'); renderAttempt(); if(action==='merge-latest') await controller.flush(); }
   else if(action==='sample-feedback') { sampleFeedback=true; renderSamples(); }
   else if(action==='edit-sample') { sampleFeedback=false;sampleSaved=false;sampleRecord=null;renderSamples(); }
   else if(action==='clear-sample') { clearGuestSample(); sampleAnswers={};sampleFeedback=false;sampleSaved=false;sampleRecord=null;renderSamples(); }
   else if(action==='publish') { await api('/admin/questions/publish',{method:'POST',body:{questionId:control.dataset.question,version:Number(control.dataset.version)}}); notify('题目已发布。'); await renderAdmin(); }
  } catch(error) { status(error.message,true); notify(error.message,'error'); }
  finally { if(control.isConnected) control.disabled=false; }
 },{signal:listenerAbort.signal});
 container.addEventListener('submit',async event=>{
  const form=event.target.closest('[data-exam-form]'); if(!form) return; event.preventDefault();
  const values=new FormData(form),submit=form.querySelector('button[type="submit"]'),node=form.querySelector('[data-form-status]'); submit.disabled=true;if(node) node.textContent='正在保存…';
  try {
   const kind=form.dataset.examForm;
   if(kind==='filters') { const params=new URLSearchParams([...values].filter(([,v])=>v)); navigate(`exams${params.size?'?'+params:''}`); }
   else if(kind==='appeal') { await api('/exams/appeal',{method:'POST',body:{questionId:form.dataset.question,attemptId:form.dataset.attempt,reason:String(values.get('reason')).trim()}}); node.textContent='申诉已提交，教研人员将按实际审核流程处理。'; form.querySelector('textarea').value=''; }
   else if(kind==='sample-record') {
    if(!values.get('consent')) throw new Error('请确认本人答案并主动同意保存。');
    const draft=readGuestSample(); if(draft && draft.sampleVersion!==sampleVersion) throw new Error('旧版样例答案不能导入，请先清除并重新练习。');
    const answers=sanitizeAnswers(sampleAnswers,sampleQuestions); if(!Object.keys(answers).length) throw new Error('请先完成至少一道样例题。');
    sampleRecord=await api('/exams/sample-record',{method:'POST',body:{sampleVersion,answers}}); clearGuestSample(); sampleSaved=true;sampleFeedback=true;renderSamples(); notify('独立教学样例已保存到账户。');
   } else if(kind==='review-question') { await api('/admin/questions/review',{method:'POST',body:{questionId:form.dataset.question,version:Number(form.dataset.version),decision:String(values.get('decision')),notes:String(values.get('notes')).trim()}}); notify('真实签审记录已保存。'); await renderAdmin(); }
   else if(kind==='unpublish-question') { await api('/admin/questions/unpublish',{method:'POST',body:{questionId:form.dataset.question,reason:String(values.get('reason')).trim()}}); notify('题目已下架。'); await renderAdmin(); }
   else if(kind==='resolve-appeal') { await api('/admin/questions/appeals/resolve',{method:'POST',body:{appealId:form.dataset.appeal,revision:Number(form.dataset.revision),response:String(values.get('response')).trim()}}); notify('申诉处理意见已保存。'); await renderAdmin(); }
  } catch(error) { if(node) { node.textContent=error.message; node.classList.add('error'); } notify(error.message,'error'); }
  finally { if(submit.isConnected) submit.disabled=false; }
 },{signal:listenerAbort.signal});
 const unload=event=>{ if(controller?.dirty) { event.preventDefault(); event.returnValue=''; } };
 globalThis.addEventListener?.('beforeunload',unload,{signal:listenerAbort.signal});
 render(prefix()+'<div class="exam-loading" role="status" aria-busy="true"><div></div><div></div><div></div><p>正在读取题目与记录…</p></div>');
 try { if(route==='attempt') await loadAttempt(); else if(route==='samples') await loadSamples(); else if(route==='history') await renderHistory(); else if(route==='wrong') await renderWrong(); else if(route==='appeals') await renderAppeals(); else if(route==='admin') await renderAdmin(); else if(route==='' || route==='papers') await renderCatalog(); else render(prefix()+empty('未找到这个笔试页面','请回到笔试中心继续。',routeLink('笔试中心','exams'))); }
 catch(error) { render(prefix()+empty('暂时无法读取笔试内容',error.message,button('重新加载','reload')+routeLink('返回课程中心','courses'))); notify(error.message,'error'); }
 container.addEventListener('click',event=>{ if(event.target.closest('[data-exam-action="reload"]')) navigate(`exams${route?'/'+route:''}${query.size?'?'+query:''}`); },{signal:listenerAbort.signal});
 return {async destroy(){ if(controller) await controller.destroy(); disposed=true; clearInterval(clock);listenerAbort.abort(); }};
}
