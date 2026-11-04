import {TASKS, EVIDENCE, STRATEGIES} from './apprentice-data.js';
import {DOCUMENT_TEMPLATES, currentTest, passedTest} from './apprentice-documents.js';

// Presentation only. The host owns events, persistence, navigation and gates.
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const e = escapeHTML;
const text = value => Array.isArray(value) ? value.join('\n') : typeof value === 'object' && value !== null ? JSON.stringify(value, null, 2) : String(value ?? '');
const checked = value => value ? ' checked' : '';
const selected = (a,b) => a === b ? ' selected' : '';
const hidden = (name,value) => `<input type="hidden" name="${e(name)}" value="${e(value)}">`;
const panel = (id,html,extra='') => `<section class="task-panel ${extra}" id="${e(id)}">${html}</section>`;
const form = (event,html,attrs='') => {
  const scope=[...attrs.matchAll(/data-(?:role|field|entry-id|doc-id|document-field|test-id)="([^"]+)"/g)].map(match=>match[1]).join(':');
  return `<form data-event="${e(event)}" data-draft-key="${e(`${event}:${scope}`)}" ${attrs}>${html}</form>`;
};
const submit = (label,kind='primary') => `<button type="submit" class="${kind}">${e(label)}</button>`;
const eventButton = (label,event,payload={},kind='secondary') => `<button type="button" class="${kind}" data-event="${e(event)}" data-payload="${e(JSON.stringify(payload))}">${e(label)}</button>`;
const actionButton = (label,action,attrs='',kind='secondary') => `<button type="button" class="${kind}" data-action="${e(action)}" ${attrs}>${e(label)}</button>`;
const input = (name,label,value='',options={}) => {
  const id=options.id || `field-${name.replaceAll('.','-')}`;
  return `<label class="field" for="${e(id)}"><span>${e(label)}</span><input id="${e(id)}" name="${e(name)}" type="${options.type || 'text'}" value="${e(value)}" ${options.type==='number'?'min="0" step="1" inputmode="numeric"':'maxlength="300"'} ${options.attrs||''}></label>`;
};
const area = (name,label,value='',options={}) => {
  const id=options.id || `field-${name.replaceAll('.','-')}`;
  return `<label class="field" for="${e(id)}"><span>${e(label)}</span><textarea id="${e(id)}" name="${e(name)}" rows="${options.rows||4}" maxlength="${options.max||3000}" placeholder="${e(options.placeholder||'用自己的话写下判断。')}" ${options.attrs||''}>${e(text(value))}</textarea></label>`;
};
const select = (name,label,values,value='',id=`field-${name.replaceAll('.','-')}`) => `<label class="field" for="${e(id)}"><span>${e(label)}</span><select id="${e(id)}" name="${e(name)}">${values.map(([key,title])=>`<option value="${e(key)}"${selected(value,key)}>${e(title)}</option>`).join('')}</select></label>`;
const checks = (name,label,values,chosen=[]) => `<fieldset><legend>${e(label)}</legend>${values.map(([key,title])=>`<label class="field check-field"><input type="checkbox" name="${e(name)}" value="${e(key)}"${checked(chosen.includes(key))}><span>${e(title)}</span></label>`).join('')}</fieldset>`;
const radio = (name,label,values,value='',id='') => `<fieldset${id?` id="${e(id)}"`:''}><legend>${e(label)}</legend>${values.map(([key,title,detail])=>`<label class="field choice-field"><input type="radio" name="${e(name)}" value="${e(key)}"${checked(value===key)}><span><strong>${e(title)}</strong>${detail?`<small>${e(detail)}</small>`:''}</span></label>`).join('')}</fieldset>`;
const source = (title,body,id='') => `<aside class="source-paper"${id?` data-source-id="${e(id)}"`:''}><h3>${e(title)}</h3><p>${e(body)}</p></aside>`;
const decision = value => typeof value==='string'?value:value?.value||value?.chosenValue||'';

function budget(run){
  const learning=run.facts?.learning||{},lab=learning.lab||{material:240,snack:270,reserve:150},result=learning.labResult;
  return panel('budget', `<p class="task-context">小宇的活动：20人 · 600元 · 2小时</p><h2>把这份费用对一遍。</h2><p>草案是240＋270＋150元。费用现在就可以改；每改一项，重新核算结果。</p><div class="budget-inputs">${[['material','物料'],['snack','茶点'],['reserve','机动']].map(([key,title])=>form('budget.edit',hidden('field',key)+input('value',`${title}费用（元）`,lab[key],{id:`budget-${key}`,type:'number',attrs:`data-event="budget.edit" data-field="${key}" max="600"`}),`data-field="${key}"`)).join('')}</div>${form('budget.calculate',submit('核算当前费用'))}<div class="budget-output" aria-live="polite">${result?.ok?`<strong class="budget-total">${e(result.total)} 元</strong><p>${result.withinBudget?`预算内，还剩 ${e(result.remaining)} 元。`:`超出 ${e(-result.remaining)} 元，请调整一项费用再算。`}</p>`:result?`<p>${e(result.error)}</p>`:'<p>核算后，这里会显示总额和余额。</p>'}</div>`);
}
function components(run){
  const learning=run.facts?.learning||{},parts=learning.parts||{},loop=learning.loop||[];
  const choices=[['','选择对应部分'],['tools','工具'],['context','上下文'],['model','模型']];
  const order=[['','选择这一步'],['observe','检查工具返回的总额'],['read','读取目标与预算'],['decide','调整或交付'],['call','调用计算工具']];
  return panel('components',form('components.check',`<h2>刚才是谁在做什么？</h2><p>用同一份活动安排，认识模型、上下文与工具。</p>${select('parts.information','20人、600元、2小时这组材料',choices,parts.information,'part-context')}${select('parts.decision','理解要求，决定下一步做什么',choices,parts.decision,'part-model')}${select('parts.action','实际把三项费用加总的接口',choices,parts.action,'part-tools')}<fieldset><legend>把一次检查按先后排好</legend>${[0,1,2,3].map(i=>select('loop',`第${i+1}步`,order,loop[i],`loop-${i}`)).join('')}</fieldset>${submit('检查我的理解')}${learning.partsChecked||learning.loopChecked?`<p role="status">组件：${learning.partsPassed?'对应正确':'还需调整'}；顺序：${learning.loopPassed?'对应正确':'还需调整'}。</p>`:''}`));
}
function factCheck(run){
  const booking=run.facts?.booking||{};
  return panel('fact-check',source('活动安排的原话','“周六活动室已经订好。”但材料中没有预约记录。','activity-plan')+form('fact.check',hidden('citationId','activity-plan')+radio('status','这句话现在应标成什么？',[['confirmed','已经预约','按原话直接采用'],['pending','待确认','查到预约记录后再更新']],booking.status,'fact-status')+area('explanation','还需要向谁确认、查看什么？',booking.explanation,{placeholder:'写出你需要核对的具体记录。'})+submit('保存这条核实记录')));
}
function interview(run){
  const a=run.answers?.interview||{};
  return panel('interview',source('受访同学 · 小宇','20个人，预算600元，室内活动，两小时。到时候要把安排发给社团同学，让大家知道各自做什么。','user-xiaoyu')+form('interview.record',hidden('citationId','user-xiaoyu')+input('audience','这份安排交给谁用？',a.audience)+area('purpose','他们要一起完成什么事？',a.purpose,{rows:2})+area('deliverable','交到手上，需要是一份什么材料？',a.deliverable,{rows:2})+submit('确认访谈要点')));
}
function brief(run){
  const a=run.answers?.brief||{};
  return panel('brief',source('已确认的需求来源','小宇要把活动安排交给社团同学执行；20人、600元、2小时。','user-xiaoyu')+form('brief.save',hidden('citationId','user-xiaoyu')+input('audience','给谁用',a.audience)+input('task','帮他完成什么',a.task)+input('deliverable','最后交付什么',a.deliverable)+area('text','把这次需求连成一句话',a.text,{id:'brief-input',placeholder:'帮助……在……条件下，得到……。'})+submit('保存需求便笺')));
}
function configure(run){
  const config=run.prototype?.config||{};
  return panel('prototype',form('prototype.configure',`<h2>先约定第一版怎么工作。</h2>${checks('sections','结果中必须包含哪些部分？',[['flow','活动流程'],['roles','人员分工'],['budget','费用预算']],config.sections||[])}<div class="parameter-row">${input('people','人数',config.people??20,{type:'number'})}${input('budgetCNY','总预算（元）',config.budgetCNY??600,{type:'number'})}${input('durationHours','时长（小时）',config.durationHours??2,{type:'number'})}</div>${checks('humanConfirm','哪些行动仍由人确认？',[['booking','预约场地'],['payment','付款']],config.humanConfirm||[])}<p>缺少必要条件时先补问，不替用户猜一个数。</p>${submit('确认这版输入与输出')}`));
}
function prototypeResult(result){
  if(!result)return '<div class="empty-result"><p>发送后在这里核对结果。点击入口只放入草稿。</p></div>';
  return `<article class="prototype-result" aria-live="polite"><h3>${e(result.title|| (result.ok?'这次生成的结果':'还需要补充'))}</h3>${Array.isArray(result.lines)?`<ul>${result.lines.map(line=>`<li>${e(text(line))}</li>`).join('')}</ul>`:`<p>${e(result.text||result.error||text(result))}</p>`}${result.missingFields?.length?`<p>缺少：${result.missingFields.map(e).join('、')}</p>`:''}</article>`;
}
function entryButtons(run,{all=true}={}){
  const p=run.prototype||{},entries=p.entries?.length?p.entries:TASKS;
  const strategy=p.strategy||decision(run.decisions?.strategy),examples=strategy==='persistent-examples';
  return `<div class="${examples?'entry-examples':'entry-cards'}" aria-label="${examples?'常驻示例入口':'常驻任务入口'}">${entries.filter(item=>all||item.id==='activity').map(item=>`<button type="button" class="secondary entry" data-event="prototype.entry.click" data-payload="${e(JSON.stringify({id:item.id}))}"><strong>${e(item.title)}</strong><span>${e(item.result)}</span></button>`).join('')}</div>`;
}
function prototype(run,{entries=true,all=true,examples=[]}={}){
  const p=run.prototype||{};
  return `<div class="product-preview" id="prototype"><header class="product-top"><strong>校园助手</strong><span>可操作原型 · 版本 ${e(p.version??1)}</span></header>${entries?entryButtons(run,{all}):''}${examples.length?`<div class="prototype-samples">${examples.map(({label,text:sample})=>eventButton(label,'prototype.input',{text:sample})).join('')}</div>`:''}${form('prototype.input',area('text','先写进草稿，确认后再发送',p.draft,{id:'prototype-draft',attrs:'data-event="prototype.input"',placeholder:'写下任务、条件与材料。'})+`<div class="form-actions">${submit('保存草稿','secondary')}${eventButton('发送这份需求','prototype.send',{},'primary')}</div>`)}${p.pendingEntry?`<aside class="draft-conflict" role="status"><h3>草稿里还有你写的内容。</h3><p>保留原文，或者确认换成刚才选择的任务。</p>${eventButton('保留原文','prototype.entry.cancel')}${eventButton('确认替换草稿','prototype.entry.click',{id:p.pendingEntry,confirm:true},'primary')}</aside>`:''}${prototypeResult(p.result)}${p.savedDrafts?.length?`<details><summary>已保留的原草稿（${p.savedDrafts.length}）</summary>${p.savedDrafts.map(draft=>`<p>${e(draft.text)}</p>`).join('')}</details>`:''}</div>`;
}
const QUESTIONS={
  'C02.review':{design:'流程、分工和预算，你想怎么排，才能让同学拿来就用？',eng:'缺少人数或预算时怎么办？预约和付款由谁确认？'},
  'C05.review':{design:'入口要写明能拿到什么。关掉结果以后，还能从哪里找到入口？手机上怎么排？',eng:'点入口后直接发送，还是先放草稿？本期范围如何控制在三个研发日？'}
};
function conversation(run,task){
  const buckets=run.conversations?.[task.id]||{};
  const required=task.id==='C02.review'?['layout']:['description','persistence'];
  const defaultRole=required.every(topic=>buckets.design?.confirmedTopics?.includes(topic))?'eng':'design';
  const makeRole=role=>`<section class="conversation-person"><h3>${role==='design'?'许知 · 设计':'陈屿 · 研发'}</h3><p>${e(QUESTIONS[task.id]?.[role]||'这项约定还需要你说清楚。')}</p><div class="conversation-log">${(buckets[role]?.messages||[]).map(item=>`<article><p><strong>你的回复</strong> ${e(item.message)}</p><p><strong>${role==='design'?'许知':'陈屿'}</strong> ${e(item.reply)}</p></article>`).join('')}</div>${form('conversation.send',hidden('role',role)+area('message',`回复${role==='design'?'许知':'陈屿'}`,'',{id:`conversation-${role}`,placeholder:'我想先确认…… / 这次先不做……'})+submit('发送回复'),`data-role="${role}" data-task-id="${e(task.id)}"`)}</section>`;
  return panel('conversation',makeRole(defaultRole)+`<details><summary>查看另一位同事的讨论</summary>${makeRole(defaultRole==='design'?'eng':'design')}</details>`+(task.id==='C05.review'?`<div class="form-actions">${actionButton('核对需求全文','document-preview','data-doc-id="D02"')}${actionButton('确认并提交当前需求','doc-submit','data-doc-id="D02"')}</div>`:''));
}
function testValue(value){
  if(!value||typeof value!=='object')return text(value);
  if('actual' in value&&'draft' in value){
    const title={activity:'活动方案',summary:'公告整理',study:'学习计划'}[value.actual]||'未识别的任务';
    return `填入的任务：${title}。\n草稿内容：${value.draft}`;
  }
  if('policy' in value){
    const policy={'new-draft':'保留原文，另开草稿','confirm-replace':'确认后替换'}[value.policy]||'尚未确认';
    const lines=[`草稿保护约定：${policy}。`];
    for(const [key,label] of [['preserve','保留原文'],['cancel','取消时保留原文'],['replace','确认后替换内容'],['newDraft','另开任务草稿']]){
      if(key in value)lines.push(`${label}：${value[key]===true?'成功':'未满足'}。`);
    }
    return lines.join('\n');
  }
  return text(value);
}
function testRecord(run,testId){
  const record=currentTest(run,testId),block=run.tests?.[testId];
  if(!record)return `<p class="test-state">${block?.records?.length?'要求或版本已变化，请重新操作。':'还没有这项操作记录。'}</p>`;
  return `<article class="test-record"><h3>${record.passed?'本次检查通过':'本次复现了问题'} · v${e(record.version)}</h3><dl><dt>预期</dt><dd>${e(testValue(record.expected))}</dd><dt>实际</dt><dd>${e(testValue(record.actual))}</dd></dl><small>记录 ${e(record.id)}</small></article>`;
}
function defectForm(run,testId){
  const report=run.tests?.[testId]?.report||{};
  return form('defect.report',hidden('testId',testId)+area('steps','你怎样复现这个问题？',report.steps,{rows:2})+area('expected','按约定应该发生什么？',report.expected,{rows:2})+area('actual','刚才实际发生了什么？',report.actual,{rows:2})+select('priority','优先级',[['','选择优先级'],['P1','P1 · 影响主要任务，发布前修复'],['P2','P2 · 不阻塞主要任务'],['P0','P0 · 无法继续使用']],report.priority)+submit('记录这条缺陷'),`data-test-id="${testId}"`);
}
function audit(run){
  const block=run.tests?.deadline||{},record=currentTest(run,'deadline');
  let operation;
  if(!block.records?.length)operation=eventButton('用原公告检查候选版','test.run',{testId:'deadline'},'primary');
  else if(!block.report)operation=defectForm(run,'deadline');
  else if(!block.fixedVersion)operation=eventButton('请陈屿修复日期问题','test.fix',{testId:'deadline'},'primary');
  else operation=eventButton(record?.passed?'再用同一材料检查':'用同一公告复测修复版','test.run',{testId:'deadline'},record?.passed?'secondary':'primary');
  return panel('tests',source('用于复测的原公告',TASKS.find(t=>t.id==='summary')?.prompt||'原公告未提供报名截止日期。')+testRecord(run,'deadline')+operation);
}
function wrap(run){
  return panel('artifacts',`<h2>第一份交付，收进项目便笺。</h2><dl><dt>这次需求</dt><dd>${e(run.answers?.brief?.text||text(run.answers?.brief))}</dd><dt>费用核算</dt><dd>${e(run.facts?.learning?.labResult?.total??'尚未核算')}元</dd><dt>预约状态</dt><dd>${run.facts?.booking?.status==='pending'?'待核对预约记录':'请核对记录'}</dd><dt>日期问题复测</dt><dd>${passedTest(run,'deadline')?'已按原公告复测通过':'仍需复测'}</dd></dl>${eventButton(run.artifacts?.notes?.saved?'已归档，重新确认':'确认保存第一版便笺','artifacts.confirm',{confirmed:true},'primary')}`);
}

export function renderTaskControls({task={},run={},store={},document:doc,fieldIndex=0}={}){
  switch(task.id){
    case 'C00.profile':return panel('profile',`<p>工牌称呼：${e(store.profile?.name||'尚未登记')}</p>${store.profile?.registered?form('profile.confirmed',hidden('registered','true')+submit('确认工牌，去见带教')):actionButton('填写我的工牌','profile','','primary')}`);
    case 'C00.budget':return budget(run);
    case 'C00.components':return components(run);
    case 'C00.fact-check':return factCheck(run);
    case 'C01.interview':return interview(run);
    case 'C01.brief':return brief(run);
    case 'C02.configure':return configure(run);
    case 'C02.try':return panel('first-prototype',`<p>先试完整需求，再少给一个必要条件，检查助手会不会补问。</p>${prototype(run,{entries:false,examples:[{label:'放入小宇的完整需求',text:TASKS.find(t=>t.id==='activity')?.prompt||''},{label:'试一次没写预算的需求',text:'帮我安排20人的社团活动，时长2小时。'}]})}`);
    case 'C02.review':return conversation(run,task);
    case 'C03.audit':return audit(run);
    case 'C03.wrap':return wrap(run);
    default:return renderLaterTask({task,run,store,doc,fieldIndex});
  }
}
function metrics(run){
  const data=run.facts?.metrics||{};
  return panel('metrics',`<h2>150条提问里，有多少是在请助手做事？</h2><div class="table-scroll"><table><caption>本次使用记录 · 单位：条提问</caption><thead><tr><th scope="col">进入方式</th><th scope="col">提问总数</th><th scope="col">任务型提问</th></tr></thead><tbody>${[['metrics-first','首轮主动进入'],['metrics-mid','中途切入']].map(([id,title])=>{const row=EVIDENCE.find(x=>x.id===id);return `<tr><th scope="row">${title}</th><td>${e(row?.queries)}</td><td>${e(row?.tasks)}</td></tr>`;}).join('')}</tbody></table></div>${form('metrics.record',`<div class="parameter-row">${input('queries','提问总数',data.queries??'',{id:'metrics-total',type:'number'})}${input('tasks','任务型提问数',data.tasks??'',{type:'number'})}${input('rate','任务型提问比例（%）',data.rate??'',{type:'number'})}</div>${radio('unit','这里统计的是什么？',[['people','使用人数'],['queries','提问条数']],data.unit)}${radio('interpretation','两组之间的差别，现在能说明什么？',[['causal','已经证明入口带来了提升'],['hypothesis','一个值得继续核对的线索']],data.interpretation)}${area('text','你会怎样解释这份记录？',data.text,{rows:2,placeholder:'说清楚分母是什么，哪些判断还需要证据。'})}${submit('核对数据与解释')}`)}`);
}
function evidenceList(run,{includeMetrics=true}={}){
  const cited=run.facts?.citations||[];
  const items=EVIDENCE.filter(item=>item.id.startsWith('interview-')||(includeMetrics&&item.kind==='metrics'));
  const names={'interview-xiaoyu':'受访同学 · 小宇','interview-xiaoxia':'受访同学 · 小夏','interview-acheng':'受访同学 · 阿澄'};
  return `<div class="evidence-list" id="evidence-list">${items.map(item=>`<article class="evidence-item"><h3>${e(names[item.id]||'使用记录')}</h3><p>${e(item.text)}</p>${cited.includes(item.id)?'<span class="citation-state">已引用</span>':eventButton('引用这条材料','evidence.cite',{citationId:item.id})}<small class="source-id">${e(item.id)}</small></article>`).join('')}</div>`;
}
function interviews(run){
  return panel('evidence',`<h2>他们遇到的，可能是同一个困难。</h2><p>引用一条数据和一段访谈，再写下你想验证的原因。</p>${evidenceList(run)}${form('hypothesis.save',area('text','你想进一步核对什么原因？',run.answers?.hypothesis,{placeholder:'我观察到……；这可能与……有关，还需要……来验证。'})+submit('保存这个问题假设'))}`);
}
function strategy(run){
  const value=decision(run.decisions?.strategy);
  return panel('strategy',form('strategy.select',radio('value','让用户下次打开时仍然找到任务',[['persistent-examples','常驻示例入口','输入区旁放三个示例，界面更轻；要解释能拿到什么结果。'],['task-cards','常驻任务卡片','卡片展示任务和结果，信息更多；要检查手机上的排列。']],value,'strategy-choice')+area('rationale','这次为什么选它？',run.decisions?.strategy?.rationale,{placeholder:'联系用户的困难，说说信息、空间或范围上的取舍。'})+`<p>入口及绑定1.5日，草稿保护0.5日，联调验收1日；现有三个研发日。</p>${submit('确认方案，做出入口')}`));
}
function preview(run){
  const entries=run.prototype?.entries?.length?run.prototype.entries:TASKS;
  const label=(run.prototype?.strategy||decision(run.decisions?.strategy))==='persistent-examples'?'常驻示例入口':'常驻任务卡片';
  return panel('strategy-preview',`<h2>${e(label)}：边改边试。</h2><p>改一处标题或结果说明，再亲自走通“入口 → 草稿 → 发送 → 结果”。</p><details class="entry-editor"><summary>修改三项入口的标题与结果说明</summary>${entries.map((item,i)=>form('prototype.entry.edit',hidden('id',item.id)+input('title','入口标题',item.title,{id:`entry-title-${i}`})+input('result','用户能拿到什么',item.result,{id:`entry-result-${i}`})+submit('更新这项入口','secondary'),`data-entry-id="${e(item.id)}"`)).join('')}</details>${prototype(run)}`);
}
const FIELD_COPY={
  observations:['你观察到了什么？','写现象，保留提问条数的口径。','我观察到……，其中……最值得继续看。'],
  evidence:['依据来自哪里？','只选你已经引用过的数据与访谈。',''],
  hypothesis:['你想验证什么原因？','把原因写成假设，并留下验证空间。','一种可能的原因是……，还需要核对……。'],
  validation:['怎样知道这个假设对不对？','选择可观察的用户行为或访谈方法。','我会比较或观察……，如果……，再调整判断。'],
  goal:['这次要改善什么？','让设计与研发知道用户遇到的具体困难。','帮助……更容易……。'],
  strategy:['这次采用哪一种入口？','需求说明应与刚才操作的原型一致。',''],
  interaction:['从点击到拿到结果，怎样发生？','说明草稿、发送、失败和已有原文的处理。','用户……时，界面……；如果……，则……。'],
  scope:['三个研发日，做哪些事？','记录本期范围、成本和暂时不做的事。','本期只做……；需要……日；……留到后续。'],
  acceptance:['怎样亲自验收？','至少写两条不同标准，每行一条，包含操作和可见结果。','点击……，应当……。\n输入……，应当……。'],
  defects:['这次发现了哪些问题？','对应实际缺陷，说明影响和优先级。','……操作出现……；影响……；优先级为……。'],
  retest:['引用哪些实际复测？','选择本次体验中已有的操作记录。',''],
  releaseDecision:['按什么范围发布或延期？','根据当前阻塞项和复测作出判断。','按……范围，决定……，依据是……。'],
  measurementPlan:['上线后观察什么？','覆盖任务发起、交付可用和失败情况。','观察……，比较……；同时记录……。'],
  reflection:['哪件事还愿意再做？','也可以记录哪部分费劲，下一次想试什么。','愿意再做……；费劲的是……；下一次想……。']
};
const DOC_STATUS={draft:'草稿',stale:'需要重新确认',needs_revision:'有待修改',ready_for_review:'可检查',reviewed:'规则已检查',submitted:'已提交'};
const TEST_TITLES={deadline:'公告日期',binding:'公告入口绑定','draft-protection':'草稿保护'};
function docContext(run,docId,field){
  if(docId==='D01')return source('你已经收集的依据',(run.facts?.citations||[]).map(id=>EVIDENCE.find(item=>item.id===id)).filter(Boolean).map(item=>item.text).join('\n')||'还没有引用。回到用户反馈任务选取材料。');
  if(docId==='D02'){
    const agreement=run.decisions?.development;
    return source('这次已经确认的方案',`${(run.prototype?.strategy||decision(run.decisions?.strategy))==='persistent-examples'?'常驻示例入口':'常驻任务卡片'}；${agreement?(agreement.draftProtection==='new-draft'?'保留原文另开草稿':'确认后替换，取消保留原文'):'草稿冲突待研发确认'}；${agreement?.costDays||3}个研发日。`);
  }
  if(field==='measurementPlan')return source('还没有上线后的增长数据','先写观察计划。发起任务、结果能否使用和失败情况都需要留下记录。');
  return source('当前发布决定',run.decisions?.release?`${run.decisions.release.value==='release'?'按范围发布':'延期'}：${run.decisions.release.rationale}`:'尚未作出发布决定。');
}
function documentView(run,task,supplied,index=0){
  const docId=task.id==='C04.document'?'D01':task.id==='C08.plan'?'D03':'D02';
  const doc=supplied?.docId===docId&&(!supplied.runId||supplied.runId===run.runId)?supplied:run.artifacts?.[docId]||{docId,revision:1,fields:{}};
  const template=DOCUMENT_TEMPLATES.find(item=>item.id===docId);
  const fields=template.fields.filter(field=>!(docId==='D03'&&task.id==='C08.plan'&&field==='reflection'));
  const position=Math.min(fields.length-1,Math.max(0,Math.floor(Number(index)||0))),field=fields[position],value=doc.fields?.[field]??'';
  const [label,hint,placeholder]=FIELD_COPY[field];
  let control;
  if(field==='evidence'){
    const chosen=Array.isArray(value)?value:text(value).split(/[\s,，;；]+/);
    const entries=EVIDENCE.filter(item=>(run.facts?.citations||[]).includes(item.id));
    control=entries.length?checks('value',label,entries.map(item=>[item.id,item.text]),chosen):'<p>先在使用记录与访谈中引用依据，之后可在这里选择。</p>';
  }else if(field==='strategy')control=select('value',label,[['','选择与原型一致的方案'],...STRATEGIES.map(item=>[item.id,item.title])],value,'document-field');
  else if(field==='retest'){
    const chosen=Array.isArray(value)?value:text(value).split(/[\s,，;；]+/);
    const records=Object.entries(run.tests||{}).flatMap(([testId,block])=>(block.records||[]).map(record=>({testId,...record})));
    control=records.length?checks('value',label,records.map(record=>[record.id,`${TEST_TITLES[record.testId]||record.testId} · v${record.version} · ${record.passed?'通过':'未通过'}${currentTest(run,record.testId)?.id===record.id?' · 当前记录':' · 历史记录'}`]),chosen):'<p>尚未实际运行测试，请先回到走查任务。</p>';
  }else control=area('value',label,value,{id:'document-field',rows:6,placeholder});
  control=control.replaceAll('name="value"',`name="value" data-doc-field="${field}" data-doc-id="${docId}"`);
  const attr=`data-doc-id="${docId}" data-document-field="${field}" data-field-index="${position}"`;
  const fieldIssues=(doc.issues||[]).filter(issue=>issue.field===field);
  return panel(`document-${docId}`,`<div class="document-heading"><h2>${e(template.title)}</h2><span>${docId} · 第${position+1}/${fields.length}项 · v${e(doc.revision)}</span></div><p>${e(hint)}</p>${doc.staleReason?`<p role="status">${e(doc.staleReason)}</p>`:''}${form('document.edit',hidden('docId',docId)+hidden('field',field)+control+submit('保存这一项','secondary'),attr)}${fieldIssues.map(issue=>`<p class="field-error" role="status">${e(issue.message)}</p>`).join('')}${docContext(run,docId,field)}<div class="document-navigation">${position>0?actionButton('上一项','doc-prev',`data-doc-id="${docId}"`):''}${position<fields.length-1?actionButton('写下一项','doc-next',`data-doc-id="${docId}"`,'primary'):actionButton('检查当前文档','doc-review',`data-doc-id="${docId}"`,'primary')}${actionButton('预览全文','document-preview',`data-doc-id="${docId}"`)}</div><div class="document-state"><p>${e(DOC_STATUS[doc.reviewStatus]||'草稿')} · 开放文字待进一步审阅</p>${position===fields.length-1?actionButton('确认提交当前文档','doc-submit',`data-doc-id="${docId}"`):''}</div>`,`document-editor`);
}
function development(run){
  const a=run.decisions?.development||{};
  return panel('development',source('陈屿 · 研发',a.draftProtection?'草稿保护已经定了。再确认一下实际行为和排期，我按这个做。':'用户已经写了一段话，再点别的入口，原来的内容怎么办？')+form('development.confirm',radio('draftProtection','原文怎样保留？',[['confirm-replace','确认后替换','先保留原文；确认才换，取消保留。'],['new-draft','另开一份草稿','存下原文，再打开新的任务草稿。']],a.draftProtection,'draft-policy')+checks('dynamicSort','是否再加动态排序？',[['true','加入动态排序（另需1.5日）']],a.dynamicSort?['true']:[])+select('releasePlan','排期决定',[['','选择排期'],['on-time','按现有3日发布'],['delay','记录延期，按实际范围排期']],a.releasePlan)+area('rationale','向陈屿说明这次取舍',a.rationale,{placeholder:'写清原文如何保留，以及这次范围和排期。'})+`<p>基础成本：入口及绑定1.5日＋草稿保护0.5日＋联调验收1日＝3日。</p>${submit('确认实现约定')}`)+`<details><summary>打开原型，亲自试一次草稿冲突</summary>${prototype(run)}</details>`);
}
function reportBinding(run){
  const block=run.tests?.binding||{},failed=block.records?.some(record=>!record.passed);
  return panel('tests',`<h2>点公告入口，看草稿是不是公告。</h2>${prototype(run)}<div class="test-operation">${eventButton('实际检查公告入口绑定','test.run',{testId:'binding'},failed?'secondary':'primary')}${testRecord(run,'binding')}</div>${failed?defectForm(run,'binding'):''}`);
}
function fixBinding(run){
  const block=run.tests?.binding||{};
  return panel('tests',source('交给陈屿的缺陷',block.report?`${block.report.steps}\n预期：${block.report.expected}\n实际：${block.report.actual}`:'还没有对应缺陷。回到上一项亲自复现并登记。')+`<p>${block.fixedVersion?`已收到 v${e(block.fixedVersion)}。下一项用原步骤复测。`:'陈屿会按这条报告交付修复版本。'}</p>${eventButton(block.fixedVersion?'再次核对修复交付':'请求修复并接收新版本','test.fix',{testId:'binding'},block.fixedVersion?'secondary':'primary')}`);
}
function retest(run){
  const bindingPassed=passedTest(run,'binding'),draftPassed=passedTest(run,'draft-protection');
  return panel('tests',`<h2>修复好了，仍要亲自再走一遍。</h2>${prototype(run)}<section class="test-operation"><h3>公告入口绑定</h3>${testRecord(run,'binding')}${eventButton('按原步骤复测公告入口','test.run',{testId:'binding'},bindingPassed?'secondary':'primary')}</section><section class="test-operation"><h3>已有草稿时的保护</h3><p>${run.decisions?.development?.draftProtection==='new-draft'?'约定：保存原文，另开草稿。':'约定：先确认替换，取消时保留原文。'}</p>${testRecord(run,'draft-protection')}${eventButton('放入原文并验证草稿保护','test.run',{testId:'draft-protection'},bindingPassed&&!draftPassed?'primary':'secondary')}</section>`);
}
function release(run){
  const a=run.decisions?.release||{};
  const needsRetest=run.tasks?.['C07.retest']&&(!passedTest(run,'binding')||!passedTest(run,'draft-protection'));
  const returnToRetest=needsRetest?`<div class="form-actions">${actionButton(`回到${run.tests?.binding?.fixedVersion?'修复':'当前'}版本复测（v${run.prototype?.version||1}）`,'revisit','data-task="C07.retest"')}</div>`:'';
  return panel('release',`<h2>按当前范围，可以发布了吗？</h2><ul class="release-checks">${['deadline','binding','draft-protection'].map(id=>`<li>${TEST_TITLES[id]}：${passedTest(run,id)?'当前检查通过':'尚缺有效复测'}</li>`).join('')}</ul>${returnToRetest}${form('release.decide',radio('value','你的决定',[['delay','延期，先完成缺项'],['release','按已确认范围发布']],a.value,'release-choice')+area('rationale','发布范围与判断依据',a.rationale,{placeholder:'说明按哪些记录判断，还有哪些内容留到以后。'})+submit('记录发布决定'))}`);
}
function reflection(run){
  const a=run.answers?.reflection||{};
  return panel('reflection',`<h2>回头看，你还想再做哪件事？</h2>${form('reflection.save',area('liked','哪件事愿意再做一次？',a.liked,{id:'reflection-like',rows:2,placeholder:'想起一个刚才实际做过的操作。'})+area('difficult','哪部分最费劲？',a.difficult,{rows:2})+area('next','下一次想继续练什么？',a.next,{rows:2})+area('text','给以后自己的补充便笺（可选）',a.text,{rows:2})+submit('保存这段工作回顾'))}<div class="form-actions">${actionButton('检查验收与复盘全文','doc-review','data-doc-id="D03"')}${actionButton('确认提交这次成果','doc-submit','data-doc-id="D03"')}</div>`);
}
function renderLaterTask({task,run,doc,fieldIndex}){
  switch(task.id){
    case 'C04.try':return panel('new-capability',`<p>两周后，校园助手增加了学习计划与公告整理。试一种新能力，留意你是否容易找到它。</p>${prototype(run,{entries:false,examples:TASKS.filter(item=>item.id!=='activity').map(item=>({label:`试试${item.title}`,text:item.prompt}))})}`);
    case 'C04.data':return metrics(run);
    case 'C04.interviews':return interviews(run);
    case 'C04.document':
    case 'C05.document':
    case 'C06.document':
    case 'C08.plan':return documentView(run,task,doc,fieldIndex);
    case 'C05.strategy':return strategy(run);
    case 'C05.preview':return preview(run);
    case 'C05.review':return conversation(run,task);
    case 'C06.agreement':return development(run);
    case 'C07.report':return reportBinding(run);
    case 'C07.fix':return fixBinding(run);
    case 'C07.retest':return retest(run);
    case 'C08.release':return release(run);
    case 'C08.reflection':return reflection(run);
    default:return panel('unknown-task',`<p>暂时无法识别这个任务，请从已保存的体验记录恢复。</p>`);
  }
}
