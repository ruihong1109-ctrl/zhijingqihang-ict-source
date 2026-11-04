import {CAREERS,getCase} from './careers.js';
import {loadStore,saveStore,startRun,getActiveRun,setActiveRun,updateProfile} from './career-store.js';
import {CAREER_PEOPLE} from './cases/people.js';
import {initializeCareerRun,getCareerTask,getCareerGate,getCareerGuidance,applyCareerEvent,exportCareerRecord,reviewCareerDocument,CAREER_TEMPLATES,FIELD_IDS,OPERATION_DEFAULTS,OPERATION_MATERIALS} from './cases/career-engine.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=v=>JSON.parse(JSON.stringify(v));
const $=id=>document.getElementById(id),root=$('route-root');
const params=new URLSearchParams(location.search),caseId=params.get('case'),definition=getCase(caseId);
let store=loadStore(),run=null,feedback=null,mentorTrigger=null,docOpen=false,sequence=0;
function status(message){$('save-status').textContent=message;}
function persist(){
  const latest=loadStore();
  if(latest.migration?.blockedWrite){status(latest.migration.error||'原始存档需要恢复，当前输入仍在此页。');return false;}
  latest.runs[run.runId]=run;latest.activeRunId=run.runId;
  // Keep names and other runs saved in another tab; only this run belongs to this editor.
  store=latest;const result=saveStore(store);
  status(result.ok?'本次工作已保存':result.error||'保存未成功，请导出当前记录。');return result.ok;
}
function send(event,{render=true,focus=false}={}){
  if(['operation-edit','document-edit','decision-draft'].includes(event.type)){feedback=null;$('career-feedback')?.remove();}
  const result=applyCareerEvent(run,{...event,id:event.id||`${run.runId}-${Date.now()}-${++sequence}`,runId:run.runId,taskId:run.currentTaskId});
  if(result.reply||result.error)feedback={ok:result.ok,text:result.reply||result.error};
  persist();if(render)renderRoute(focus);else updateGate();return result;
}
function citations(task,selected=[],prefix='decision'){
  return `<fieldset class="choice-list"><legend>这次依据哪条材料？</legend><div class="citation-picker">${task.materials.map((m,i)=>`<label><input type="checkbox" name="${prefix}-citation" value="${esc(m.id)}" ${selected.includes(m.id)?'checked':''}><span>材料${i+1}：${esc(m.text)}</span></label>`).join('')}</div></fieldset>`;
}
function checked(name){return [...root.querySelectorAll(`input[name="${name}"]:checked`)].map(el=>el.value);}
function input(id,label,value,type='text',extra=''){
  return `<label for="${id}">${esc(label)}</label><input id="${id}" type="${type}" value="${esc(value)}" ${extra}>`;
}
function toolInput(task){return run.careerData.operations[task.id]?.input||clone(OPERATION_DEFAULTS[task.operationKind]);}
const groupNames={activation:'未激活 · 培训与建单',escalation:'故障升级 · 研发排查',renewal:'续约 · 价值复盘'};
function operationHTML(task){
  const kind=task.operationKind,value=toolInput(task),op=run.careerData.operations[task.id];
  let controls='';
  // Whole-company counts use a numeric keyboard and digit validation. Chromium's
  // native number spinner can restore an obsolete scroll position on blur after
  // a full-page capture, moving the submit button during a single pointer click.
  if(kind==='pm')controls=`<div class="tool-grid"><div>${input('metric-numerator','首次建单企业数',value.numerator,'text','inputmode="numeric" pattern="[0-9]+" required title="请输入整数企业数"')}</div><div>${input('metric-denominator','新增试用企业数',value.denominator,'text','inputmode="numeric" pattern="[0-9]+" required title="请输入整数企业数"')}</div></div><label for="metric-unit">统计单位</label><select id="metric-unit"><option value="企业" ${value.unit==='企业'?'selected':''}>按企业ID去重的企业数</option><option value="事件" ${value.unit==='事件'?'selected':''}>事件次数</option></select>`;
  if(kind==='design')controls=`<p>用“上移／下移”调整顺序，再运行预览。</p><ol class="order-list">${value.order.map((id,i)=>`<li><span>${i+1}. ${esc(({role:'选择角色',scope:'设置权限范围',preview:'预览受影响成员',confirm:'确认并保存'})[id]||id)}</span><div class="order-controls"><button type="button" data-move="${i}" data-direction="-1" ${i===0?'disabled':''} aria-label="上移${esc(id)}">上移</button><button type="button" data-move="${i}" data-direction="1" ${i===value.order.length-1?'disabled':''} aria-label="下移${esc(id)}">下移</button></div></li>`).join('')}</ol>`;
  if(kind==='dev')controls=`<p class="tool-example">function canCreate(user) { return Boolean(下面的条件); }<br>可使用 user?.permissions?.includes('create') 检查权限，并用 user.active === true 检查停用状态。</p><label for="dev-condition">修改返回条件</label><textarea class="code-input" id="dev-condition" spellcheck="false">${esc(value.condition)}</textarea><p class="document-note">本练习运行预置条件用例。输入仅解析题面中的条件形式，不执行任意脚本。</p>`;
  if(kind==='ops')controls=`<div class="tool-grid">${['a','b','c'].map(id=>`<div><label for="group-${id}">${id.toUpperCase()}客户的分组</label><select id="group-${id}"><option value="">请按材料分组</option>${Object.entries(groupNames).map(([k,label])=>`<option value="${k}" ${value.groups[id]===k?'selected':''}>${esc(label)}</option>`).join('')}</select></div>`).join('')}</div>${Object.entries(groupNames).map(([k,label])=>`<section class="plan-row"><h3>${esc(label)}</h3><div class="tool-grid"><div>${input('owner-'+k,'谁负责',value.plans[k]?.owner||'')}</div><div>${input('day-'+k,'多少天内更新',value.plans[k]?.day||1,'number','min="1" max="7" step="1"')}</div></div>${input('action-'+k,'具体跟进动作',value.plans[k]?.action||'')}</section>`).join('')}`;
  if(kind==='hr')controls=`<fieldset class="choice-list"><legend>邀请哪些候选人继续核实？</legend><div class="candidate-list">${[['A','有客户问题记录与表格分析实例'],['B','知名院校，尚无岗位任务实例'],['C','有同类任务实例，需核实本人动作']].map(([id,label])=>`<label><input type="checkbox" name="candidate" value="${id}" ${value.selected.includes(id)?'checked':''}><span>候选人${id}：${esc(label)}</span></label>`).join('')}</div></fieldset><label for="hr-slot">候选人与面试官的共同时间</label><select id="hr-slot"><option value="">选择面试时段</option><option value="wed-10" ${value.slot==='wed-10'?'selected':''}>周三10点</option><option value="thu-14" ${value.slot==='thu-14'?'selected':''}>周四14点</option></select><label for="hr-reason">依据哪项岗位任务，还需核实什么？</label><textarea id="hr-reason">${esc(value.reason)}</textarea>`;
  if(kind==='brand')controls=`<label for="brand-headline">活动页主信息与行动</label><textarea id="brand-headline">${esc(value.headline)}</textarea>${input('brand-campaign','同一活动名（英文小写）',value.campaign)}${[['media','行业媒体'],['search','搜索广告'],['email','定向邮件']].map(([id,label])=>`<section class="plan-row"><h3>${esc(label)}</h3><div class="tool-grid"><div>${input('budget-'+id,'预算（元）',value.budget[id],'number','min="0" step="1"')}</div><div>${input('utm-'+id,'utm_source',value.utm[id])}</div></div></section>`).join('')}<p class="document-note">每条渠道链接会带上真实参数预览；使用示例域名，未进行实际投放。</p>`;
  return `<section id="career-operation"><p class="work-step">先动手处理同事交来的工作</p><h2>${esc(({pm:'核对首次建单率',design:'排列权限配置流程',dev:'修复空值与权限判断',ops:'分组与跟进计划',hr:'筛选材料与排期',brand:'活动主信息、预算与渠道'})[kind])}</h2><p class="tool-example">${esc(OPERATION_MATERIALS[kind])}</p><form id="operation-form">${controls}<div class="actions"><button class="primary" type="submit">${esc(({pm:'核算这份口径',design:'运行流程预览',dev:'运行五个测试',ops:'检查跟进队列',hr:'检查筛选与面试安排',brand:'核算并预览渠道链接'})[kind])}</button></div></form><div id="operation-result">${operationResult(op)}</div></section>`;
}
function operationResult(op){
  if(!op?.check)return '';
  const current=op.checkedRevision===op.revision,res=op.check.result;
  let html=`<div class="feedback ${current&&op.check.ok?'success':'error'}"><strong>${current?op.check.ok?'本次操作检查通过':'这次还需要修改':'输入已修改，先前结果需要重新运行'}</strong>${!op.check.ok?`<ul>${op.check.issues.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}`;
  if(res.steps)html+=`<div class="preview-flow" aria-label="本次流程预览">${res.steps.map(s=>`<span>${esc(s.index+'. '+s.label)}</span>`).join('')}</div><p>${res.states.map(esc).join('；')}</p>`;
  if(res.tests)html+=`<table class="result-table"><caption>本次条件实际运行结果</caption><thead><tr><th>用例</th><th>预期</th><th>实际</th><th>结果</th></tr></thead><tbody>${res.tests.map(t=>`<tr><td>${esc(t.name)}</td><td>${esc(t.expected)}</td><td>${esc(t.error||t.actual)}</td><td>${t.passed?'通过':'未通过'}</td></tr>`).join('')}</tbody></table>`;
  if('rate' in res)html+=`<p>${esc(res.numerator)} / ${esc(res.denominator)} = ${Number.isFinite(res.rate)?res.rate.toFixed(1)+'%':'需要有效数字'}（${esc(res.unit)}）</p>`;
  if(res.queue)html+=`<ul>${res.queue.map(p=>`<li>${esc(p.customer)}客户：${esc(groupNames[p.group]||'未分组')}，${esc(p.owner||'未定负责人')}负责${esc(p.action||'待定动作')}，${esc(p.day||'?')}天内更新。</li>`).join('')}</ul>`;
  if(res.notice)html+=`<ul>${res.notice.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`;
  if(res.urls)html+=`<h3>${esc(res.headline)}</h3><p>按钮：预约演示</p><p>预算合计 ${esc(res.total)} 元；剩余 ${esc(res.balance)} 元</p>${res.urls.map(p=>`<p class="result-link">${esc(p.channel)}（${esc(p.budget)}元）：${esc(p.url)}</p>`).join('')}`;
  return html+'</div>';
}
function decisionHTML(task){
  const d=run.careerData.decisions[task.id]||{};
  return `<section id="career-decision"><p class="work-step">向同事说明这次做法与依据</p><h2>${esc(task.deliverable.replace(/^交付物：/,''))}</h2><form id="decision-form"><fieldset class="choice-list"><legend>你准备怎么处理？</legend>${task.choices.map(c=>`<label class="choice"><input type="radio" name="career-choice" value="${esc(c.id)}" ${c.id===d.choiceId?'checked':''}><span>${esc(c.title)}<small>${esc(c.impact)}</small></span></label>`).join('')}</fieldset>${citations(task,d.citationIds||[])}<label for="decision-reason">结合材料，解释取舍和下一步</label><textarea id="decision-reason" placeholder="例如：先核对哪项材料，准备验证什么，还需谁确认。">${esc(d.reason||'')}</textarea><p class="document-note">检查材料引用、明确事实与操作约束。自由文字保留待进一步审阅。</p><button type="submit" class="primary">确认这次做法</button></form></section>`;
}
function documentHTML(task){
  const doc=run.careerData.documents[task.templateId]||{fields:{},citationIds:[],revision:0},template=CAREER_TEMPLATES[task.templateId];
  return `<section id="career-document"><h2>${esc(template.title)}</h2><p class="document-note" id="document-status">第${doc.revision}版 · ${doc.status==='submitted'&&doc.taskId===task.id?'当前版已提交':'当前输入为草稿'}。前面已经完成的决定与操作会一起进入成果。</p><form id="document-form">${FIELD_IDS.map((id,i)=>`<label for="doc-${id}">${esc(template.labels[i])}</label><textarea id="doc-${id}">${esc(doc.fields[id]||'')}</textarea>`).join('')}${citations(task,doc.citationIds,'document')}<p class="document-note">规则核对材料对应关系与明确约束；开放文字仍待进一步审阅。</p><button type="submit" class="primary">检查并提交当前版本</button></form></section>`;
}
function gateHTML(){const g=getCareerGuidance(run);return `<div class="gate" id="career-gate"><p>${g.canContinue?'这件工作已达到交接条件。':'下一步：'+esc(g.nextAction)}</p>${g.missingItems.length?`<ul>${g.missingItems.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}${g.showAdvance?`<button type="button" id="advance-career" class="primary">${esc(g.nextAction)}</button>`:''}</div>`;}
function updateGate(){
  const el=$('career-gate');if(el)el.outerHTML=gateHTML();
  const task=getCareerTask(run),op=run.careerData.operations[task.id],doc=run.careerData.documents[task.templateId];
  if($('operation-result'))$('operation-result').innerHTML=operationResult(op);
  if($('document-status')&&doc)$('document-status').textContent=`第${doc.revision}版 · ${doc.status==='submitted'&&doc.taskId===task.id?'当前版已提交':'当前输入为草稿'}。前面的决定与操作继续保留。`;
}
function topHTML(){
  const d=run.careerData,t=getCareerTask(run);return `<div class="route-top"><p>${esc(definition.productName)} · ${esc(CAREERS.find(c=>c.id===run.careerId)?.name)}<br>${esc(t.day+' '+t.time)} · 工作${d.cursor+1}/${definition.tasks.length}</p><div><span class="badge">${esc(store.profile.name||'尚未设置称呼')}</span> <button type="button" id="mentor-open" class="quiet">问问带教</button></div></div>`;
}
function renderRoute(focus=false){
  if(!run)return;const d=initializeCareerRun(run),task=getCareerTask(run),person=CAREER_PEOPLE[task.person]||{name:definition.lead,title:'带教'},beat=Math.min(task.talk.length,Math.max(0,Number(d.sceneCursor[task.id])||0));
  $('route-label').textContent=definition.productName+' · '+CAREERS.find(c=>c.id===run.careerId)?.name;
  if(d.completedAt){renderRecord();return;}
  if(beat<task.talk.length){
    const portrait=({pm:'boss',design:'design',dev:'eng',ops:'boss',hr:'boss'})[task.person]||'boss';
    root.innerHTML=topHTML()+`<section class="stage-scenery career-scene ${d.cursor>2?'meeting':''} route-enter" id="current-task" tabindex="-1"><div class="scene-intro"><p class="scene-step">${esc(task.day)} · ${esc(task.time)} · ${beat+1}/${task.talk.length}</p><h1>${esc(task.title)}</h1><div class="speaker">${esc(person.name)} · ${esc(person.title)}</div></div><div class="scene-portrait"><img src="assets/story/${portrait}.png" alt="${esc(person.name)}的场景立绘" width="1024" height="1536"></div><div class="scene-dialogue"><p>${esc(store.profile.name||'新同学')}，${esc(task.talk[beat])}</p></div><div class="scene-actions"><button type="button" class="primary" data-scene-action="scene-next">${beat===task.talk.length-1?'接过材料，去处理':'听下一句'}</button><div class="scene-secondary"><button type="button" class="quiet" data-scene-action="scene-back" ${beat===0?'disabled':''}>上一句</button><button type="button" class="quiet" data-scene-action="scene-skip">跳过对白，去处理</button></div></div></section><p class="footer-note">FlowDesk 是教学模拟案例。看过或跳过对白会保留阅读位置，工作由你亲自处理并交接。</p>`;
  }else {
    const decision=d.decisions[task.id],op=d.operations[task.id];
    const operationPending=task.operationKind&&(!op?.check?.ok||op.checkedRevision!==op.revision);
    const documentPending=task.documentRequired&&decision?.accepted;
    root.innerHTML=topHTML()+`<section class="stage-scenery ${d.cursor>2?'meeting':''}"><h1 id="current-task" tabindex="-1">${esc(task.title)}</h1><p>${esc(task.context)}</p><button type="button" class="quiet" id="scene-replay">再听一次交接</button></section>${d.handoff?`<p class="handoff">团队当前的交接：${esc(d.handoff)}</p>`:''}<div class="work-layout"><aside class="materials"><details open><summary><strong>这次要核对的材料</strong></summary>${task.materials.map((m,i)=>`<article class="material"><div class="citation-label">材料${i+1}</div><p>${esc(m.text)}</p></article>`).join('')}<p class="document-note">${esc(task.deliverable)}</p></details></aside><div class="work-paper">${operationPending?operationHTML(task):documentPending?documentHTML(task):decisionHTML(task)}${!operationPending&&task.operationKind?`<details><summary>查看或修改刚才的操作</summary>${operationHTML(task)}</details>`:''}${decision?.accepted&&!documentPending?`<p class="feedback success">当前决定已确认，依据与取舍保存在本次记录。</p>`:''}${feedback?`<div id="career-feedback" class="feedback ${feedback.ok?'success':'error'}" role="${feedback.ok?'status':'alert'}">${esc(feedback.text)}</div>`:''}${!task.documentRequired&&!operationPending?`<details ${docOpen?'open':''} id="optional-document"><summary>把这件事补到专业模板（可选）</summary>${documentHTML(task)}</details>`:''}${gateHTML()}</div></div><p class="footer-note">FlowDesk 是教学模拟案例。此页核对事实与操作，自由文字待进一步审阅。</p>`;
  }
  if(focus)$('current-task')?.focus();
}
function readOperation(task){
  const kind=task.operationKind;
  if(kind==='pm')return {numerator:$('metric-numerator').value,denominator:$('metric-denominator').value,unit:$('metric-unit').value};
  if(kind==='design')return toolInput(task);
  if(kind==='dev')return {condition:$('dev-condition').value};
  if(kind==='ops')return {groups:Object.fromEntries(['a','b','c'].map(k=>[k,$('group-'+k).value])),plans:Object.fromEntries(Object.keys(groupNames).map(k=>[k,{owner:$('owner-'+k).value,day:$('day-'+k).value,action:$('action-'+k).value}]))};
  if(kind==='hr')return {selected:checked('candidate'),slot:$('hr-slot').value,reason:$('hr-reason').value};
  if(kind==='brand')return {budget:Object.fromEntries(['media','search','email'].map(k=>[k,$('budget-'+k).value])),utm:Object.fromEntries(['media','search','email'].map(k=>[k,$('utm-'+k).value])),campaign:$('brand-campaign').value,headline:$('brand-headline').value};
}
function decisionInput(){return {choiceId:root.querySelector('input[name="career-choice"]:checked')?.value||'',reason:$('decision-reason').value,citationIds:checked('decision-citation')};}
function documentInput(){return {type:'document-edit',docId:getCareerTask(run).templateId,fields:Object.fromEntries(FIELD_IDS.map(id=>[id,$('doc-'+id).value])),citationIds:checked('document-citation')};}
root.addEventListener('input',e=>{
  if(e.target.closest('#operation-form'))send({type:'operation-edit',input:readOperation(getCareerTask(run))},{render:false});
  else if(e.target.closest('#decision-form'))send({type:'decision-draft',input:decisionInput()},{render:false});
  else if(e.target.closest('#document-form'))send(documentInput(),{render:false});
});
root.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='operation-form'){
    send({type:'operation-edit',input:readOperation(getCareerTask(run))},{render:false});
    send({type:'operation-run'});
    root.querySelector('#career-decision h2')?.scrollIntoView({block:'center'});
  }else if(e.target.id==='decision-form')send({type:'decision',...decisionInput()});
  else if(e.target.id==='document-form'){
    send(documentInput(),{render:false});send({type:'document-submit',docId:getCareerTask(run).templateId});
  }else if(e.target.id==='registration-form')register($('route-name').value);
});
root.addEventListener('click',e=>{
  const scene=e.target.closest('[data-scene-action]'),move=e.target.closest('[data-move]'),revisit=e.target.closest('[data-revisit]');
  if(scene)send({type:scene.dataset.sceneAction},{focus:true});
  else if(move){
    const value=clone(toolInput(getCareerTask(run))),i=Number(move.dataset.move),j=i+Number(move.dataset.direction);
    if(j>=0&&j<value.order.length){[value.order[i],value.order[j]]=[value.order[j],value.order[i]];send({type:'operation-edit',input:value});root.querySelector(`[data-move="${j}"][data-direction="${move.dataset.direction}"]`)?.focus();}
  }else if(revisit){feedback=null;send({type:'revisit',targetId:revisit.dataset.revisit},{focus:true});}
  else if(e.target.closest('#advance-career')){feedback=null;docOpen=false;send({type:'advance'},{focus:true});}
  else if(e.target.closest('#scene-replay'))send({type:'scene-replay'},{focus:true});
  else if(e.target.closest('#mentor-open'))openMentor(e.target.closest('button'));
  else if(e.target.closest('#export-json'))downloadRecord('json');
  else if(e.target.closest('#export-html'))downloadRecord('html');
  else if(e.target.closest('#default-route-name'))register('新同学');
});
function openMentor(trigger){
  mentorTrigger=trigger;const t=getCareerTask(run);
  $('mentor-content').innerHTML=`<p>${esc(definition.lead)}：这次先处理“${esc(t.title)}”。</p><div class="mentor-buttons"><button type="button" data-help="goal">我现在该做什么？</button><button type="button" data-help="hint">给我一点提示</button><button type="button" data-help="step">带我做第一步</button></div><p id="mentor-answer" class="mentor-answer" role="status"></p><button type="button" id="mentor-locate">回到当前缺项</button>`;
  $('mentor-dialog').showModal();
}
$('mentor-content').addEventListener('click',e=>{
  const help=e.target.closest('[data-help]');if(help){const t=getCareerTask(run),g=getCareerGuidance(run);send({type:'mentor-help',level:help.dataset.help},{render:false});$('mentor-answer').textContent=help.dataset.help==='goal'?g.missingItems[0]||'当前工作已达到交接条件，可以交给同事。':help.dataset.help==='hint'?'对照材料1：'+t.materials[0].text:'先读材料，指出其中一个客户、条件或数字。'+(t.operationKind?'然后修改当前工具的一项输入，运行检查。':'把你实际准备做的事写到解释里，再选一条依据。');}
  if(e.target.closest('#mentor-locate')){$('mentor-dialog').close();const g=getCareerGuidance(run),el=$(g.targetId);el?.scrollIntoView({block:'center'});el?.querySelector('input,textarea,button,select')?.focus();}
});
$('mentor-close').onclick=()=>$('mentor-dialog').close();
$('mentor-dialog').addEventListener('close',()=>mentorTrigger?.focus());
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!e.isComposing&&!$('mentor-dialog').open&&!['INPUT','TEXTAREA','SELECT','BUTTON'].includes(document.activeElement.tagName)&&root.querySelector('[data-scene-action="scene-next"]')){e.preventDefault();send({type:'scene-next'},{focus:true});}
});
$('exit-route').addEventListener('click',e=>{if(run&&!persist())e.preventDefault();});
window.addEventListener('pagehide',()=>{if(run)persist();});
function recordBody(record){
  return `<p class="simulation-note">本次为教学模拟；仅列出已记录的操作与决定。开放文字待进一步审阅。</p>${definition.tasks.filter(t=>record.decisions[t.id]).map(t=>{
    const decision=record.decisions[t.id],choice=t.choices.find(c=>c.id===decision.choiceId),op=record.operations[t.id];
    return `<section class="record-section"><h2>${esc(t.title)}</h2><p>做法：${esc(choice?.title||'尚未确认')}</p><p>我的说明：${esc(decision.reason)}</p><p>材料引用：${esc((decision.citationIds||[]).join('、'))}</p>${(decision.citationIds||[]).map(id=>`<blockquote>${esc(record.evidence[id]||id)}</blockquote>`).join('')}${op?operationResult(op):''}</section>`;
  }).join('')}${Object.entries(record.documents).map(([id,doc])=>`<section class="record-section"><h2>${esc(CAREER_TEMPLATES[id]?.title||id)} · 第${doc.revision}版</h2><p>${doc.submittedRevision===doc.revision?'本版已提交':'本版尚待提交'} · 自由文字待进一步审阅</p>${FIELD_IDS.map((k,i)=>`<h3>${esc(CAREER_TEMPLATES[id]?.labels[i]||k)}</h3><p>${esc(doc.fields[k]||'')}</p>`).join('')}<p>材料引用：${esc(doc.citationIds.join('、'))}</p></section>`).join('')}<section class="record-section"><h2>我用过的帮助</h2>${record.assistanceUsed.length?`<ul>${record.assistanceUsed.map(a=>`<li>${esc(a.taskId)}：${esc(({goal:'确认当前目标',hint:'材料提示',step:'起步提示'})[a.level]||a.level)}</li>`).join('')}</ul>`:'<p>本次未打开分级帮助。</p>'}</section>`;
}
function renderRecord(){
  const record=exportCareerRecord(store,run),completed=record.records.filter(r=>r.type==='task-completed').length;
  root.innerHTML=topHTML()+`<section class="work-paper" id="career-record"><h1 id="current-task" tabindex="-1">${esc(record.playerName)}，这是你留下的工作。</h1><p class="record-count">已交接${completed}件工作 · ${esc(definition.assignment)}</p><div class="actions"><button type="button" id="export-html" class="primary">导出可阅读成果</button><button type="button" id="export-json">导出完整工作记录</button><a class="button" href="career.html">看看下一种职业</a></div><details><summary>返回已到达的工作修改</summary><p>返回修改后，本次完成状态重新等待交接，旧版和尝试记录继续保留。</p><div class="task-list">${definition.tasks.filter(t=>run.careerData.arrived.includes(t.id)).map(t=>`<button type="button" data-revisit="${esc(t.id)}">${esc(t.title)}</button>`).join('')}</div></details>${recordBody(record)}</section>`;
}
function downloadRecord(format){
  const record=exportCareerRecord(store,run);
  const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(record.playerName)}的职业工作记录</title><style>body{font:16px/1.8 system-ui;color:#203a33;background:#f6f4ec;max-width:850px;margin:40px auto;padding:24px}section{border-top:1px solid #ccd3c5;padding:20px 0}p{white-space:pre-wrap;overflow-wrap:anywhere}table{border-collapse:collapse;width:100%}td,th{padding:8px;text-align:left;border-bottom:1px solid #ccd3c5}</style><h1>${esc(record.playerName)}的职业工作记录</h1><p>${esc(record.productName)} · ${esc(record.teamName)}<br>记录编号：${esc(record.runId)}<br>生成时间：${esc(new Date().toISOString())}</p>${recordBody(record)}</html>`;
  const blob=new Blob([format==='json'?JSON.stringify(record,null,2):html],{type:format==='json'?'application/json;charset=utf-8':'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=`职场前传_${run.caseId}_${run.runId}.${format}`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function registration(){root.innerHTML=`<section class="work-paper"><h1>同事该怎么称呼你？</h1><p>${esc(definition.lead)}在等你接过第一份材料。设置一个昵称就可以开始。</p><form id="registration-form">${input('route-name','昵称',store.profile.name||'','text','maxlength="24" autocomplete="nickname"')}<div class="actions"><button class="primary" type="submit">领工牌，去接工作</button><button type="button" id="default-route-name">先用“新同学”开始</button></div><p id="registration-error" class="error" role="alert"></p></form></section>`;}
function register(name){const latest=loadStore(),result=updateProfile(latest,{name:name.trim(),avatar:latest.profile.avatar||'leaf',registered:true});if(!result.ok){$('registration-error').textContent=result.error;return;}latest.runs[run.runId]=run;latest.activeRunId=run.runId;store=latest;const saved=saveStore(store);if(!saved.ok){status(saved.error);return;}renderRoute(true);}
function boot(){
  if(!definition){root.innerHTML='<section class="work-paper"><h1>这份案例不存在</h1><p>请从职业目录选择一份可以体验的工作。</p><a class="button primary" href="career.html">回职业目录</a></section>';return;}
  if(caseId==='campus-agent'){location.replace('apprentice.html');return;}
  const requested=params.get('run');
  if(requested&&(!store.runs[requested]||store.runs[requested].caseId!==caseId)){root.innerHTML='<section class="work-paper"><h1>未找到对应的体验记录</h1><p>这次记录与链接中的案例不一致，请从目录选择你的存档。</p><a class="button primary" href="career.html">查看我的记录</a></section>';return;}
  const active=getActiveRun(store);
  run=requested?store.runs[requested]:active?.caseId===caseId?active:startRun(store,{careerId:definition.careerId,caseId,mode:'learner'});
  setActiveRun(store,run.runId);initializeCareerRun(run);persist();
  const url=new URL(location.href);url.searchParams.set('run',run.runId);history.replaceState(null,'',url);
  if(!store.profile.registered)registration();else renderRoute();
}
boot();
