// Platform-only journey behavior. Server facts stay in the course response.
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const list = value => Array.isArray(value) ? value : [];
const DOCS = ['brief','research','prd','review','retro'];
const VIEWS = ['overview','chat','docs','data','lab','tasks','knowledge','report'];
const EXPLORATION = ['observation','question','proposal','reflection'];
export const GUEST_EXPLORATION_KEY = 'first-shift:v14:exploration';
export const activityDocument = id => ({'problem-to-task':'brief','evidence-and-context':'research','tool-contract':'prd','evaluation-and-decision':'review'})[id];
export function safeNext(value, fallback = 'learning') {
 if (typeof value !== 'string' || /[\\\s<>"']/.test(value) || !/^(?:home|careers|career\/[^/?#]+|courses|course\/[^/?#]+|explore\/ai-pm|improve\/ai-pm|project\/ai-pm|lesson\/[^/?#]+|assessment(?:\/(?:pre|post))?|learning(?:\/[^/?#]+)?|workspace|portfolio|evidence\/[^/?#]+|exams(?:\/[^/?#]+)?|training|cases|case\/[^/?#]+|profile|transfer)(?:\?[^#]*)?$/.test(value)) return fallback;
 return value;
}
export function workspaceTarget(query, fallback = 1) {
 const raw=query.get('day'); const day=/^[1-5]$/.test(raw || '') ? Number(raw) : Math.min(5,Math.max(1,Number(fallback)||1));
 const view=query.get('view'); const doc=query.get('doc'); const role=query.get('role');
 return {initialDay:day,initialView:VIEWS.includes(view)?view:DOCS.includes(doc)?'docs':'overview',...(DOCS.includes(doc)?{initialDoc:doc}:{}),...(['manager','developer','designer','business','mentor','user'].includes(role)?{initialRole:role}:{})};
}
export function diagnosticRecommendations(lessons, state = {}, map = {}) {
 return lessons.map(lesson => {
  const ids=list(map[lesson.id]),items=ids.map(id=>list(state.pretest?.items).find(i=>i.questionId===id));
  const status=list(state.lessonIds).includes(lesson.id)?'read':ids.length && items.every(i=>i?.correct===true)?'mastered':items.some(i=>i?.correct===false)?'recommended':'unassessed';
  return {...lesson,status};
 });
}
export function courseComplete(course, lessons, map) {
 return [1,2,3,4,5].every(d=>list(course?.completedDays).map(Number).includes(d)) && !!course?.state?.posttest && diagnosticRecommendations(lessons,course.state,map).every(l=>l.status==='read' || l.status==='mastered');
}
export function isFamiliar(course) {
 const s=course?.state || {};
 return list(course?.completedDays).length>0 || list(course?.runs).length>0 || (list(course?.messages).length>0 && s.journey?.intent!=='explore') || Object.values(s.docs || {}).some(v=>typeof v==='string' && v.trim()) || Number(s.activeDay)>1;
}
export function nextLearningStep(course) {
 const state=course?.state || {},done=list(course?.completedDays).map(Number),day=[1,2,3,4,5].find(d=>!done.includes(d));
 if (!day) return state.posttest ? {message:'整理关键判断与修订依据，形成自己的作品。',label:'阅读与修订作品',path:'portfolio'} : {message:'五天作品已保存，可以回看方法的运用。',label:'完成后测',path:'assessment/post'};
 if (isFamiliar(course) || state.journey?.orientationSeen) return {message:`继续第 ${day} 天，查看目标、材料与交付。`,label:`继续第 ${day} 天项目`,path:`workspace?day=${day}&view=overview`};
 if(state.journey?.intent==='explore')return {message:'继续你的观察、追问与提案，再决定想练什么。',label:'继续岗位短体验',path:'explore/ai-pm'};
 return state.pretest || state.diagnosticSkipped ? {message:'先认识产品、用户与这次工作的职责。',label:'领取项目任务',path:'project/ai-pm'} : {message:'可以先诊断基础，也可以直接进入项目。',label:'选择学习起点',path:'improve/ai-pm',optionalPre:true};
}
function explorationFields(raw) {
 return Object.fromEntries(EXPLORATION.filter(k=>typeof raw?.[k]==='string').map(k=>[k,raw[k].slice(0,4000)]));
}
export function readGuestExploration(storage) {
 try { const s=storage ?? globalThis.sessionStorage; const raw=JSON.parse(s.getItem(GUEST_EXPLORATION_KEY)); return raw && raw.version===1 ? explorationFields(raw.exploration) : null; } catch { return null; }
}
export function saveGuestExploration(draft, storage) {
 try { (storage ?? globalThis.sessionStorage).setItem(GUEST_EXPLORATION_KEY,JSON.stringify({version:1,exploration:explorationFields(draft)})); } catch { throw new Error('本页暂存不可用。文字仍在当前页面，请复制后保存。'); }
}
export function clearGuestExploration() { try { globalThis.sessionStorage.removeItem(GUEST_EXPLORATION_KEY); } catch {} }
export function importExploration(journey = {}, draft = {}) {
 const fields=explorationFields(draft),existing=journey.exploration || {};
 if(Object.entries(fields).some(([k,v])=>v.trim() && existing[k]?.trim() && v!==existing[k]))throw new Error('账户已有探索稿，不能覆盖。请比较两份文字后，自行合并到账号稿。');
 return {...journey,intent:journey.intent || 'explore',exploration:{...existing,...Object.fromEntries(Object.entries(fields).filter(([,v])=>v.trim()))}};
}
export function createJourneyWriter({api,onRecord = ()=>{}}) {
 return {async write(build) {
  const record=await api('/courses/ai-pm/state');const state=typeof build==='function'?build(record):build;
  const result=await api('/courses/ai-pm/state',{method:'PUT',body:{revision:record.revision,state}});onRecord(result);return result;
 }};
}
export function activityPatch(record, options) {
 const {lessonId,draft='',revised='',expectedActivity,merge=false,docKey,title,expectedDocument}=options;
 const journey=record.state?.journey || {},activities=journey.activities || {},current=activities[lessonId];
 if(JSON.stringify(current ?? null)!==JSON.stringify(expectedActivity ?? null))throw new Error('这篇练习在其他页面更新了。输入仍保留，请重新读取原稿并比较。');
 const next={draft:current?.draft || draft,revised,merged:false};
 if(!next.draft.trim())throw new Error('请先写自己的判断，再保存原稿。');
 if(next.draft.length>8000 || revised.length>8000)throw new Error('练习稿最多8000字，请整理后保存。');
 const patch={journey:{...journey,activities:{...activities,[lessonId]:next}}};
 if(merge) {
  if(!DOCS.includes(docKey))throw new Error('未找到对应项目文档。');
  const document=record.state?.docs?.[docKey] || '';
  if(document!==expectedDocument)throw new Error('项目文档在其他页面更新了。请重新查看合并预览。');
  const entry=`### 微课练习：${title}\n${(revised || next.draft).trim()}`;
  const merged=document.includes(entry)?document:`${document}${document?'\n\n':''}${entry}`;
  if(merged.length>20000)throw new Error('文档容量不足，请先在工作台整理原文。练习稿仍保留。');
  patch.docs={[docKey]:merged};next.merged=true;
 }
 return patch;
}
export function sceneFrames(scenes) {
 return list(scenes).flatMap(scene=>list(scene.lines).filter(line=>typeof line==='string' && line.trim()).map(line=>({...scene,line:line.trim()})));
}
export function sceneMarkup(frames, index = 0) {
 if(!frames.length)return '<p>项目介绍暂未加载，请刷新重试。也可以直接打开工作台。</p>';
 const i=Math.min(frames.length-1,Math.max(0,index)),f=frames[i];
 return `<section class="journey-scene" aria-label="项目入场" data-scene-id="${esc(f.id)}"><img class="scene-background" src="${esc(f.background)}" alt="校园助手教学工作场景"><div class="scene-top"><h2>${esc(f.title)}</h2><button class="button scene-skip" type="button" data-action="scene-skip">跳过介绍，进入任务</button></div><img class="scene-portrait" src="${esc(f.portrait)}" alt="${esc(f.speaker)} · ${esc(f.role)}"><div class="scene-dialogue"><div class="scene-speaker"><strong>${esc(f.speaker)}</strong><span>${esc(f.role)}</span></div><p class="scene-line" tabindex="-1" aria-live="polite">${esc(f.line)}</p><div class="scene-controls"><button class="button button-secondary button-small" type="button" data-action="scene-prev" ${i===0?'disabled':''}>上一句</button><span>${i+1} / ${frames.length}</span><button class="button button-primary" type="button" data-action="scene-next">${i===frames.length-1?'进入工作台':'下一句'}</button><button class="button button-quiet button-small" type="button" data-action="scene-replay">从头回看</button></div></div></section>`;
}
export function reportJobMarkup(job, stale = false) {
 if(!job && !stale)return '';
 const status=job?.status || 'pending',busy=status==='running';
 const label=stale?'作品已有更新，可重新生成反馈。':({pending:'作品和答案已保存，学习反馈待生成。',running:'作品和答案已保存，正在生成学习反馈。',failed:'作品和答案已保存，学习反馈暂未生成。',ready:'本次学习反馈已生成。'})[status] || '作品已保存。';
 return `<section class="report-job" role="status"><h2>${esc(label)}</h2>${job?.message?`<p>${esc(job.message)}</p>`:''}<div class="actions">${status==='ready' && !stale?'':`<button class="button button-secondary" type="button" data-action="retry-report" ${busy?'disabled':''}>${busy?'正在生成…':'重新生成学习反馈'}</button>`}${busy?'<button class="button button-quiet" type="button" data-action="reload">查看最新状态</button>':''}<a class="button button-quiet" href="#/portfolio">阅读已保存作品</a></div></section>`;
}
export function evidenceTarget(evidence, course = {}) {
 const id=evidence?.id || '',key=evidence?.docKey || id.match(/(?:^doc[s]?[.:/-]|:doc:)(brief|research|prd|review|retro)/)?.[1];
 if(DOCS.includes(key))return `workspace?day=${DOCS.indexOf(key)+1}&view=docs&doc=${key}`;
 if(list(course.runs).some(r=>r.id===id))return 'workspace?day=4&view=lab';
 if(list(course.messages).some(m=>m.id===id))return 'workspace?day=2&view=chat';
 return null;
}
export function activityMarkup(lesson, saved = {}, values = {}, templates = {}) {
 const a=lesson.activity || lesson.practice || {},key=a.docKey || a.targetDoc || a.documentKey || activityDocument(lesson.id),title=templates[key]?.title || '项目文档';
 const original=values.draft ?? saved.draft ?? '',revised=values.revised ?? saved.revised ?? '';
 return `<section class="practice-area activity-work" id="lesson-activity"><h2>${esc(a.title || '做一份自己的工作材料')}</h2><p>${esc(a.prompt || lesson.practice?.prompt || '')}</p><form data-form="lesson-activity" data-lesson="${esc(lesson.id)}"><label class="form-field"><span>我的第一稿${saved.draft?' · 已保存原稿':''}</span><textarea name="draft" maxlength="8000" required ${saved.draft?'readonly':''}>${esc(original)}</textarea></label><details class="activity-criteria" ${original?'open':''}><summary>写完后，对照核查标准</summary><ul class="clean-list">${list(a.criteria || a.reviewCriteria || a.checkpoints).map(c=>`<li>${esc(typeof c==='string'?c:c.label || c.title || c.description)}</li>`).join('')}</ul><p>${esc(a.review || lesson.practice?.review || '')}</p><label class="form-field"><span>对照后的修订稿（可选）</span><textarea name="revised" maxlength="8000" placeholder="保留原稿，在这里写新的判断与修改理由。">${esc(revised)}</textarea></label></details><div class="form-error" data-form-error role="alert" hidden></div><div class="form-result" data-form-result role="status" hidden></div><div class="actions"><button class="button button-secondary" type="submit">保存原稿与修订</button><button class="button button-primary" type="button" data-action="preview-activity" data-lesson="${esc(lesson.id)}">预览合并到${esc(title)}</button></div><p class="small">合并会追加到已有文档。确认前请查看原文和追加内容。</p><div data-activity-preview></div></form></section>`;
}
export function improvementMarkup(recommendations,{diagnosed = false} = {}) {
 const names={mastered:'诊断已掌握 · 可免读',read:'已读记录保留',recommended:'建议补这一课',unassessed:'未诊断 · 按需补充'};
 return `<section class="improvement-start"><h2>选择你的学习起点</h2><p>用几道情境题了解基础，或先进入项目，遇到需要的方法再补课。</p><div class="actions"><a class="button button-primary" href="#/assessment/pre">${diagnosed?'查看诊断记录':'做可选基础诊断'}</a><a class="button button-secondary" href="#/project/ai-pm">先进入项目</a></div></section><section class="content-section"><h2>按知识点准备</h2><div class="method-list">${recommendations.map(l=>`<article><div><h3>${esc(l.title)}</h3><p>${esc(names[l.status])}</p></div><a class="button button-secondary button-small" href="#/lesson/${encodeURIComponent(l.id)}">${l.status==='mastered' || l.status==='read'?'按需回看':'阅读方法'}</a></article>`).join('')}</div><p class="small">免读依据来自已保存的诊断结果；阅读记录保持原样。</p></section>`;
}
export function explorationMarkup(task, draft = {}, {user,traceIndex = 0,guest = null,step = 0,messages = [],chatBusy = false,chatSaved = false,chatError = ''} = {}) {
 const lines=list(task.exampleTrace),i=Math.min(Math.max(0,traceIndex),Math.max(0,lines.length-1)),current=Math.min(3,Math.max(0,step)),key=EXPLORATION[current];
 const labels=['观察与依据','自由追问','小改动提案','兴趣与反思'];
 const loginNext=encodeURIComponent(`explore/ai-pm?step=${current}`);
 const recent=list(messages).filter(m=>m.role==='user' && typeof m.reply==='string').slice(-6);
 const conversation=recent.length?`<div class="exploration-conversation" aria-label="我与小雨最近的对话">${recent.map(m=>`<article><h3>我的追问</h3><p>${esc(m.content)}</p><h3>小雨 · 教学用户</h3><p>${esc(m.reply)}</p></article>`).join('')}</div>`:`<p class="exploration-chat-empty">${user?'还没有与小雨交流。写下你想了解的具体问题，她会结合教学情境回答。':'登录后，在这里向教学角色小雨自由提问。'}</p>`;
 const roleLink=user?'':`<a class="button button-secondary" href="#/login?next=${loginNext}">登录后与小雨对话</a>`;
 const replay=`<div class="teaching-replay"><div class="replay-person"><img src="./assets/narrative/student-xiaoyu.webp" alt="教学用户小雨"><div><strong>教学样例回放 · 预先编写</strong><p>小雨 · 准备报名的本科生</p></div></div><p aria-live="polite">${esc(lines[i] || '回放暂未加载，请刷新课程资料。')}</p><div class="actions"><button class="button button-secondary button-small" data-action="trace-prev" ${i===0?'disabled':''}>回放上一步</button><button class="button button-secondary button-small" data-action="trace-next" ${i>=lines.length-1?'disabled':''}>回放下一步</button><span class="small">${lines.length?i+1:0} / ${lines.length}</span></div></div>`;
 const materials=[`<h2>先看她怎么开始</h2><p>${esc(task.scenario)}</p>${replay}`,`<h2>向小雨问一个具体问题</h2><div class="replay-person"><img src="./assets/narrative/student-xiaoyu.webp" alt="教学用户小雨"><p>试着问她当时怎么做、在哪一步停下。也可以继续追问，让下一次判断有依据。</p></div>${conversation}${roleLink}<details><summary>回看教学样例</summary>${replay}</details>`,`<h2>让你的改动看得见</h2><p>先提出一项小改动。描述学生会看到什么，再写清需要谁配合、下一次怎样观察。</p><div class="proposal-preview"><strong>校园助手 · 入口草图</strong><p data-proposal-preview>${esc(draft.proposal || '你的提案会显示在这里。')}</p><span class="small">预览展示你的文字；效果由后续观察确认。</span></div>`,`<h2>回看刚才做过的工作</h2><dl class="exploration-recap">${['observation','question','proposal'].map((k,n)=>`<div><dt>${labels[n]}</dt><dd>${esc(draft[k] || '你可以回到这一步补充，也可先记录感受。')}</dd></div>`).join('')}</dl>`][current];
 return `<nav class="exploration-progress" aria-label="岗位体验进度">${labels.map((label,n)=>`<button type="button" data-action="exploration-step" data-step="${n}" ${n===current?'aria-current="step"':''}><span>${n+1}</span>${label}</button>`).join('')}</nav><section class="explore-bench"><div class="explore-material">${materials}<details class="content-section"><summary>回看岗位与产品说明</summary>${list(task.roleIntro).map(x=>`<p>${esc(x)}</p>`).join('')}<p>${esc(task.productIntro)}</p></details></div><form data-form="${current===1 && user?'exploration-chat':'exploration'}" class="exploration-editor"><h2>${esc(labels[current])}</h2><p class="exploration-step-count">第 ${current+1} / 4 步 · 可以自由前进或回看</p><label class="form-field"><span>${esc(task[key+'Prompt'] || labels[current])}</span><textarea name="${key}" maxlength="4000" rows="8">${esc(draft[key])}</textarea></label><div class="form-error" data-form-error role="alert" ${chatError && current===1?'':'hidden'}>${current===1?esc(chatError):''}</div><div class="form-result" data-form-result role="status" ${chatBusy && current===1?'':'hidden'}>${chatBusy && current===1?(chatSaved?'追问稿已保存，小雨正在回复…':'正在保存追问稿…'):''}</div><div class="actions">${current===1 && user?`<button class="button button-primary" type="submit" ${chatBusy?'disabled':''}>${chatBusy?'小雨正在回复…':'发送给小雨'}</button>`:''}<button class="button button-secondary" type="button" data-action="exploration-step" data-step="${current-1}" ${current===0?'disabled':''}>上一步</button>${current<3?`<button class="button button-primary" type="button" data-action="exploration-step" data-step="${current+1}">下一步</button>`:user?'<a class="button button-primary" href="#/improve/ai-pm">我想继续提升</a>':`<a class="button button-primary" href="#/login?next=${loginNext}">登录并保留探索</a>`}${current===1 && user?'':`<button class="button button-quiet" type="submit">${user?'保存到我的账户':'暂存这次探索'}</button>`}</div><p class="small">${user?(current===1?'发送前保存追问稿；交流记录会保留在本人的后续项目中。':'输入在本页保留，点击保存可回到账户继续。'):'输入在本标签页暂存，登录后由你确认导入。'}</p>${!user && current<3?`<a class="text-link" href="#/login?next=${loginNext}">登录并保留探索</a>`:''}</form></section>${user && guest && Object.values(guest).some(v=>v.trim())?`<section class="exploration-import"><h2>这页还有一份访客探索稿</h2><details><summary>比较访客文字</summary>${EXPLORATION.filter(k=>guest[k]).map(k=>`<p class="document-content">${esc(guest[k])}</p>`).join('')}</details><form data-form="import-exploration"><label class="option"><input type="checkbox" name="confirm" required><span>我确认将本页访客稿导入当前账户，保留账户已有文字。</span></label><div class="form-error" data-form-error role="alert" hidden></div><button class="button button-secondary" type="submit">确认导入访客稿</button></form></section>`:''}`;
}
export function portfolioMarkup(course, templates = {}, draft) {
 const state=course?.state || {},docs=state.docs || {},summary=draft ?? state.journey?.portfolio ?? '';
 return `<article class="portfolio-reading"><p class="portfolio-context">校园助手 · 原创教学情境 / 个人项目作品</p><h2>我的项目陈述</h2><form data-form="portfolio"><label class="form-field"><span>问题、职责、关键判断、修改依据、结果与限制、个人反思</span><textarea name="portfolio" maxlength="6000" rows="12" placeholder="挑一次具体判断：你发现什么，如何取舍，哪条意见让你修改，核查结果怎样，仍有什么限制。">${esc(summary)}</textarea></label><div class="form-error" data-form-error role="alert" hidden></div><div class="form-result" data-form-result role="status" hidden></div><button type="submit" class="button button-primary">保存作品陈述</button></form><section class="content-section"><h2>原始工作材料</h2>${DOCS.map((key,i)=>`<section class="portfolio-document"><div class="section-top"><h3>${esc(templates[key]?.title || key)}</h3><a class="text-link" href="#/workspace?day=${i+1}&view=docs&doc=${key}">继续编辑</a></div>${docs[key]?.trim()?`<div class="portfolio-text">${esc(docs[key])}</div>`:'<p>尚未保存这份文档，可从对应任务开始写。</p>'}</section>`).join('')}</section><div class="actions"><a class="button button-secondary" href="#/learning/reports">查看学习反馈与依据</a><button class="button button-secondary" data-action="export">下载原始学习档案</button></div></article>`;
}
