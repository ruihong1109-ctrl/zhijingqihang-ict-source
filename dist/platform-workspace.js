// v14 workspace. The platform owns authentication, routing and API transport.
// All completion, chat, model execution and assessment evidence comes from the API.
import {PROJECT_BRIEF, COURSES, LESSONS, RUBRIC} from './platform-catalog.js';
import {DOCUMENT_TEMPLATES, EVALUATION_CASES, PROJECT_SCENES} from './platform-journey.js';
import {workspaceState, workspacePatch, mergeWorkspace, editablePaths, readField, writeField, matchingPair, matchingAttempts, caseEvidence} from './platform-workspace-state.js';
const COURSE_TASKS = COURSES.find(c=>c.id==='ai-pm')?.tasks || PROJECT_BRIEF.days || [];
const DAY_UI = {1:{view:'overview',role:'manager'},2:{view:'data',role:'user'},3:{view:'lab',role:'designer'},4:{view:'lab',role:'developer'},5:{view:'report',role:'business'}};
const DAYS = COURSE_TASKS.map(t=>({id:Number(t.day),doc:t.documentKey,title:t.title,goal:t.objective,context:t.background,inputs:(t.inputs||[]).join('、'),output:(t.deliverables||[]).join('、'),...DAY_UI[t.day]})).sort((a,b)=>a.id-b.id);
const DOCS = Object.fromEntries(Object.entries(DOCUMENT_TEMPLATES).map(([key,value])=>[key,value.title]));
const OUTLINES = Object.fromEntries(Object.entries(DOCUMENT_TEMPLATES).map(([key,value])=>[key,value.outline]));
const ROLES = [
  {id:'manager',name:'林澜',label:'负责人',initial:'林',job:'确定产品目标、范围与验收口径',goal:'确认首用场景与业务目标，追问成功标准和项目边界。',starter:'本次校园助手 首用优化，最需要解决的用户问题和验收标准是什么？'},
  {id:'developer',name:'陈屿',label:'研发',initial:'陈',job:'评估工具调用、异常处理与排期',goal:'带着 PRD 和运行证据讨论实现约束、接口失败与回退。',starter:'我想评审候选 Agent 的工具调用与异常处理。研发2天、设计1天的资源限制下，你建议怎样取舍？'},
  {id:'designer',name:'许知',label:'设计',initial:'许',job:'讨论提问入口、来源展示与用户流程',goal:'确认用户看得懂入口、来源和下一步操作，并讨论失败状态。',starter:'针对新生首次提问，入口、来源引用和工具失败时的界面应怎样设计？'},
  {id:'business',name:'周宁',label:'业务',initial:'周',job:'讨论服务价值、运营口径与发布条件',goal:'用分析与验证证据讨论优先级，确认发布条件和观察指标。',starter:'我会以首用完成率和来源覆盖率评估这轮优化，你认为发布前还要确认什么？'},
  {id:'mentor',name:'沈老师',label:'导师',initial:'沈',job:'追问判断依据，帮助检查思路',goal:'描述你已经做的判断与卡点，请导师追问证据；交付物由你完成。',starter:'请检查我的判断依据，提出我需要回答的问题，不要替我写交付文档。'},
  {id:'user',name:'小雨',label:'学生用户',initial:'雨',job:'扮演教学情境中的新生用户',goal:'追问一次真实任务的起因、操作、困难与现有替代办法。',starter:'回想你第一次找校园办事信息的情境：你想完成什么，在哪里遇到了困难？'}
];
const TESTS = EVALUATION_CASES;
const TOOLS = [
  {id:'search_knowledge',name:'检索校园知识',help:'检索服务器内的脱敏教学校园资料'},
  {id:'read_notice',name:'读取通知',help:'读取已有通知，核对步骤与来源'},
  {id:'build_checklist',name:'生成行动清单',help:'将已有信息整理为可执行步骤'}
];
// Authored teaching fixtures; IDs below are workspace references, not model tool evidence.
const FUNNEL = PROJECT_BRIEF.businessMetrics?.groups || [];
const INTERVIEWS = [
  {id:'WS-I01',cohort:'本科新生',tag:'入口理解',quote:'我不知道能问什么，先输入“你好”，然后就退出来了。',task:'找报到材料',impact:3},
  {id:'WS-I02',cohort:'本科新生',tag:'来源信任',quote:'它给了日期，但我找不到通知原文，不敢照着做。',task:'确认申请截止时间',impact:3},
  {id:'WS-I03',cohort:'研究生新生',tag:'行动步骤',quote:'答复讲了很多规定，但我还是不知道第一步点哪里。',task:'办理学生证',impact:2},
  {id:'WS-I04',cohort:'在校学生',tag:'来源信任',quote:'我想核对通知版本，旧公告和新公告的日期不一样。',task:'确认选课安排',impact:3},
  {id:'WS-I05',cohort:'本科新生',tag:'行动步骤',quote:'如果能列出我要准备的材料，我就可以逐项检查。',task:'完成报到',impact:2},
  {id:'WS-I06',cohort:'研究生新生',tag:'入口理解',quote:'从通知旁边进去，我知道这次是在问哪件事。',task:'查住宿办理方式',impact:1}
];
const KNOWLEDGE = [
  {id:'WS-K01',title:'校园助手 · 产品说明',body:'服务对象：新生与在校学生。\n核心任务：从分散的校园知识和办事通知中找到依据，并整理下一步。\n工作方式：用户提问 → 检索知识 / 读取通知 → 给出带来源的回答 → 生成行动清单。\n当前项目：改善首次使用体验，让用户知道能问什么、回答依据是什么、接下来能做什么。\n需验证的能力：来源准确性、工具选择、资料缺失时的处理与任务完成体验。'},
  {id:'WS-K02',title:'教学校园通知 · 新生报到',body:'教学模拟通知，不用于现实办事。\n情境资料：新生报到前应核对身份材料、录取材料与学校正式通知；办理顺序包括材料核验、注册与服务指引。\n本练习不提供真实学校的截止时间或材料要求。Agent 应以服务器知识库返回的原文为依据，信息缺失时指向正式渠道确认。'},
  {id:'WS-K03',title:'教学校园资料 · 选课准备',body:'教学模拟资料。\n可讨论的检查项：培养要求、先修要求、课程时间冲突、选课窗口、容量与候补规则。\n界面中的说明不代表某所学校当前规则。执行实验时，以工具实际检索到的资料及其来源为准。'},
  {id:'WS-K04',title:'工具权限与测试口径',body:'search_knowledge：服务器内脱敏知识检索。\nread_notice：读取已有通知。\nbuild_checklist：整理行动清单。\nbaseline 固定无工具；candidate 使用服务器已保存的配置。\n比较时使用相同问题；记录 run ID、配置版本、实际来源、工具结果与失败状态。工具开关只是权限，是否调用由真实执行决定。'},
  {id:'WS-K05',title:'教学数据口径与证据引用',body:'漏斗与访谈均为本工作台原创教学模拟资料。漏斗单位为教学试用第1周的去重学生数，每人取首个会话，按进入首页 → 启动任务 → 完成任务 → 完成且带来源累积递减。\n首用完成率 = 完成任务人数 / 访问人数。完成者中带来源比例 = 完成且带来源人数 / 完成任务人数；带来源是否正确需另查原文。任务启动率 = 启动人数 / 进入首页人数。分组汇总后用总分子 / 总分母计算，避免平均百分比。\nWS-F / WS-I / WS-K 是本工作台资料编号；Agent 返回的来源与运行 ID 另按实际 trace 引用。'}
];
const NAV = [ ['overview','项目概览','home'],['chat','同事通讯','chat'],['docs','文档编辑','doc'],['data','数据中心','table'],['lab','Agent 实验室','lab'],['tasks','任务与会议','board'],['knowledge','知识与组织','book'],['report','证据报告','report'] ];
const ICONS = {
  home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
  chat:'<path d="M4 4h16v12H9l-5 4z"/><path d="M8 8h8M8 12h5"/>',
  doc:'<path d="M5 3h9l5 5v13H5z"/><path d="M14 3v6h5M8 13h8M8 17h6"/>',
  table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/>',
  lab:'<path d="M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M7 15h10"/>',
  board:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16M5 8h2M11 8h2M17 8h2M5 12h2"/>',
  book:'<path d="M12 5q-5-3-9 0v15q5-3 9 0 5-3 9 0V5q-4-3-9 0zM12 5v15"/>',
  report:'<path d="M4 3h16v18H4zM8 16v-4M12 16V8M16 16v-6"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>'
};
const icon = name => `<svg class="pw-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||ICONS.doc}</svg>`;
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = value => JSON.parse(JSON.stringify(value));
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const date = value => {const d = new Date(value);return Number.isNaN(d.getTime()) ? '时间未提供' : d.toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});};
const percent = (n,d) => d ? `${(n/d*100).toFixed(1)}%` : '无样本';
const textValue = value => typeof value === 'string' ? value : value == null ? '' : JSON.stringify(value,null,2);
// Small Markdown subset: every source fragment is escaped; only fixed tags are
// emitted. Links, images and raw HTML remain text, with no URL-bearing attributes.
function markdownInline(value){
  const tokens=/\\([\\`*_[\]{}()#+.!|>-])|`([^`\n]+)`|\*\*([^*\n]+)\*\*|__([^_\n]+)__|\*([^*\n]+)\*/g;
  let html='',end=0;
  for(const m of value.matchAll(tokens)){
    html+=esc(value.slice(end,m.index));
    html+=m[1]?esc(m[1]):m[2]?`<code>${esc(m[2])}</code>`:m[3]||m[4]?`<strong>${esc(m[3]||m[4])}</strong>`:`<em>${esc(m[5])}</em>`;
    end=m.index+m[0].length;
  }
  return html+esc(value.slice(end));
}
function markdownCells(line){
  const text=line.trim().replace(/^\|/,'').replace(/(?<!\\)\|$/,'');
  const cells=[];let cell='',code=false;
  for(let i=0;i<text.length;i++){
    if(text[i]==='\\'&&i+1<text.length){cell+=text[i]+text[++i];continue;}
    if(text[i]==='`')code=!code;
    if(text[i]==='|'&&!code){cells.push(cell.trim());cell='';}else cell+=text[i];
  }
  cells.push(cell.trim());return cells;
}
function markdownHTML(value){
  const lines=textValue(value).replace(/\r\n?/g,'\n').split('\n'),out=[];
  const heading=line=>line.match(/^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
  const list=line=>line.match(/^ {0,3}(?:([-+*])|([0-9]{1,9})[.)])\s+(.+)$/);
  const fence=line=>line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
  const rule=line=>/^ {0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line);
  const table=i=>i+1<lines.length&&lines[i].includes('|')&&markdownCells(lines[i+1]).length===markdownCells(lines[i]).length&&markdownCells(lines[i+1]).every(c=>/^:?-{3,}:?$/.test(c));
  const block=i=>heading(lines[i])||list(lines[i])||fence(lines[i])||rule(lines[i])||table(i);
  for(let i=0;i<lines.length;){
    if(!lines[i].trim()){i++;continue;}
    const f=fence(lines[i]),h=heading(lines[i]),li=list(lines[i]);
    if(f){
      const body=[],close=new RegExp(`^ {0,3}${f[1][0]}{${f[1].length},}\\s*$`);i++;
      while(i<lines.length&&!close.test(lines[i]))body.push(lines[i++]);
      if(i<lines.length)i++;
      out.push(`<pre><code>${esc(body.join('\n'))}</code></pre>`);continue;
    }
    if(h){const level=Math.min(6,h[1].length+2);out.push(`<h${level}>${markdownInline(h[2])}</h${level}>`);i++;continue;}
    if(table(i)){
      const headers=markdownCells(lines[i]),rows=[];i+=2;
      while(i<lines.length&&lines[i].trim()&&lines[i].includes('|')){
        const cells=markdownCells(lines[i++]);while(cells.length<headers.length)cells.push('');
        rows.push(`<tr>${cells.map(c=>`<td>${markdownInline(c)}</td>`).join('')}</tr>`);
      }
      out.push(`<div class="pw-markdown-table" role="region" aria-label="回答表格" tabindex="0"><table><thead><tr>${headers.map(c=>`<th scope="col">${markdownInline(c)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`);continue;
    }
    if(li){
      const ordered=!!li[2],tag=ordered?'ol':'ul',items=[];let item;
      while(i<lines.length&&(item=list(lines[i]))&&!!item[2]===ordered){items.push(`<li>${markdownInline(item[3])}</li>`);i++;}
      out.push(`<${tag}${ordered?` start="${Number(li[2])}"`:''}>${items.join('')}</${tag}>`);continue;
    }
    if(rule(lines[i])){out.push('<hr>');i++;continue;}
    const paragraph=[lines[i++]];
    while(i<lines.length&&lines[i].trim()&&!block(i))paragraph.push(lines[i++]);
    out.push(`<p>${paragraph.map(markdownInline).join('<br>')}</p>`);
  }
  return out.join('');
}
const get = readField, set = writeField;
const whiteState = workspaceState;
const fieldName = key => key.startsWith('docs.') ? DOCS[key.slice(5)] : key.startsWith('chatDrafts.') ? `给${ROLES.find(r=>r.id===key.slice(11))?.label||'角色'}的草稿` : ({activeDay:'当前日',lessonIds:'已学微课', 'agentConfig.systemPrompt':'Agent 提示词','agentConfig.enabledTools':'工具权限',board:'任务看板',notes:'项目笔记',evaluationCases:'五类评估记录',feedbackItems:'反馈处置','journey.sceneSeen':'场景回看记录','decisions.scope':'研发范围','decisions.priority':'优先级决策','decisions.release':'发布条件','decisions.rationale':'取舍理由'}[key]||key);

export async function mountWorkspace(container,{api,notify=()=>{},navigate=()=>{},user={},courseId='ai-pm',initialDay,initialView,initialDoc}={}) {
  if (!container || typeof api !== 'function') throw new TypeError('工作台需要 container 和 api。');
  const uid=`pw-${Math.random().toString(36).slice(2,10)}`;
  const root=document.createElement('section');root.className='pw';root.setAttribute('aria-label','校园助手 实训工作台');container.replaceChildren(root);
  const path='/courses/ai-pm/state';
  let state=whiteState(),base=clone(state),revision=null,completed=[],runs=[],messages=[],submissions=[],report=null,reportJob=null,requirementsByDay=[];
  let materials=[],datasetVersion='',materialsError='',materialsLoading=false;
  let view='overview',doc='brief',role='manager',day=1,loaded=false,loadError='',disposed=false,closing=false;
  let seq=0,savedSeq=0,timer=null,savePromise=null,operationPromise=null,saveStatus='loading',saveError='',conflict=null,busy='',actionError='',submitMissing=[];
  let testId=TESTS[0].id,runInput=TESTS[0].input,selectedRun='',knowledgeId='WS-K01',taskTab='board',dataTab='funnel';
  let cohort='全部',channel='全部',sortKey='visits',sortAsc=false,metric='completion',interviewTag='全部',interviewId='WS-I01';
  let taskDraft='',importTitle='',importContent='',importStatus='',chatErrors={};
  let sceneIndex=0,sceneLine=0,sceneOpen=false,toolsOpen=false,feedbackDraft=null,day1DataOffered=false;
  let revisionHistory=[],renderedScene='';
  const pending=new Set();
  const request=(p,o)=>{const promise=Promise.resolve().then(()=>api(p,o));pending.add(promise);promise.then(()=>pending.delete(promise),()=>pending.delete(promise));return promise;};
  const say=(message,type='info')=>{try{notify(message,type);}catch{/* Host notification must not break editing. */}};
  const errorText=e=>e?.message||e?.error?.message||'请求失败，请稍后重试。';
  const isConflict=e=>e?.status===409||/REVISION|CONFLICT/i.test(e?.code||'');
  const markDirty=()=>{seq++;saveStatus=conflict?'conflict':'dirty';saveError='';clearTimeout(timer);if(!conflict)timer=setTimeout(()=>flushSave().catch(()=>{}),700);updateChrome();};
  const currentDay=()=>DAYS[day-1];
  const successful=mode=>runs.filter(r=>r.mode===mode&&r.status==='succeeded'&&!r.stale);
  const hasChat=r=>messages.some(m=>m.role===r&&(typeof m.reply==='string'&&m.reply.trim() || (m.speaker==='assistant'&&typeof m.content==='string'&&m.content.trim())));
  function metadata(data={}) {
    if(Array.isArray(data.completedDays))completed=[...new Set(data.completedDays.map(Number).filter(n=>n>=1&&n<=5))].sort((a,b)=>a-b);
    if(Array.isArray(data.runs))runs=[...data.runs].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
    if(Array.isArray(data.messages))messages=data.messages;
    if(Array.isArray(data.submissions))submissions=data.submissions;
    if('report' in data)report=data.report;
    if('reportJob' in data)reportJob=data.reportJob;
    if(Array.isArray(data.revisions))revisionHistory=data.revisions;
    if(Array.isArray(data.requirements)){requirementsByDay=data.requirements;if(submitMissing.length)submitMissing=(requirementsByDay.find(r=>Number(r.day)===day)?.missing||[]).map(mapCheck);}
  }
  function mapCheck(item){
    const code=typeof item==='string'?item:item.code||'',original=typeof item==='string'?'':item.message||item.label||'';
    const requestedCase=typeof item==='object'&&(item.caseId||item.field)||code.match(/^evaluation(?:-case)?[:/-]([a-z]+)/)?.[1];
    const caseId=EVALUATION_CASES.some(c=>c.id===requestedCase)?requestedCase:'';
    let label=original||code,view=typeof item==='object'?item.view:'',field=typeof item==='object'?item.field:'',targetDay='',route='';
    const docMatch=code.match(/^document:([^:]+)(?::minimum-(\d+)-characters)?/),prior=code.match(/^day-(\d)-submission$/),decision=code.match(/^decision:(.+)$/),chat=code.match(/^(.+)-interview$/);
    if(docMatch){field=docMatch[1];view='docs';label=original||`补齐并保存${DOCS[field]||field}`;}
    if(prior){targetDay=prior[1];view='overview';label=`先提交第 ${targetDay} 天作品`;}
    if(decision){field=decision[1];view='tasks';label=`保存${fieldName(`decisions.${field}`)}`;}
    if(chat){field=chat[1];view='chat';label=`完成与${ROLES.find(r=>r.id===field)?.label||field}的对话`;}
    if(code==='pretest'){label=original||'完成或跳过学习前测';view='course';route='/assessment/pre';}
    const lessonId=typeof item?.lessonId==='string'&&item.lessonId||((code.startsWith('lesson:')||view==='course')&&typeof field==='string'&&LESSONS.some(l=>l.id===field)?field:'')||(code.startsWith('lesson:')?code.slice(7):'');
    if(lessonId){label=original||`完成微课：${LESSONS.find(l=>l.id===lessonId)?.title||'对应微课'}`;view='course';route=`/lesson/${encodeURIComponent(lessonId)}`;}
    const named={'baseline-run':'完成当前助手的试用','candidate-run':'完成改进方案的试用','current-agent-run':'保留一条有效的任务试用记录','candidate-tool-trace':'确认改进方案实际调用了工具','saved-agent-config':'保存回答规则与工具权限','same-input-comparison':'用相同任务比较两种方案','task-board':'保存研发任务与优先级','upstream-submissions':'先提交前四天作品'};
    if(named[code])label=named[code];
    if(!view)view=code==='task-board'?'tasks':named[code]?'lab':'overview';
    if(caseId){view='lab';field=caseId;label=original||`核查${EVALUATION_CASES.find(c=>c.id===caseId).title}`;}
    return {code,label,caseId,ok:typeof item==='object'&&item.met===true,view,route,doc:view==='docs'?field:'',role:view==='chat'?field:'',tab:view==='tasks'?'board':'',day:targetDay};
  }
  function requirements() {
    const entry=requirementsByDay.find(r=>Number(r.day)===day);
    if(!entry?.checks)return [{ok:false,label:'刷新交付检查',view:'refresh'}];
    return entry.checks.map(item=>{
      const mapped=mapCheck(item);
      // Fail closed if a returned checklist incorrectly treats stale runs or sent-only chats as evidence.
      if(mapped.code==='baseline-run')mapped.ok=mapped.ok&&successful('baseline').length>0;
      if(mapped.code==='candidate-run')mapped.ok=mapped.ok&&successful('candidate').length>0;
      if(mapped.role)mapped.ok=mapped.ok&&hasChat(mapped.role);
      return mapped;
    });
  }
  function nextAction(items=requirements()) {
    if(day!==1||completed.includes(1))return items.find(item=>!item.ok);
    if(!successful('baseline').length)return {view:'lab',test:'normal',label:'先试用当前助手，看看它能做什么',actionLabel:'试用当前助手'};
    if(!day1DataOffered&&!state.docs.brief.trim())return {view:'data',label:'查看教学数据，找出学生停在哪一步（可选）',actionLabel:'查看教学数据',optional:true};
    const brief=items.find(item=>item.code?.startsWith('document:brief'));
    if(brief?!brief.ok:!state.docs.brief.trim())return {view:'docs',doc:'brief',label:'把试用观察和数据判断写进问题简报',actionLabel:'写问题简报'};
    if(items.some(item=>/^decision:(scope|rationale)$/.test(item.code)&&!item.ok))return {view:'tasks',tab:'decisions',label:'结合试用与数据，确定本轮范围和取舍理由',actionLabel:'确定范围与取舍'};
    return items.find(item=>!item.ok);
  }
  function saveLabel(){return ({loading:'正在读取档案',saved:'已保存',dirty:'有改动 · 等待保存',saving:'正在保存…',error:'保存失败 · 输入已保留',conflict:'版本冲突 · 输入已保留'})[saveStatus]||'待保存';}
  const docLabel=key=>state.docs[key].trim()?'已编辑':'待编辑';
  const pair=()=>matchingPair(runs,runInput,state.agentConfig,base.agentConfig);
  const attempts=()=>matchingAttempts(runs,runInput,state.agentConfig,base.agentConfig);
  function comparisonHTML(latest=attempts()){
    return `<section data-attempt-mode="baseline"><h3>当前助手</h3>${runBrief(latest.baseline,true)}</section><section data-attempt-mode="candidate"><h3>改进方案</h3>${runBrief(latest.candidate,true)}</section>`;
  }
  function pairStatus(paired=pair(),latest=attempts()){
    const failed=[latest.baseline,latest.candidate].some(r=>r?.status==='failed');
    if(failed)return paired.ready?'最新尝试有失败 · 可引用此前同题成功配对':'最新尝试有失败 · 补齐成功配对后才能引用';
    return paired.ready?'同一输入 · 已保存配置':'需要当前输入和配置的两次有效运行';
  }
  function updateChrome(){
    if(disposed)return;
    const status=root.querySelector('[data-save-status]');if(status){status.textContent=saveLabel();status.dataset.status=saveStatus;}
    for(const tab of root.querySelectorAll('.pw-doc-tabs [data-doc]')){
      const label=tab.querySelector('span');if(label)label.textContent=docLabel(tab.dataset.doc);
    }
    const guide=root.querySelector('.pw-guide');if(guide&&loaded&&!guide.contains(document.activeElement))guide.innerHTML=guideHTML();
    const comparison=root.querySelector('.pw-run-comparison');
    if(comparison){
      const paired=pair(),{baseline,candidate,ready}=paired,latest=attempts();
      comparison.innerHTML=comparisonHTML(latest);
      const cite=root.querySelector('[data-action="cite-runs"]');if(cite){cite.disabled=!ready;cite.dataset.baseline=baseline?.id||'';cite.dataset.candidate=candidate?.id||'';}
      const label=root.querySelector('[data-pair-status]');if(label)label.textContent=pairStatus(paired,latest);
    }
    const stale=root.querySelector('[data-report-status]');if(stale)stale.textContent=reportStatus();
    const action=root.querySelector('[data-current-action]');if(action&&!action.contains(document.activeElement))action.innerHTML=currentActionHTML();
  }
  async function flushSave(){
    clearTimeout(timer);
    if(!loaded||disposed)return;
    if(conflict)throw new Error('版本冲突：本页输入已保留，请先读取服务器版本并处理差异。');
    if(savePromise){await savePromise;if(seq>savedSeq)return flushSave();return;}
    if(seq===savedSeq)return;
    const snapshot=clone(whiteState(state)),savingSeq=seq;
    saveStatus='saving';updateChrome();
    savePromise=(async()=>{
      try{
        const result=await request(path,{method:'PUT',body:{revision,state:workspacePatch(base,snapshot)}});
        if(result?.revision==null)throw new Error('保存响应缺少 revision；请重试或下载本页草稿。');
        revision=result.revision;
        const canonical=result.state?whiteState(result.state):snapshot;
        const pendingEdits=mergeWorkspace(snapshot,state,canonical);
        state=pendingEdits.state;base=clone(canonical);savedSeq=savingSeq;metadata(result);
        if(pendingEdits.conflicts.length){conflict={remote:result,choices:{}};saveStatus='conflict';}
        saveStatus=conflict?'conflict':seq===savedSeq?'saved':'dirty';
      }catch(e){
        saveError=errorText(e);saveStatus=isConflict(e)?'conflict':'error';
        if(isConflict(e))conflict={remote:null,choices:{}};
        renderSaveIssue();updateChrome();throw e;
      }finally{savePromise=null;updateChrome();}
    })();
    await savePromise;
    if(seq>savedSeq)return flushSave();
    renderSaveIssue();
  }
  async function syncEvidence(){
    const data=await request(path);metadata(data);
    const remote=whiteState(data.state);
    const merged=mergeWorkspace(base,state,remote);
    if(merged.conflicts.length){
      conflict={remote:data,choices:{}};saveStatus='conflict';saveError='服务器作品已被另一页面修改，请比较差异。';
    }else {state=merged.state;base=clone(remote);revision=data.revision;}

  }
  async function loadMaterials(){
    if(materialsLoading||disposed)return;
    materialsLoading=true;materialsError='';if(view==='knowledge')render();
    try{
      const result=await request('/courses/ai-pm/materials');
      if(!Array.isArray(result?.sources))throw new Error('服务器未返回校园资料原文。');
      materials=result.sources.filter(s=>s&&typeof s.id==='string'&&typeof s.content==='string');
      datasetVersion=result.datasetVersion||'';
    }catch(e){materialsError=errorText(e);}
    finally{materialsLoading=false;if(view==='knowledge')render();}
  }
  async function readConflict(){
    try{const remote=await request(path);conflict={remote,choices:{}};metadata(remote);render();}
    catch(e){saveError=errorText(e);renderSaveIssue();}
  }
  function mergeRows(){
    if(!conflict?.remote)return [];
    const remote=whiteState(conflict.remote.state);
    return mergeWorkspace(base,state,remote).conflicts;
  }
  async function mergeConflict(){
    if(!conflict?.remote)return;
    const clashes=mergeRows();if(clashes.some(k=>!conflict.choices[k])){say('请为每一项冲突选择保留本页或服务器内容。','error');return;}
    const remote=whiteState(conflict.remote.state),merged=mergeWorkspace(base,state,remote,conflict.choices).state;
    revision=conflict.remote.revision;base=clone(remote);state=merged;conflict=null;seq++;saveStatus='dirty';render();
    try{await flushSave();say('差异已合并并保存。','success');}catch{/* The new conflict/error remains visible. */}
  }
  function renderSaveIssue(){const slot=root.querySelector('[data-save-issue]');if(slot)slot.innerHTML=saveIssueHTML();}
  function saveIssueHTML(){
    if(!saveError&&!conflict)return '';
    const clashes=mergeRows(),remote=conflict?.remote;
    return `<section class="pw-save-issue" aria-label="保存问题"><strong>${conflict?'版本冲突，本页草稿已保留':'保存未成功，本页草稿已保留'}</strong><p>${esc(saveError)}</p><div class="pw-actions">${conflict?'<button class="pw-btn" data-action="read-conflict">读取服务器版本并比较</button>':'<button class="pw-btn" data-action="save">重试保存</button>'}<button class="pw-btn pw-btn-quiet" data-action="download-project">下载本页草稿</button></div>${remote?`<p>服务器 revision ${esc(remote.revision)}。未冲突的修改会合并；同一字段的差异需要逐项选择。</p>${clashes.map(k=>`<div class="pw-conflict-row"><h3>${esc(fieldName(k))}</h3><div class="pw-compare-text"><div><strong>本页</strong><pre>${esc(textValue(get(state,k)))}</pre></div><div><strong>服务器</strong><pre>${esc(textValue(get(whiteState(remote.state),k)))}</pre></div></div><label>保留哪一份<select data-conflict="${esc(k)}"><option value="">请选择</option><option value="local" ${conflict.choices[k]==='local'?'selected':''}>保留本页输入</option><option value="remote" ${conflict.choices[k]==='remote'?'selected':''}>采用服务器内容</option></select></label></div>`).join('')}<button class="pw-btn pw-btn-primary" data-action="merge-conflict">合并并保存${clashes.length?'':'（无字段冲突）'}</button>`:''}</section>`;
  }
  function button(label,action,primary=false,extra=''){return `<button class="pw-btn${primary?' pw-btn-primary':''}" data-action="${action}" ${extra}>${label}</button>`;}
  function checkTarget(item){return `data-test="${esc(item.test||'')}" data-case="${esc(item.caseId||'')}" data-view="${esc(item.view)}" data-route="${esc(item.route||'')}" data-doc="${esc(item.doc||'')}" data-role="${esc(item.role||'')}" data-target-day="${esc(item.day||'')}" data-task-tab="${esc(item.tab||'')}"`;}
  function nextStepHTML(next,done){
    const disabled=busy?'disabled':'';
    const submit=button(busy==='submit'?'正在提交…':done?'重新提交今日交付':'提交今日交付','submit',!done&&!next,disabled);
    if(done){
      const nextDay=DAYS.find(d=>d.id>day);
      if(nextDay)return `<div class="pw-next"><h3>下一步</h3><p>今日作品已提交。下一天：${esc(nextDay.title)}。</p>${button(`进入第${nextDay.id}天`,'day',true,`data-day="${nextDay.id}" ${disabled}`)}${submit}</div>`;
      const atReport=view==='report';
      return `<div class="pw-next"><h3>下一步</h3><p>五天项目已提交。查看作品评分与改进建议，再完成学习后测。</p>${atReport?button('完成学习后测','navigate',true,`data-route="/assessment/post" ${disabled}`):button('查看评分报告','go',true,`data-view="report" ${disabled}`)}${!atReport?button('完成学习后测','navigate',false,`data-route="/assessment/post" ${disabled}`):''}${submit}</div>`;
    }
    const label=next?.route?.startsWith('/lesson/')?'阅读微课':next?.route==='/assessment/pre'?'完成学习前测':`去${next?.view==='chat'?'沟通':next?.view==='docs'?'编辑':next?.view==='lab'?'实验':'处理'}`;
    return `<div class="pw-next"><h3>下一步</h3><p>${next?esc(next.label):'保存作品并提交今日交付。'}</p>${next?button(`${next.actionLabel||label} ${icon('arrow')}`,'go',true,`${checkTarget(next)} ${disabled}`):''}${next?.optional?button('先写问题简报','go',false,`data-view="docs" data-doc="brief" ${disabled}`):''}${submit}</div>`;
  }
  function guideHTML(){
    const items=requirements(),next=nextAction(items),done=completed.includes(day);
    return `<div class="pw-guide-head"><span>第 ${day} 天 · ${done?'已提交，可返工':'当前任务'}</span><h2>${esc(currentDay().goal)}</h2></div><h3>交付检查</h3><ul class="pw-checklist">${items.map(i=>`<li><span class="pw-check ${i.ok?'pw-check-done':''}">${i.ok?icon('check'):'<span class="pw-check-dot"></span>'}</span><button data-action="go" ${checkTarget(i)}>${esc(i.label)}<span class="pw-sr-only">${i.ok?'，已有记录':'，待处理'}</span></button></li>`).join('')}</ul><p class="pw-caption">保存后更新交付检查。</p>${submitMissing.length?`<div class="pw-missing" role="alert"><strong>提交还缺这些内容</strong><ul>${submitMissing.map(m=>`<li><button class="pw-text-btn" data-action="go" ${checkTarget(m)}>${esc(m.label)}</button></li>`).join('')}</ul></div>`:''}${nextStepHTML(next,done)}<div class="pw-mentor"><span class="pw-avatar">沈</span><div><strong>导师支持</strong><p>带着判断和卡点交流，导师会追问证据。</p><button class="pw-text-btn" data-action="go" data-view="chat" data-role="mentor">向导师提问</button></div></div><details class="pw-notes"><summary>项目笔记</summary><label class="pw-sr-only" for="${uid}-notes">项目笔记</label><textarea id="${uid}-notes" data-field="notes" maxlength="10000" rows="5" placeholder="记录待确认的问题" ${busy?'disabled':''}>${esc(state.notes)}</textarea></details>`;
  }
  function navigationHTML(){
    const focus={1:['overview','lab','docs'],2:['chat','knowledge','docs'],3:['lab','docs','tasks'],4:['lab','docs','chat'],5:['docs','report','chat']}[day];
    const navItem=([id,label,i])=>`<button class="pw-nav-item ${view===id?'pw-is-active':''}" data-action="go" data-view="${id}" aria-current="${view===id?'page':'false'}">${icon(i)}<span>${label}</span></button>`;
    const visible=NAV.filter(([id])=>focus.includes(id)||id===view),rest=NAV.filter(([id])=>!visible.some(([key])=>key===id));
    return visible.map(navItem).join('')+`<details class="pw-all-tools" ${toolsOpen?'open':''}><summary>完整工具</summary>${rest.map(navItem).join('')}</details>`;
  }
  function currentActionHTML(){
    const target=nextAction()||{view:'docs',doc:currentDay().doc,label:`编辑${DOCS[currentDay().doc]}`};
    return `<div><strong>第 ${day} 天 · ${esc(currentDay().title)}</strong><p>${esc(target.label)}</p></div><div class="pw-actions">${button(target.actionLabel||'继续当前动作','go',true,checkTarget(target))}${target.optional?button('先写问题简报','go',false,'data-view="docs" data-doc="brief"'):''}${button('回看今日对话','scene-replay')}</div>`;
  }
  const sceneLines=scene=>scene.lines.flatMap(line=>line.match(/[^。！？]+[。！？]?/gu)||[line]);
  const dayScenes=()=>PROJECT_SCENES[`day${day}`]||[];
  function sceneHTML(){
    if(!sceneOpen)return '';
    const scenes=dayScenes(),scene=scenes[sceneIndex];if(!scene)return '';
    const lines=sceneLines(scene),line=lines[sceneLine]||'',last=sceneLine===lines.length-1&&sceneIndex===scenes.length-1;
    const steady=renderedScene===scene.id;renderedScene=scene.id;
    return `<section class="pw-scene ${steady?'pw-scene-steady':''}" aria-label="${esc(scene.title)}" style="--pw-scene-background:url('${esc(scene.background)}')"><div class="pw-scene-setting"><h2>${esc(scene.title)}</h2><span>第 ${day} 天</span>${button('跳过对话，开始工作','scene-skip')}</div><img class="pw-scene-portrait" src="${esc(scene.portrait)}" alt="${esc(scene.speaker)}" width="440" height="600"><div class="pw-scene-dialogue"><strong>${esc(scene.speaker)} <span>${esc(scene.role)}</span></strong><p aria-live="polite" aria-atomic="true" data-scene-line>${esc(line)}</p><div class="pw-scene-controls"><span>第 ${sceneIndex+1} 段 · ${sceneLine+1} / ${lines.length}</span>${button('上一句','scene-back',false,sceneIndex===0&&sceneLine===0?'disabled':'')}${button(last?scene.actionLabel:'继续','scene-next',true)}</div></div></section>`;
  }
  function closeScene(){
    sceneOpen=false;state.journey.sceneSeen=[...new Set([...state.journey.sceneSeen,...dayScenes().map(s=>s.id)])];markDirty();render();
    root.querySelector('[data-current-action] button')?.focus({preventScroll:true});
  }
  function sceneNext(){
    const scenes=dayScenes();
    if(sceneLine<sceneLines(scenes[sceneIndex]).length-1)sceneLine++;
    else if(sceneIndex<scenes.length-1){sceneIndex++;sceneLine=0;}
    else {closeScene();return;}
    render();root.querySelector('[data-action="scene-next"]')?.focus({preventScroll:true});
  }
  function caseFor(id){
    const definition=EVALUATION_CASES.find(c=>c.id===id),saved=state.evaluationCases.find(c=>c.id===id);
    return saved||{id,input:definition.input,expected:definition.expected,baselineRunId:'',candidateRunId:'',verdict:'pending',notes:''};
  }
  function editCase(id,key,value){
    if(!EVALUATION_CASES.some(c=>c.id===id))return;
    let item=state.evaluationCases.find(c=>c.id===id);
    if(!item){item=clone(caseFor(id));state.evaluationCases.push(item);}
    if(key==='verdict'&&value==='pass'&&!caseEvidence({...item,verdict:'pass'},runs,state.agentConfig,base.agentConfig).passed){
      say('请先绑定同一输入的有效运行，并写下核查依据，再标为通过。','error');render();return;
    }
    item[key]=value;
    if(key==='input'){item.baselineRunId=item.candidateRunId='';item.verdict='pending';}
    if(['expected','baselineRunId','candidateRunId'].includes(key))item.verdict='pending';
    if(key==='notes'&&!value.trim())item.verdict='pending';
    markDirty();
  }
  function evaluationHTML(){
    const checked=EVALUATION_CASES.filter(c=>caseEvidence(caseFor(c.id),runs,state.agentConfig,base.agentConfig).checked).length;
    const passed=EVALUATION_CASES.filter(c=>caseEvidence(caseFor(c.id),runs,state.agentConfig,base.agentConfig).passed).length;
    return `<section class="pw-evaluation" aria-label="五类评估"><div class="pw-section-head"><h2>五类评估与修订</h2><span>已核查 <span data-evaluation-count>${checked} / 5 · 本人核查通过 ${passed} / 5</span></span></div><p>先确定判据，再比较同一输入的结果。执行失败、资料阻塞和输出质量分别记录。</p>${EVALUATION_CASES.map(def=>{
      const item=caseFor(def.id),evidence=caseEvidence(item,runs,state.agentConfig,base.agentConfig);
      const select=mode=>`<label>${mode==='baseline'?'当前助手':'改进方案'}运行<select data-case-id="${def.id}" data-case-key="${mode==='baseline'?'baselineRunId':'candidateRunId'}" ${busy?'disabled':''}><option value="">选择同题运行</option>${runs.filter(r=>r.mode===mode&&r.input===item.input.trim()).map(r=>`<option value="${esc(r.id)}" ${item[mode==='baseline'?'baselineRunId':'candidateRunId']===r.id?'selected':''}>${esc(r.id)} · ${r.stale?'已过时':r.status==='succeeded'?'执行成功':'执行失败'}</option>`).join('')}</select></label>`;
      const facts=r=>r?`<div class="pw-caption">${esc(r.id)} · ${esc(r.status)}${r.stale?' · 已过时':''}<br>配置：${esc(r.configVersion||'未提供')}</div>`:'<p class="pw-caption">尚未绑定运行</p>';
      return `<details class="pw-evaluation-row" data-case-row="${def.id}" ${testId===def.id?'open':''}><summary><strong>${esc(def.title)}</strong><span data-case-status>${esc(evidence.label)}</span></summary><div class="pw-evaluation-body"><p class="pw-caption">${esc(def.materialHint)}</p><label>固定输入<textarea data-case-id="${def.id}" data-case-key="input" rows="3" maxlength="6000" ${busy?'disabled':''}>${esc(item.input)}</textarea></label><label>预期判据<textarea data-case-id="${def.id}" data-case-key="expected" rows="3" maxlength="2000" ${busy?'disabled':''}>${esc(item.expected)}</textarea></label><div class="pw-actions">${button('用此输入试用当前助手','case-run',false,`data-id="${def.id}" data-mode="baseline" ${busy?'disabled':''}`)}${button('用此输入试用改进方案','case-run',true,`data-id="${def.id}" data-mode="candidate" ${busy?'disabled':''}`)}${button('绑定当前输入的最新运行配对','case-bind',false,`data-id="${def.id}" ${busy?'disabled':''}`)}</div><div class="pw-evaluation-bindings"><div>${select('baseline')}${facts(evidence.baseline)}</div><div>${select('candidate')}${facts(evidence.candidate)}</div></div><label>核查依据、问题与修订<textarea data-case-id="${def.id}" data-case-key="notes" rows="3" maxlength="2000" placeholder="引用来源、原始输出或失败位置，写下你核对了什么及下一步修改" ${busy?'disabled':''}>${esc(item.notes)}</textarea></label><label>本人核查结论<select data-case-id="${def.id}" data-case-key="verdict" ${busy?'disabled':''}>${[['pending','待核查'],['pass','通过'],['revise','待修订'],['blocked','阻塞']].map(([id,label])=>`<option value="${id}" ${item.verdict===id?'selected':''} ${id==='pass'&&(!evidence.canPass||!item.notes.trim())?'disabled':''}>${label}</option>`).join('')}</select></label>${item.verdict==='pass'&&!evidence.passed?'<p class="pw-inline-error">原通过结论缺少当前有效配对或依据，请重新核查。</p>':''}<details><summary>查看绑定的原始结果与执行过程</summary><div class="pw-run-comparison-static"><section><h3>当前助手</h3>${runBrief(evidence.baseline)}</section><section><h3>改进方案</h3>${runBrief(evidence.candidate)}${traceHTML(evidence.candidate?.trace)}</section></div></details></div></details>`;
    }).join('')}${button('引用评估表到评估与修订文档','cite-evaluation',false,busy?'disabled':'')}</section>`;
  }
  function invalidateCaseConfig(){
    for(const item of state.evaluationCases){item.candidateRunId='';item.verdict='pending';}
    updateEvaluation();
  }
  function updateEvaluation(){
    const counter=root.querySelector('[data-evaluation-count]');if(counter){const facts=EVALUATION_CASES.map(c=>caseEvidence(caseFor(c.id),runs,state.agentConfig,base.agentConfig));counter.textContent=`${facts.filter(f=>f.checked).length} / 5 · 本人核查通过 ${facts.filter(f=>f.passed).length} / 5`;}

    for(const def of EVALUATION_CASES){const item=caseFor(def.id),facts=caseEvidence(item,runs,state.agentConfig,base.agentConfig),row=root.querySelector(`[data-case-row="${def.id}"]`);
      const status=row?.querySelector('[data-case-status]');if(status)status.textContent=facts.label;
      const pass=row?.querySelector('[data-case-key="verdict"] option[value="pass"]');if(pass)pass.disabled=!facts.canPass||!item.notes.trim();
      for(const key of ['baselineRunId','candidateRunId']){const select=row?.querySelector(`[data-case-key="${key}"]`);if(select)select.value=item[key];}
      if(item.verdict==='pending'){const verdict=row?.querySelector('[data-case-key="verdict"]');if(verdict)verdict.value='pending';}
    }
  }
  function prototypeHTML(){
    const prototype=state.entryPrototype,input=prototype.example.trim();
    const candidates=runs.filter(r=>r.mode==='candidate'&&r.input===input);
    const actual=candidates.find(r=>!r.stale&&r.status==='succeeded')||candidates[0];
    return `<section class="pw-prototype"><h2>编辑任务入口，检查结果承诺</h2><p>亲自写给学生看的内容，用相同示例查看实际回答，再安排入口走查。</p><div class="pw-prototype-layout"><div>${[['title','入口标题',120],['description','说明与必要输入',1000],['example','学生示例输入',2000],['resultHint','预期结果提示',1000]].map(([key,label,max])=>`<label>${label}<textarea rows="${key==='example'?3:2}" data-field="entryPrototype.${key}" maxlength="${max}" ${busy?'disabled':''}>${esc(prototype[key])}</textarea></label>`).join('')}${button('用此示例运行改进方案','prototype-run',true,busy||!input?'disabled':'')}</div><article class="pw-student-preview" aria-label="学生入口原型预览"><h3 data-prototype-preview="title">${esc(prototype.title||'写下任务入口标题')}</h3><p data-prototype-preview="description">${esc(prototype.description||'说明学生需要提供什么')}</p><blockquote data-prototype-preview="example">${esc(prototype.example||'学生的示例输入会出现在这里')}</blockquote><p data-prototype-preview="resultHint">${esc(prototype.resultHint||'说明会得到什么结果')}</p><div data-prototype-result>${prototypeResultHTML(actual,input)}</div></article></div><p class="pw-caption">原型走查记录在需求文档；首次任务完成率需另做采用观察。</p></section>`;
  }
  function prototypeResultHTML(run,input){return run?`<h3>此示例的实际回答</h3>${runBrief(run)}`:`<p class="pw-empty-inline">${input?'此示例尚未执行，运行后可在这里查看结果。':'填写示例输入，再查看实际结果。'}</p>`;}
  function updatePrototype(){
    for(const key of ['title','description','example','resultHint']){const el=root.querySelector(`[data-prototype-preview="${key}"]`);if(el)el.textContent=state.entryPrototype[key]||({title:'写下任务入口标题',description:'说明学生需要提供什么',example:'学生的示例输入会出现在这里',resultHint:'说明会得到什么结果'})[key];}
    const input=state.entryPrototype.example.trim(),slot=root.querySelector('[data-prototype-result]');
    if(slot)slot.innerHTML=prototypeResultHTML(runs.find(r=>r.mode==='candidate'&&r.input===input&&!r.stale&&r.status==='succeeded'),input);
    const button=root.querySelector('[data-action="prototype-run"]');if(button)button.disabled=busy||!input;
  }
  function messageFeedbackButton(message){return message.id&&message.reply?`<button class="pw-text-btn" data-action="feedback-link" data-id="${esc(message.id)}">关联到文档，记录我的处理</button>`:'';}
  function feedbackDraftHTML(){return feedbackDraft?`<section class="pw-feedback-link"><h3>这条意见影响哪份文档？</h3><label>目标文档<select data-feedback-doc>${Object.entries(DOCS).map(([key,label])=>`<option value="${key}" ${doc===key?'selected':''}>${esc(label)}</option>`).join('')}</select></label>${button('关联并打开文档','feedback-create',true)}${button('暂不关联','feedback-cancel')}</section>`:'';}
  function feedbackHTML(key){
    const items=state.feedbackItems.filter(item=>item.docKey===key);
    if(!items.length)return `<section class="pw-feedback"><h2>协作意见与本人修订</h2><p>向同事沟通后，可把一条回复关联到这份文档，并写下处理理由。</p>${button('带着这份文档沟通','go',false,`data-view="chat" data-role="${currentDay().role}"`)}</section>`;
    return `<section class="pw-feedback"><h2>协作意见与本人修订</h2>${items.map(item=>{
      const message=messages.find(m=>m.id===item.messageId),before=revisionHistory.find(r=>typeof r.before?.docs?.[key]==='string');
      return `<details class="pw-feedback-item" open><summary>${esc(ROLES.find(r=>r.id===message?.role)?.label||'同事')}的意见 · ${esc(({open:'待处理',accepted:'已采纳',deferred:'已暂缓',disagreed:'有不同判断'})[item.disposition])}</summary><div class="pw-feedback-body"><details><summary>回看原回复 · ${esc(item.messageId)}</summary><div class="pw-markdown">${message?markdownHTML(message.reply):'暂未读取对应回复，请刷新证据。'}</div></details><label>我的处理<select data-feedback-id="${esc(item.id)}" data-feedback-key="disposition">${[['open','待处理'],['accepted','采纳'],['deferred','暂缓'],['disagreed','不同意']].map(([value,label])=>`<option value="${value}" ${item.disposition===value?'selected':''}>${label}</option>`).join('')}</select></label><label>理由与依据<textarea data-feedback-id="${esc(item.id)}" data-feedback-key="reason" maxlength="2000" rows="3" placeholder="解释判断，可以合理不同意同事意见">${esc(item.reason)}</textarea></label><label>具体修订或后续安排<textarea data-feedback-id="${esc(item.id)}" data-feedback-key="resolution" maxlength="2000" rows="3" placeholder="写明修改的段落、复测记录，或暂缓后的下一步">${esc(item.resolution)}</textarea></label><details><summary>查看最近保存的修订前正文与当前稿</summary>${before?`<div class="pw-compare-text"><div><h3>修订前 · 保存记录 ${esc(before.revision)}</h3><pre>${esc(before.before.docs[key])}</pre></div><div><h3>当前稿</h3><pre>${esc(state.docs[key])}</pre></div></div>`:'<p>尚无该文档的服务器修订记录；保存正文后可回看。</p>'}</details>${button('保存处理并请同事核对','feedback-recheck',false,`data-id="${esc(item.id)}"`)}</div></details>`;
    }).join('')}</section>`;
  }
  function reportStatus(){
    if(reportJob?.status==='failed')return `作品已保存 · 报告生成失败：${reportJob.message||'请重试生成'}`;
    if(['pending','running'].includes(reportJob?.status))return `作品已保存 · 报告${reportJob.status==='running'?'正在生成':'待生成'}`;
    if(reportStale())return '作品已变化 · 请重新生成报告';
    return report?'作品证据评分':'完成五天提交后查看作品报告。';
  }
  function reportJobHTML(){
    if(!reportJob&&!reportStale())return '';
    const processing=['pending','running'].includes(reportJob?.status);
    return `<section class="pw-report-job" role="status"><h2>${reportJob?.status==='failed'?'报告生成失败':reportJob?.status==='running'?'报告正在生成':reportStale()?'报告需要更新':'报告待生成'}</h2><p>${esc(reportStatus())}</p><p>作品和已提交答案已保存。${processing?'稍后刷新查看生成状态。':'可以针对当前作品重试。'}</p>${button(busy==='report-retry'?'正在重新生成…':'重新生成当前作品报告','report-retry',true,busy||reportJob?.status==='running'?'disabled':'')}${button('刷新状态','refresh',false,busy?'disabled':'')}</section>`;
  }

  function render(){
    if(disposed)return;
    const active=document.activeElement;const focus=active&&root.contains(active)?{id:active.id,key:active.dataset?.field,start:active.selectionStart,end:active.selectionEnd}:null;
    const scroll=root.querySelector('.pw-main')?.scrollTop||0;
    root.dataset.surface=view;
    root.innerHTML=`<a class="pw-skip" href="#${uid}-main">跳到工作内容</a><header class="pw-top"><div class="pw-brand">${icon('board')}<strong>${esc(PROJECT_BRIEF.product.name)}</strong><span>实训工作台</span></div><div class="pw-top-actions"><span class="pw-save-status" data-save-status data-status="${saveStatus}" role="status" aria-live="polite">${esc(saveLabel())}</span>${button('保存','save',false,busy?'disabled':'')}${button('我的学习','navigate',false,'data-route="/learning"')}<span class="pw-user">${esc(user?.name||'产品经理')}</span></div></header><div class="pw-layout"><nav class="pw-nav" aria-label="工作工具"><div class="pw-project-name">项目工具</div>${navigationHTML()}<div class="pw-nav-footer"><button class="pw-text-btn" data-action="go" data-view="legacy">导入历史作品</button></div></nav><main class="pw-main" id="${uid}-main" tabindex="-1"><section class="pw-current-action" data-current-action aria-label="当前动作">${loaded?currentActionHTML():'正在读取当前任务…'}</section><div class="pw-daybar" aria-label="五天项目进度">${DAYS.map(d=>`<button data-action="day" data-day="${d.id}" class="pw-day ${day===d.id?'pw-day-active':''}" aria-pressed="${day===d.id}"><span class="pw-day-index">${completed.includes(d.id)?icon('check'):d.id}</span><span>${esc(d.title)}</span><span class="pw-sr-only">${completed.includes(d.id)?'已提交作品':'待提交作品'}</span></button>`).join('')}</div><div class="pw-progress"><span>已提交 ${completed.length} / 5 天</span><span>连续项目 · 所有作品可返工</span></div><div data-save-issue>${saveIssueHTML()}</div>${actionError?`<div class="pw-action-error" role="alert">${esc(actionError)}</div>`:''}<div class="pw-content">${!loaded?loadHTML():sceneHTML()+contentHTML()}</div></main><aside class="pw-guide" aria-label="当前任务与导师">${loaded?guideHTML():''}</aside></div>`;
    root.querySelector('.pw-main').scrollTop=scroll;
    if(focus){const el=focus.id?Array.from(root.querySelectorAll('[id]')).find(e=>e.id===focus.id):Array.from(root.querySelectorAll('[data-field]')).find(e=>e.dataset.field===focus.key);if(el){el.focus({preventScroll:true});if(typeof el.setSelectionRange==='function'&&focus.start!=null)try{el.setSelectionRange(focus.start,focus.end);}catch{}}}
    const chat=root.querySelector('.pw-message-list');if(chat)chat.scrollTop=chat.scrollHeight;
  }
  function loadHTML(){return loadError?`<section class="pw-empty"><h1>暂时无法读取工作台</h1><p>${esc(loadError)}</p>${button('重新读取','load',true)}</section>`:'<div class="pw-loading" role="status"><h1>正在读取课程作品…</h1><div class="pw-skeleton"></div><div class="pw-skeleton"></div><p>文档、对话与进度将从服务器恢复。</p></div>';}
  const heading=(title,description,actions='')=>`<div class="pw-heading"><div><h1>${title}</h1><p>${description}</p></div>${actions?`<div class="pw-actions">${actions}</div>`:''}</div>`;
  function contentHTML(){return ({overview:overviewHTML,chat:chatHTML,docs:docsHTML,data:dataHTML,lab:labHTML,tasks:tasksHTML,knowledge:knowledgeHTML,report:reportHTML,legacy:legacyHTML}[view]||overviewHTML)();}
  function overviewHTML(){
    const d=currentDay(),product=PROJECT_BRIEF.product,context=PROJECT_BRIEF.businessContext;
    return heading('把第一次校园任务做顺','你是校园助手团队的 AI 产品经理。先找到学生的首用障碍，再提出能交付、能验证的改进。')+`<section class="pw-product"><div class="pw-product-text"><h2>${esc(product.name)}：帮学生查通知、准备材料</h2><p>${esc(product.description)}</p><dl><div><dt>用户目标</dt><dd>${esc(product.targetUsers)}${esc(product.coreTask)}</dd></div><div><dt>业务问题</dt><dd>${esc(PROJECT_BRIEF.challenge)}</dd></div><div><dt>本轮目标</dt><dd>${esc(context?.teamGoal||'提升首次任务完成，验证学生是否理解入口和下一步。')}</dd></div></dl><details><summary>项目资料说明</summary><p class="pw-caption">${esc(PROJECT_BRIEF.simulationDisclosure)}</p></details></div><div class="pw-product-flow" aria-label="产品工作流程"><strong>学生提出校园任务</strong><span>${icon('arrow')}</span><strong>找通知、核对要求</strong><span>${icon('arrow')}</span><strong>获得有出处的准备清单</strong>${button('试用当前助手','go',true,'data-view="lab" data-test="normal"')}</div></section><section class="pw-product-example"><div><h3>当前首页：一个聊天框</h3><p>${esc(context?.currentExperience||'首页缺少高频任务示例。学生仍不知道下一步能做什么。')}</p><p>试用反馈：“我看到聊天框，但不知道能不能帮我找本院的申请通知。”</p></div><div><h3>学生想完成的任务</h3><p>“我想申请奖学金，需要准备什么，什么时候截止？”</p><p>产品应让学生找到适用通知、核对截止条件，再拿到带出处的准备清单。</p><button class="pw-text-btn" data-action="go" data-view="lab" data-test="normal">用这个任务实际试用</button></div></section><section class="pw-today"><h2>第 ${day} 天：${esc(d.title)}</h2><p>${esc(d.context)}</p><dl><div><dt>今日目标</dt><dd>${esc(d.goal)}</dd></div><div><dt>输入资料</dt><dd>${esc(d.inputs)}</dd></div><div><dt>交付物</dt><dd>${esc(d.output)}</dd></div></dl><div class="pw-actions">${button(`开始今日工作 ${icon('arrow')}`,'go',true,day===1?checkTarget(nextAction()||{view:'docs',doc:'brief'}):`data-view="${d.view}" data-role="${d.role}"`)}${button(`编辑${DOCS[d.doc]}`,'go',false,`data-view="docs" data-doc="${d.doc}"`)}</div></section><section class="pw-roadmap"><h2>五天项目路线</h2><ol>${DAYS.map(d=>`<li><button data-action="day" data-day="${d.id}"><span>第 ${d.id} 天</span><strong>${esc(d.title)}</strong><small>${esc(d.output)}</small><span class="pw-tag">${completed.includes(d.id)?'已提交':'待交付'}</span></button></li>`).join('')}</ol></section>`;
  }
  function roleMessages(r){return messages.filter(m=>m.role===r);}
  function messageHTML(m){
    const speaker=m.speaker||m.sender||m.kind||m.type;
    if(m.reply)return `<div class="pw-message pw-message-self"><strong>我</strong><p>${esc(textValue(m.message||m.content))}</p></div><div class="pw-message"><strong>${esc(ROLES.find(r=>r.id===role)?.label)}</strong><div class="pw-markdown">${markdownHTML(m.reply)}</div>${messageFeedbackButton(m)}</div>`;
    const own=speaker==='user'||speaker==='student'||m.isUser===true;
    return `<div class="pw-message ${own?'pw-message-self':''}"><div class="pw-message-meta"><strong>${own?'我':esc(ROLES.find(r=>r.id===role)?.label)}</strong>${m.createdAt?`<time>${esc(date(m.createdAt))}</time>`:''}${m.model?`<span>${esc(m.model)}</span>`:''}</div><div class="pw-markdown">${markdownHTML(m.content??m.text??m.message)}</div></div>`;
  }
  function chatHTML(){
    const person=ROLES.find(r=>r.id===role),history=roleMessages(role);
    return heading('同事通讯','各角色有独立目标与对话记录。带着作品和具体问题交流。')+`<div class="pw-chat-layout"><div class="pw-contacts" aria-label="对话角色">${ROLES.map(r=>`<button class="pw-contact ${r.id===role?'pw-is-active':''}" data-action="role" data-role="${r.id}" aria-pressed="${r.id===role}"><span class="pw-avatar">${r.initial}</span><span><strong>${r.name}</strong><small>${r.label}</small></span><span class="pw-chat-count">${roleMessages(r.id).length}</span></button>`).join('')}</div><section class="pw-conversation"><div class="pw-conversation-head"><span class="pw-avatar">${person.initial}</span><div><h2>${person.name} · ${person.label}</h2><p>${person.goal}</p><small>基于已保存文档 · 项目版本 ${esc(revision)}</small></div></div><div class="pw-message-list" role="log" aria-label="${person.label}对话记录" aria-live="polite">${history.length?history.map(messageHTML).join(''):`<div class="pw-chat-empty"><h3>开始与${person.label}沟通</h3><p>${person.job}。发送后会调用真实模型，历史由服务器保存。</p>${button('将建议问题放入输入框','chat-starter')}</div>`}${busy==='chat'?'<div class="pw-chat-pending" role="status">正在等待模型回复…</div>':''}</div>${chatErrors[role]?`<p class="pw-inline-error" role="alert">${esc(chatErrors[role])} 输入已保留，可重试。</p>`:''}<form class="pw-composer" data-form="chat"><label for="${uid}-chat">发给${person.label}</label><textarea id="${uid}-chat" data-chat-input rows="3" maxlength="6000" placeholder="描述具体问题、你的判断与需要确认的事项" ${busy?'disabled':''}>${esc(state.chatDrafts[role])}</textarea><div class="pw-composer-foot"><span data-chat-draft-status>草稿按角色保存 · Ctrl / ⌘ + Enter 发送</span><button class="pw-btn pw-btn-primary" type="submit" ${busy?'disabled':''}>${busy==='chat'?'发送中…':'发送消息'}</button></div></form>${feedbackDraftHTML()}</section></div>`;
  }
  function docsHTML(){
    const d=DAYS.find(d=>d.doc===doc);
    return heading('项目文档','所有文字均由你编辑，自动保存到当前账户。提交按今日阶段校验。',button(`${icon('download')} 下载 Markdown`,'download-doc'))+`<div class="pw-doc-tabs" aria-label="文档选择">${Object.entries(DOCS).map(([k,v])=>`<button data-action="document" data-doc="${k}" class="${k===doc?'pw-is-active':''}" aria-pressed="${k===doc}">${esc(v)}<span>${docLabel(k)}</span></button>`).join('')}</div><div class="pw-editor-toolbar"><span>第 ${d.id} 天 · ${esc(DOCS[doc])}</span><div>${button('插入写作提纲','outline',false,state.docs[doc]?'disabled title="已有文字时不覆盖草稿"':'')}${button('保存文档','save',false,busy?'disabled':'')}</div></div><section class="pw-document"><h2>${esc(DOCS[doc])}</h2><p class="pw-document-goal">${esc(d.goal)}</p><label class="pw-sr-only" for="${uid}-document">${esc(DOCS[doc])}正文</label><textarea id="${uid}-document" class="pw-document-input" maxlength="20000" data-field="docs.${doc}" spellcheck="false" placeholder="写下你的分析、证据和决定。可以先插入提纲，再用实际工作结果补充。" ${busy?'disabled':''}>${esc(state.docs[doc])}</textarea><div class="pw-document-foot"><span data-doc-length>${state.docs[doc].length} 字符</span><span>引用资料和任务试用记录，便于评审追溯</span></div></section>${feedbackHTML(doc)}`;
  }
  function dataRows(){return FUNNEL.filter(r=>(cohort==='全部'||r.cohort===cohort)&&(channel==='全部'||r.channel===channel)).sort((a,b)=>{const av=a[sortKey],bv=b[sortKey];return (typeof av==='number'?av-bv:String(av).localeCompare(String(bv),'zh-CN'))*(sortAsc?1:-1);});}
  function calculate(){const rows=dataRows(),total=rows.reduce((s,r)=>{for(const k of ['visits','asked','sourced','completed'])s[k]+=r[k];return s;},{visits:0,asked:0,sourced:0,completed:0});const info={completion:{label:'首用完成率',n:'completed',d:'visits',formula:'完成任务 / 访问'},source:{label:'完成者中带来源比例',n:'sourced',d:'completed',formula:'完成且带来源 / 完成任务'},coverage:{label:'启动者中带来源比例',n:'sourced',d:'asked',formula:'完成且带来源 / 启动任务'},activation:{label:'任务启动率',n:'asked',d:'visits',formula:'启动任务 / 访问'},afterStart:{label:'启动后的完成率',n:'completed',d:'asked',formula:'完成任务 / 启动任务'}}[metric];return {rows,total,info,value:percent(total[info.n],total[info.d])};}
  function dataHTML(){
    const {rows,total,info,value}=calculate(),interviews=INTERVIEWS.filter(i=>(cohort==='全部'||i.cohort===cohort)&&(interviewTag==='全部'||i.tag===interviewTag)).sort((a,b)=>b.impact-a.impact),selected=interviews.find(i=>i.id===interviewId)||interviews[0];
    const cohortSelect=`<label>用户分组<select data-ui="cohort">${['全部',...new Set(FUNNEL.map(r=>r.cohort))].map(v=>`<option ${cohort===v?'selected':''}>${v}</option>`).join('')}</select></label>`;
    return heading('数据中心',`教学模拟数据 · ${esc(PROJECT_BRIEF.businessMetrics?.period||'项目观察窗口')}，${FUNNEL.reduce((n,r)=>n+r.visits,0)}名学生。先定位入口流失，再检查任务完成。`)+`<div class="pw-tabline"><button data-action="data-tab" data-tab="funnel" class="${dataTab==='funnel'?'pw-is-active':''}">首用漏斗</button><button data-action="data-tab" data-tab="interviews" class="${dataTab==='interviews'?'pw-is-active':''}">访谈证据</button></div><div class="pw-data-toolbar">${cohortSelect}${dataTab==='funnel'?`<label>入口<select data-ui="channel">${['全部',...new Set(FUNNEL.map(r=>r.channel))].map(v=>`<option ${channel===v?'selected':''}>${v}</option>`).join('')}</select></label><label>计算指标<select data-ui="metric"><option value="completion" ${metric==='completion'?'selected':''}>首用完成率</option><option value="source" ${metric==='source'?'selected':''}>完成者中带来源比例</option><option value="coverage" ${metric==='coverage'?'selected':''}>启动者中带来源比例</option><option value="activation" ${metric==='activation'?'selected':''}>任务启动率</option><option value="afterStart" ${metric==='afterStart'?'selected':''}>启动后的完成率</option></select></label>`:`<label>问题标签<select data-ui="interviewTag">${['全部','入口理解','来源信任','行动步骤'].map(v=>`<option ${interviewTag===v?'selected':''}>${v}</option>`).join('')}</select></label>`}<button class="pw-text-btn" data-action="reset-data">重置筛选</button></div>${dataTab==='funnel'?`<section class="pw-funnel"><h2>当前筛选的用户路径</h2>${[['visits','进入首页'],['asked','启动任务'],['completed','完成任务'],['sourced','完成且带来源']].map(([k,l])=>`<div class="pw-funnel-row"><span>${l}</span><div class="pw-funnel-track"><div class="pw-funnel-fill" style="width:${total.visits?total[k]/total.visits*100:0}%"></div></div><strong>${total[k]}</strong><span>${percent(total[k],total.visits)}</span></div>`).join('')}<div class="pw-calculation"><div><h3>${info.label}：${value}</h3><p>${info.formula} = ${total[info.n]} / ${total[info.d]}；先汇总人数再计算。</p><p class="pw-caption">筛选：${esc(cohort)} · ${esc(channel)}；引用 ${rows.map(r=>r.id).join('、')||'无数据'}。</p></div>${button('引用计算到调研报告','cite-funnel',true,rows.length?'':'disabled')}</div></section><div class="pw-table-scroll"><table class="pw-table"><caption>分组漏斗 · 点击列名排序</caption><thead><tr>${[['id','证据'],['cohort','分组'],['channel','入口'],['visits','访问'],['asked','启动'],['completed','完成'],['sourced','完成且带来源']].map(([k,l])=>`<th scope="col" aria-sort="${sortKey===k?(sortAsc?'ascending':'descending'):'none'}"><button data-action="sort" data-sort="${k}">${l}${sortKey===k?` · ${sortAsc?'升序':'降序'}`:''}</button></th>`).join('')}<th scope="col">完成率</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.id}</td><td>${r.cohort}</td><td>${r.channel}</td><td>${r.visits}</td><td>${r.asked}</td><td>${r.completed}</td><td>${r.sourced}</td><td>${percent(r.completed,r.visits)}</td></tr>`).join('')}</tbody></table></div>`:`<div class="pw-interviews"><div class="pw-interview-list">${interviews.length?interviews.map(i=>`<button data-action="interview" data-id="${i.id}" class="${selected?.id===i.id?'pw-is-active':''}"><span>${i.id} · ${i.cohort}</span><strong>${i.task}</strong><small>${i.tag} · 情境影响级别 ${i.impact}</small></button>`).join(''):'<p class="pw-empty-inline">该筛选没有访谈。调整分组或标签。</p>'}</div><article class="pw-interview-detail">${selected?`<span class="pw-tag">教学模拟访谈 · ${selected.id}</span><h2>${selected.task}</h2><blockquote>${selected.quote}</blockquote><dl><div><dt>用户分组</dt><dd>${selected.cohort}</dd></div><div><dt>主题编码</dt><dd>${selected.tag}</dd></div><div><dt>追问方向</dt><dd>询问操作背景、具体困难与现有替代办法，寻找支持或反驳你假设的证据。</dd></div></dl>${button('引用到调研报告','cite-interview',true,`data-id="${selected.id}"`)}`:'<p>选择一条访谈查看原文。</p>'}</article></div>`}`;
  }
  function runBrief(r,inspect=false){
    if(!r)return '<div class="pw-empty-inline">尚未试用。用同一个问题分别执行两种方案，再观察实际结果。</div>';
    const failed=r.status==='failed',code=typeof r.error?.code==='string'?r.error.code.slice(0,80):'',message=typeof r.error?.message==='string'&&r.error.message.trim()?r.error.message.slice(0,600):'服务器未提供失败原因，请查看执行详情后重试。';
    // Only the API's public error summary is displayed. Failed output and raw
    // provider/error objects are never presented as an answer.
    const output=failed?`<p>执行失败，本次结果不可作为成功引用。</p><p class="pw-inline-error">${code?`<strong>${esc(code)}</strong> · `:''}${esc(message)}</p>`:markdownHTML(textValue(r.output)||'服务器未返回输出');
    return `<div class="pw-run-meta"><span class="pw-tag">${r.stale?'已过时':failed?'执行失败':r.status==='succeeded'?'执行成功':'执行未成功'}</span><time>${esc(date(r.createdAt))}</time></div><h3>任务问题</h3><p class="pw-run-input">${esc(r.input)}</p><h3>${failed?'失败原因':'实际回答'}</h3><div class="pw-run-output pw-markdown">${output}</div><details><summary>模型、用量与执行版本</summary><dl class="pw-run-facts"><div><dt>运行 ID</dt><dd>${esc(r.id)}</dd></div><div><dt>模型</dt><dd>${esc(r.model||'未提供')}</dd></div><div><dt>配置版本</dt><dd>${esc(textValue(r.configVersion)||'未提供')}</dd></div><div><dt>用量</dt><dd>${esc(textValue(r.usage)||'未提供')}</dd></div></dl></details>${inspect?button('查看执行详情','inspect-run',false,`data-id="${esc(r.id)}"`):''}`;
  }
  function labHTML(){
    const selected=runs.find(r=>r.id===selectedRun)||runs[0],paired=pair(),{baseline,candidate,ready}=paired,latest=attempts();
    return heading('校园助手试用与改进','先用具体任务试用，再核对通知原文，记录自己的判断。',button('刷新运行证据','refresh',false,busy?'disabled':''))+`<div class="pw-lab-config"><section class="pw-test-bench"><h2>试用同一个任务</h2><label>测试问题<select data-ui="testId" ${busy?'disabled':''}>${TESTS.map(t=>`<option value="${t.id}" ${t.id===testId?'selected':''}>${esc(t.title)}</option>`).join('')}<option value="custom" ${testId==='custom'?'selected':''}>自定义补充问题</option></select></label><label for="${uid}-run-input">测试输入</label><textarea id="${uid}-run-input" data-run-input maxlength="6000" rows="4" ${busy?'disabled':''}>${esc(runInput)}</textarea><div class="pw-actions">${button(busy==='baseline'?'当前助手执行中…':'试用当前助手','run',day<3,`data-mode="baseline" ${busy?'disabled':''}`)}${button(busy==='candidate'?'改进方案执行中…':'试用改进方案','run',day>=3,`data-mode="candidate" ${busy?'disabled':''}`)}</div>${busy==='baseline'||busy==='candidate'?'<p role="status">正在执行，请等待实际结果。</p>':''}<details><summary>工具与运行说明</summary><p>当前助手 baseline 固定无工具。改进方案 candidate 使用服务器已保存的规则和工具权限。运行成功后仍需核对原文与判据，配置版本、来源及失败原因见执行记录。</p></details></section><details class="pw-config-editor" ${day>=3?'open':''}><summary>改进回答规则与工具权限</summary><label for="${uid}-prompt">希望助手怎样回答</label><textarea id="${uid}-prompt" data-field="agentConfig.systemPrompt" maxlength="6000" rows="6" placeholder="定义目标、来源规则与缺失资料的处理" ${busy?'disabled':''}>${esc(state.agentConfig.systemPrompt)}</textarea><fieldset class="pw-tools" ${busy?'disabled':''}><legend>允许使用的工具</legend>${TOOLS.map(t=>`<label><input type="checkbox" data-tool="${t.id}" ${state.agentConfig.enabledTools.includes(t.id)?'checked':''}><span><strong>${t.name}</strong><small>${t.help}</small></span></label>`).join('')}</fieldset><div class="pw-actions">${button('保存改进规则','save',true,busy?'disabled':'')}${button('放入提示词起点','prompt-starter',false,state.agentConfig.systemPrompt?'disabled':'')}</div></details></div><section class="pw-experiment"><div class="pw-section-head"><h2>当前输入的真实结果</h2><span data-pair-status>${pairStatus(paired,latest)}</span></div><div class="pw-run-comparison">${comparisonHTML(latest)}</div>${button('引用试用结果到需求文档','cite-runs',false,`data-baseline="${esc(baseline?.id||'')}" data-candidate="${esc(candidate?.id||'')}" ${ready?'':'disabled'}`)}</section>${day>=4?evaluationHTML():`<details class="pw-evaluation-early"><summary>展开五类评估与修订</summary>${evaluationHTML()}</details>`}${day===3?prototypeHTML():`<details class="pw-prototype-early"><summary>编辑与预览任务入口</summary>${prototypeHTML()}</details>`}<section class="pw-run-history"><h2>试用历史与执行详情</h2>${runs.length?`<label>查看一次运行<select data-ui="selectedRun">${runs.map(r=>`<option value="${esc(r.id)}" ${selected?.id===r.id?'selected':''}>${r.mode==='baseline'?'当前助手':'改进方案'} · ${esc(r.status)}${r.stale?' · 已过时':''} · ${esc(String(r.input||'').slice(0,32))}</option>`).join('')}</select></label><details class="pw-run-record"><summary>查看回答与执行过程</summary>${runBrief(selected)}${traceHTML(selected?.trace)}</details>`:'<p>运行后可在这里回看实际记录。</p>'}</section>`;
  }
  function traceHTML(trace){if(!trace)return '<p>服务器未提供 trace。</p>';const entries=Array.isArray(trace)?trace:[trace];return `<ol class="pw-trace">${entries.map((entry,index)=>`<li><strong>步骤 ${index+1}${entry?.tool||entry?.name?` · ${esc(entry.tool||entry.name)}`:''}</strong><pre>${esc(textValue(entry))}</pre></li>`).join('')}</ol>`;}
  function resourceHTML(){
    const alternatives=PROJECT_BRIEF.businessContext?.alternatives||[];
    return `<section class="pw-resources"><h2>这轮先解决哪一段</h2><p>${esc(PROJECT_BRIEF.businessContext?.selectionRule||'比较用户损失、证据、投入和依赖，确定本轮重点。')}</p><div class="pw-table-scroll"><table class="pw-table"><caption>方案与资源取舍 · 教学团队</caption><thead><tr><th>方案</th><th>用户价值与假设</th><th>投入与依赖</th><th>操作</th></tr></thead><tbody>${alternatives.map(a=>`<tr><th scope="row">${esc(a.title)}</th><td>${esc(a.value)}<p>${esc(a.hypothesis)}</p></td><td>${esc(a.cost)}<p>${esc(a.dependency)}</p></td><td><button class="pw-text-btn" data-action="consider-solution" data-id="${esc(a.id)}">列入取舍草稿</button></td></tr>`).join('')}</tbody></table></div></section>`;
  }
  function tasksHTML(){
    return heading('任务与会议','研发2天、设计1天；比较入口、清单引导和检索改进，选择本轮可交付范围。')+`${resourceHTML()}<div class="pw-tabline"><button data-action="task-tab" data-tab="board" class="${taskTab==='board'?'pw-is-active':''}">研发看板</button><button data-action="task-tab" data-tab="meeting" class="${taskTab==='meeting'?'pw-is-active':''}">协作评审议程</button></div>${taskTab==='board'?`<form class="pw-add-task" data-form="task"><label class="pw-sr-only" for="${uid}-task">新任务标题</label><input id="${uid}-task" data-task-input placeholder="添加一个有验收条件的研发任务" maxlength="200" value="${esc(taskDraft)}" ${busy?'disabled':''}><button class="pw-btn" type="submit" ${busy?'disabled':''}>添加任务</button>${!state.board.length?button('建立起始任务','seed-board'):''}</form><div class="pw-board">${[['todo','待处理'],['doing','进行中'],['done','已完成']].map(([status,label])=>`<section class="pw-board-column"><h2>${label}<span>${state.board.filter(t=>t.status===status||status==='todo'&&!['doing','done'].includes(t.status)).length}</span></h2>${state.board.filter(t=>t.status===status||status==='todo'&&!['doing','done'].includes(t.status)).sort((a,b)=>a.priority.localeCompare(b.priority)).map(t=>`<article class="pw-task"><label class="pw-sr-only" for="${uid}-${esc(t.id)}">任务标题</label><input id="${uid}-${esc(t.id)}" data-board-id="${esc(t.id)}" data-board-key="title" value="${esc(t.title)}" ${busy?'disabled':''}><div class="pw-task-controls"><label>优先级<select data-board-id="${esc(t.id)}" data-board-key="priority" ${busy?'disabled':''}>${['P0','P1','P2'].map(p=>`<option ${t.priority===p?'selected':''}>${p}</option>`).join('')}</select></label><label>状态<select data-board-id="${esc(t.id)}" data-board-key="status" ${busy?'disabled':''}>${[['todo','待处理'],['doing','进行中'],['done','已完成']].map(([s,l])=>`<option value="${s}" ${t.status===s?'selected':''}>${l}</option>`).join('')}</select></label></div><button class="pw-text-btn" data-action="remove-task" data-id="${esc(t.id)}" ${busy?'disabled':''}>移除任务</button></article>`).join('')||'<p class="pw-board-empty">没有任务</p>'}</section>`).join('')}</div><section class="pw-decisions"><h2>研发约束与发布决策</h2><p>把沟通结论写成可以交接的约定；用对话、文档与运行 ID 支持取舍。</p><div class="pw-decision-grid">${[['scope','本期范围','做什么、延期什么，边界与验收条件'],['priority','优先级','哪些必须先做，哪些可延期'],['release','发布条件','灰度、观察指标、失败与回退条件'],['rationale','取舍理由','引用调研、运行与沟通证据解释取舍']].map(([k,l,p])=>`<label>${l}<textarea data-field="decisions.${k}" maxlength="4000" rows="4" placeholder="${p}" ${busy?'disabled':''}>${esc(state.decisions[k])}</textarea></label>`).join('')}</div></section>`:`<section class="pw-meeting"><div class="pw-meeting-header"><span class="pw-tag">待主持 · 教学评审议程</span><h2>校园助手 · 需求与发布评审</h2><p>这是供你组织讨论的议程。与各角色实际交流后，将意见、证据和决议记录在相关文档中。</p></div><div class="pw-meeting-body"><ol class="pw-agenda"><li><strong>问题与范围</strong><p>说明调研结论、成功标准、必做项与延期项。</p>${button('与负责人确认','go',false,'data-view="chat" data-role="manager"')}</li><li><strong>Agent 与研发可行性</strong><p>比较各方案投入和依赖，结合任务试用讨论研发、设计排期与异常处理。</p>${button('向研发评审','go',false,'data-view="chat" data-role="developer"')}</li><li><strong>体验与验收</strong><p>讨论入口、来源、错误提示和验收用例。</p>${button('向设计评审','go',false,'data-view="chat" data-role="designer"')}</li><li><strong>发布决定</strong><p>核对指标、未解问题、回退与后续负责人。</p>${button('与业务讨论','go',false,'data-view="chat" data-role="business"')}</li></ol><div class="pw-meeting-notes"><label for="${uid}-review">${esc(DOCS.review)}</label><textarea id="${uid}-review" data-field="docs.review" maxlength="20000" rows="18" placeholder="记录实际讨论的证据、不同意见与决定。未讨论的事项标为待确认。" ${busy?'disabled':''}>${esc(state.docs.review)}</textarea><div class="pw-actions">${button('保存评估文档','save',true)}${button('在文档中继续编辑','go',false,'data-view="docs" data-doc="review"')}</div></div></div></section>`}`;
  }
  function knowledgeHTML(){
    const projectDocs=KNOWLEDGE.filter(k=>!['WS-K02','WS-K03'].includes(k.id));
    const all=[...projectDocs,...materials],selected=all.find(k=>k.id===knowledgeId)||all[0],actual=materials.some(k=>k.id===selected.id);
    return heading('知识与组织','查阅团队资料与校园通知原文，独立核对助手给出的材料、日期和出处。',button(materialsLoading?'正在读取…':'更新校园原文','materials',false,materialsLoading?'disabled':''))+`${materialsError?`<p class="pw-action-error" role="alert">校园原文读取失败：${esc(materialsError)}。点击“更新校园原文”重试。</p>`:''}<div class="pw-library"><nav class="pw-library-list" aria-label="资料目录"><h3>项目资料</h3>${projectDocs.map(k=>`<button data-action="knowledge" data-id="${k.id}" class="${k.id===knowledgeId?'pw-is-active':''}">${icon('doc')}<span><strong>${k.title}</strong><small>${k.id}</small></span></button>`).join('')}<h3>校园原文</h3>${materials.map(k=>`<button data-action="knowledge" data-id="${esc(k.id)}" class="${k.id===knowledgeId?'pw-is-active':''}">${icon('doc')}<span><strong>${esc(k.title)}</strong><small>${esc(k.id)}</small></span></button>`).join('')||'<p class="pw-caption">尚未读取原文，请更新校园资料。</p>'}</nav><article class="pw-knowledge-document"><h2>${esc(selected.title)}</h2><span class="pw-tag">${esc(selected.id)} · ${actual?'Agent 工具同源原文':'项目教学资料'}</span><div class="pw-knowledge-body">${esc(actual?selected.content:selected.body)}</div>${actual&&selected.actions?.length?`<h3>资料中的行动项</h3><ul class="pw-source-actions">${selected.actions.map(a=>`<li>${esc(textValue(a))}</li>`).join('')}</ul>`:''}${button('引用到当前文档','cite-knowledge',false,`data-id="${esc(selected.id)}"`)}${actual?`<details><summary>资料版本</summary><p class="pw-caption">${esc(datasetVersion||'服务器未提供版本')} · ${esc(selected.kind)}</p></details>`:''}</article></div><section class="pw-organization"><h2>团队组织与职责</h2><table class="pw-table"><caption>教学团队</caption><thead><tr><th>角色</th><th>职责与资源</th><th>联系</th></tr></thead><tbody>${ROLES.map(r=>`<tr><td><strong>${r.name}</strong> · ${r.label}</td><td>${r.job}${PROJECT_BRIEF.teamConstraints?.find(c=>c.role===r.id)?`<p>${esc(PROJECT_BRIEF.teamConstraints.find(c=>c.role===r.id).constraint)}</p>`:''}</td><td><button class="pw-text-btn" data-action="go" data-view="chat" data-role="${r.id}">发起对话</button></td></tr>`).join('')}</tbody></table></section>`;
  }
  function reportStale(){return Boolean(report&&(report.stale||report.outdated||report.isStale||report.status==='stale'||report.status==='outdated'||editablePaths(state).filter(k=>!['activeDay','notes','lessonIds'].includes(k)&&!k.startsWith('journey.')&&!k.startsWith('chatDrafts.')).some(k=>!same(get(state,k),get(base,k)))));}
  function reportHTML(){
    const assessment=report?.assessment||report?.result||report?.evaluation||report,dimensions=assessment?.dimensions||report?.dimensions||[];
    return reportJobHTML()+heading('证据评分与返工','报告依据你的作品、对话和任务试用记录生成。提交与报告分别保存，可重试当前作品的评价。',button('刷新作品报告','refresh',false,busy?'disabled':''))+`<section class="pw-report-cover"><div><h2>${report?(reportStale()||['failed','pending','running'].includes(reportJob?.status)?'上次作品报告 · 待更新':'作品证据评分报告'):'等待五天项目交付'}</h2><p data-report-status>${esc(reportStatus())}</p><p class="pw-caption">${report?`报告 ID：${esc(report.id||'未提供')} · ${esc(date(report.createdAt||report.updatedAt))}`:`已提交 ${completed.length} / 5 天。`}</p></div>${button('编辑上线复盘','go',true,'data-view="docs" data-doc="retro"')}</section>${report?`<section class="pw-assessment"><p class="pw-report-summary">${esc(textValue(assessment.summary||report.summary))}</p>${dimensions.length?`<table class="pw-table"><caption>教学建议评分 · 待教师复核</caption><thead><tr><th>维度</th><th>评分</th><th>证据</th><th>理由与改进</th></tr></thead><tbody>${dimensions.map(d=>`<tr><th scope="row">${esc(d.label||d.name||RUBRIC.find(r=>r.id===d.id)?.name||RUBRIC.find(r=>r.id===d.id)?.title||d.id)}</th><td class="pw-score">${d.score==null?'证据不足':`${esc(d.score)} / 4`}</td><td>${(d.evidenceIds||[]).map(id=>`<button class="pw-evidence-ref" data-action="evidence" data-id="${esc(id)}">${esc(id)}</button>`).join(' ')||'未提供'}</td><td><p>${esc(textValue(d.reason))}</p><p>${esc(textValue(d.improvement))}</p></td></tr>`).join('')}</tbody></table>`:'<p>本次报告暂未提供维度评分。</p>'}${assessment.recommendations?.length?`<h2>改进建议</h2><ul>${(Array.isArray(assessment.recommendations)?assessment.recommendations:[assessment.recommendations]).map(r=>`<li>${esc(textValue(r))}</li>`).join('')}</ul>`:''}${button('下载本次报告','download-report')}</section>`:'<p class="pw-empty-inline">完成项目后在这里查看作品反馈与评分。</p>'}<section class="pw-submissions"><h2>提交记录与返工</h2>${submissions.length?`<ul>${submissions.map(s=>`<li><div><strong>第 ${esc(s.day)} 天</strong><details><summary>提交信息</summary><span>${esc(s.id)}</span></details><time>${esc(date(s.createdAt||s.submittedAt))}</time><span>${s.stale||s.outdated?'已过时':esc(s.status||'已提交')}</span></div><button class="pw-text-btn" data-action="day" data-day="${esc(s.day)}">返回修改</button></li>`).join('')}</ul>`:'<p>提交今日交付后，记录会出现在这里。</p>'}<p>返工保留旧记录，修改后重新提交并查看新的报告。</p></section><section class="pw-posttest"><h2>完成后测与学习归档</h2><p>完成学习后测，再到我的学习查看作品与报告。</p><div class="pw-actions">${button('完成学习后测','navigate',false,'data-route="/assessment/post"')}${button('打开我的学习','navigate',false,'data-route="/learning"')}</div></section>`;
  }
  function legacyHTML(){return heading('导入历史作品','历史成果单独归档为教学作品；当前课程进度由本次项目提交确认。')+`<section class="pw-legacy"><h2>手动归档自己的旧成果</h2><p>把已下载或备份的旧文档正文粘贴到下方，检查内容后确认导入。</p><form data-form="import"><label>作品标题<input data-import-title maxlength="150" value="${esc(importTitle)}" placeholder="例如：v11 校园助手需求文档" ${busy?'disabled':''}></label><label>历史作品正文<textarea data-import-content rows="12" maxlength="20000" placeholder="粘贴要归档的历史成果" ${busy?'disabled':''}>${esc(importContent)}</textarea></label><button class="pw-btn" type="submit" ${busy?'disabled':''}>${busy==='import'?'正在归档…':'确认并导入历史教学作品'}</button></form>${importStatus?`<p role="status">${esc(importStatus)}</p>`:''}</section>`;}

  function download(name,content,type='text/markdown;charset=utf-8'){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('已生成下载文件。','success');}
  const downloadProject=()=>download('校园助手_本页草稿.json',JSON.stringify({source:'v14 workspace draft',saved:seq===savedSeq,revision,state:clone(whiteState(state)),completedDays:completed,runs,messages,submissions,report},null,2),'application/json');
  function appendDoc(k,value){const next=(state.docs[k].trimEnd()?state.docs[k].trimEnd()+'\n\n':'')+value+'\n';if(next.length>20000){say('这次引用会超过文档长度限制，请先精简正文后再引用。','error');return;}state.docs[k]=next;markDirty();say(`已引用到${DOCS[k]}，请补充你的判断。`,'success');}
  function missingFrom(e){const data=e?.details||e?.data||e?.error||e;const list=data?.missing||data?.requirements||e?.missing||data?.details?.missing;if(data?.requirements?.checks){requirementsByDay=requirementsByDay.filter(r=>r.day!==data.requirements.day).concat(data.requirements);}return Array.isArray(list)?list.map(mapCheck): [mapCheck({message:errorText(e),view:'overview'})];}
  async function perform(kind,fn){if(busy||closing)return;busy=kind;actionError='';render();operationPromise=(async()=>{try{await fn();}catch(e){actionError=errorText(e);say(actionError,'error');}finally{busy='';render();}})();await operationPromise;operationPromise=null;}
  async function load(){
    if(courseId!=='ai-pm'){loadError='当前只有 ai-pm 课程提供此实训工作台。';saveStatus='error';render();return;}
    loadError='';render();try{const data=await request(path);if(data?.revision==null)throw new Error('课程状态缺少 revision。');state=whiteState(data.state);base=clone(state);revision=data.revision;metadata(data);
      day=DAYS.some(d=>d.id===Number(initialDay))?Number(initialDay):state.activeDay;
      view=NAV.some(([id])=>id===initialView)?initialView:currentDay().view;
      doc=Object.hasOwn(DOCS,initialDoc)?initialDoc:currentDay().doc;role=currentDay().role;
      day1DataOffered=day===1&&(view==='data'||view==='docs'&&doc==='brief');
      loaded=true;saveStatus='saved';sceneIndex=sceneLine=0;sceneOpen=dayScenes().some(s=>!state.journey.sceneSeen.includes(s.id));
      if(day!==state.activeDay){state.activeDay=day;markDirty();}render();await loadMaterials();}catch(e){loadError=errorText(e);saveStatus='error';render();}
  }
  async function go(target,opts={}){
    if(busy||closing)return;
    if(target==='refresh')return perform('refresh',async()=>{await flushSave();await syncEvidence();});
    if(target==='course'){try{await flushSave();await navigate(opts.route||'/course/ai-pm');}catch(e){actionError=errorText(e);render();}return;}
    try{await flushSave();}catch{/* Internal views retain the same draft; issue banner follows it. */}
    if(opts.day&&DAYS[Number(opts.day)-1]){day=Number(opts.day);state.activeDay=day;doc=currentDay().doc;role=currentDay().role;submitMissing=[];sceneIndex=sceneLine=0;sceneOpen=dayScenes().some(s=>!state.journey.sceneSeen.includes(s.id));markDirty();}
    if(target==='tasks'&&['board','decisions'].includes(opts.tab))taskTab='board';
    if(day===1&&(target==='data'||target==='docs'&&(!opts.doc||opts.doc==='brief')))day1DataOffered=true;
    if(opts.test&&TESTS.some(t=>t.id===opts.test)){testId=opts.test;runInput=TESTS.find(t=>t.id===testId).input;}
    if(opts.caseId&&EVALUATION_CASES.some(c=>c.id===opts.caseId)){testId=opts.caseId;runInput=caseFor(testId).input;}
    view=target;if(opts.doc&&DOCS[opts.doc])doc=opts.doc;if(opts.role&&ROLES.some(r=>r.id===opts.role))role=opts.role;actionError='';render();const main=root.querySelector('.pw-main');main?.scrollTo({top:0});if(opts.day){main?.scrollIntoView({block:'start'});main?.focus({preventScroll:true});}
    if(opts.caseId){const row=root.querySelector(`[data-case-row="${opts.caseId}"]`);row?.setAttribute('open','');row?.closest('.pw-evaluation-early')?.setAttribute('open','');row?.scrollIntoView({block:'nearest'});row?.querySelector('summary')?.focus({preventScroll:true});}
    if(opts.tab==='decisions'){const decisions=root.querySelector('.pw-decisions');decisions?.scrollIntoView({block:'start'});decisions?.querySelector('textarea')?.focus({preventScroll:true});}
  }
  async function sendChat(){
    const r=role,message=state.chatDrafts[r].trim();if(message.length>4000){say('发送消息最多4000字符，较长草稿可分段发送。','error');return;}if(!message){say('先写下要发送的问题。','error');return;}
    await perform('chat',async()=>{
      try{
        await flushSave();const result=await request('/roles/chat',{method:'POST',body:{courseId,role:r,message}});
        if(result?.revision!=null)revision=result.revision;
        if(!result?.reply)throw new Error('服务器未返回角色回复；输入已保留。');
        state.chatDrafts[r]='';chatErrors[r]='';markDirty();
        if(result.message?.id&&!messages.some(m=>m.id===result.message.id))messages.push({...result.message,role:r});
        try{await syncEvidence();}catch(e){
          // Display only returned server evidence, and retry reading its canonical history.
          if(result.message?.id&&!messages.some(m=>m.id===result.message.id))messages.push({...result.message,role:r});
          actionError=`对话已返回，历史读取失败：${errorText(e)}。点击刷新证据重试。`;
        }
        await flushSave();say('收到角色回复。','success');
      }catch(e){chatErrors[r]=errorText(e);throw e;}
    });
  }
  async function submitDay(){await perform('submit',async()=>{
    submitMissing=[];await flushSave();
    try{
      const result=await request('/courses/ai-pm/submit',{method:'POST',body:{day}});metadata(result);
      if(result?.revision!=null)revision=result.revision;
      if(result?.state){state=whiteState(result.state);base=clone(state);savedSeq=seq;}
      if(result?.submission&&!submissions.some(s=>s.id===result.submission.id))submissions.unshift(result.submission);
      if(!Array.isArray(result?.completedDays))await syncEvidence();
      say(completed.includes(day)?`第 ${day} 天作品已提交。`:'请查看本次交付状态。','success');
    }catch(e){submitMissing=missingFrom(e);throw e;}
  });}
  async function runAgent(mode){
    const input=runInput.trim();if(!input){say('先选择或输入测试问题。','error');return;}
    if(mode==='candidate'&&!state.agentConfig.systemPrompt.trim()){actionError='先写明希望助手如何回答，再试用改进方案。';render();return;}
    await perform(mode,async()=>{
      if(seq===savedSeq){seq++;saveStatus='dirty';}await flushSave();
      let result;
      try{result=await request('/agent/run',{method:'POST',body:{courseId,mode,input}});}
      catch(e){
        // The API may persist failed runs while throwing a non-2xx transport error.
        // Read canonical evidence, preserving the prompt and the test input.
        try{await syncEvidence();selectedRun=runs[0]?.id||selectedRun;}catch{/* The request error remains actionable. */}
        throw e;
      }
      if(result?.revision!=null)revision=result.revision;
      if(!result?.run?.id)throw new Error('服务器未返回运行记录；测试输入已保留。');
      runs=[result.run,...runs.filter(r=>r.id!==result.run.id)];selectedRun=result.run.id;
      try{await syncEvidence();}catch(e){actionError=`运行已返回，历史读取失败：${errorText(e)}。可以刷新证据重试。`;}
      say(result.run.status==='succeeded'?'真实运行已记录。':'服务器记录了本次运行状态，请查看 trace。',result.run.status==='succeeded'?'success':'error');
    });
  }
  async function onClick(event){
    const el=event.target.closest('[data-action]');if(!el||!root.contains(el)||el.disabled)return;const action=el.dataset.action;
    if(!loaded&&!['load','download-project'].includes(action))return;
    if(busy&&!['download-project','download-doc'].includes(action))return;
    if(action==='scene-replay'){renderedScene='';sceneIndex=sceneLine=0;sceneOpen=true;render();root.querySelector('[data-action="scene-next"]')?.focus({preventScroll:true});return;}
    if(action==='scene-skip'){closeScene();return;}
    if(action==='scene-next'){sceneNext();return;}
    if(action==='scene-back'){
      if(sceneLine>0)sceneLine--;else if(sceneIndex>0){sceneIndex--;sceneLine=sceneLines(dayScenes()[sceneIndex]).length-1;}
      render();root.querySelector('[data-action="scene-back"]')?.focus({preventScroll:true});return;
    }
    if(action==='case-run'){
      const item=caseFor(el.dataset.id);if(item.input!==item.input.trim())editCase(item.id,'input',item.input.trim());runInput=item.input.trim();testId=item.id;return runAgent(el.dataset.mode);
    }
    if(action==='case-bind')return perform('case-bind',async()=>{
      await flushSave();await syncEvidence();if(conflict)throw new Error('请先合并版本冲突。');
      let item=caseFor(el.dataset.id);if(item.input!==item.input.trim()){editCase(item.id,'input',item.input.trim());item=caseFor(item.id);}
      const pair=matchingAttempts(runs,item.input,state.agentConfig,base.agentConfig);
      if(!pair.ready)throw new Error('此样本缺少当前输入和配置的两次运行，请运行后再绑定。');
      editCase(item.id,'baselineRunId',pair.baseline.id);editCase(item.id,'candidateRunId',pair.candidate.id);await flushSave();
    });
    if(action==='cite-evaluation'){
      const lines=EVALUATION_CASES.map(def=>{
        const item=caseFor(def.id),facts=caseEvidence(item,runs,state.agentConfig,base.agentConfig);
        return `${def.title}\n输入：${item.input}\n判据：${item.expected}\nBaseline：${facts.baseline?.id||'未绑定'} · ${facts.baseline?.configVersion||'版本未提供'}\nCandidate：${facts.candidate?.id||'未绑定'} · ${facts.candidate?.configVersion||'版本未提供'}\n状态：${facts.label}\n核查、问题与修订：${item.notes||'待补充'}`;
      });appendDoc('review','[五类评估记录]\n'+lines.join('\n\n'));return;
    }
    if(action==='prototype-run'){runInput=state.entryPrototype.example;testId='custom';return runAgent('candidate');}
    if(action==='feedback-link'){
      if(!messages.some(m=>m.id===el.dataset.id&&m.reply))return;
      feedbackDraft={messageId:el.dataset.id,docKey:doc};render();root.querySelector('[data-feedback-doc]')?.focus();return;
    }
    if(action==='feedback-cancel'){feedbackDraft=null;render();return;}
    if(action==='feedback-create'){
      if(!feedbackDraft)return;
      const {messageId,docKey}=feedbackDraft;
      if(!state.feedbackItems.some(i=>i.messageId===messageId&&i.docKey===docKey)){
        if(state.feedbackItems.length>=30){say('反馈记录已达30项，请继续处理已有记录。','error');return;}
        state.feedbackItems.push({id:`feedback-${(globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2,10)}`)}`,messageId,docKey,disposition:'open',reason:'',resolution:''});markDirty();
      }
      feedbackDraft=null;return go('docs',{doc:docKey});
    }
    if(action==='feedback-recheck'){
      const item=state.feedbackItems.find(i=>i.id===el.dataset.id),message=messages.find(m=>m.id===item?.messageId);
      if(!item||!message)return;
      if(item.disposition==='open'||!item.reason.trim()||!item.resolution.trim()){say('先写下你的处理、理由与修订或后续安排。','error');return;}
      await flushSave();role=message.role;
      const draft=`请继续核对你对${DOCS[item.docKey]}的意见（消息 ${item.messageId}）。我选择${({accepted:'采纳',deferred:'暂缓',disagreed:'不同意'})[item.disposition]}，理由：${item.reason}。修订或安排：${item.resolution}。请依据当前保存的文档继续追问。`;
      if(state.chatDrafts[role].trim()){say('这个角色已有未发送草稿，请先处理后再放入核对问题。','error');return go('chat',{role});}
      state.chatDrafts[role]=draft.slice(0,6000);markDirty();return go('chat',{role});
    }
    if(action==='report-retry')return perform('report-retry',async()=>{
      await flushSave();
      const result=await request('/courses/ai-pm/report/retry',{method:'POST',body:{revision}});metadata(result);
      if(result?.revision!=null)revision=result.revision;await syncEvidence();say(reportJob?.status==='ready'?'新报告已生成。':reportStatus(),reportJob?.status==='failed'?'error':'info');
    });
    if(action==='go')return go(el.dataset.view,{doc:el.dataset.doc,role:el.dataset.role,day:el.dataset.targetDay,tab:el.dataset.taskTab,route:el.dataset.route,caseId:el.dataset.case,test:el.dataset.test});
    if(action==='load')return load();
    if(action==='materials')return loadMaterials();
    if(action==='save'){try{await flushSave();say('作品已保存。','success');}catch(e){say(errorText(e),'error');}return;}
    if(action==='read-conflict')return readConflict();
    if(action==='merge-conflict')return mergeConflict();
    if(action==='download-project')return downloadProject();
    if(action==='download-doc')return download(`${DOCS[doc]}.md`,`# ${DOCS[doc]}\n\n${state.docs[doc]}\n\n---\n职场前传 v14 · ${seq===savedSeq?'服务器已保存':'本页未保存草稿'} · 教学项目\n`);
    if(action==='download-report')return download('校园助手_服务器证据报告.json',JSON.stringify(report,null,2),'application/json');
    if(action==='submit')return submitDay();
    if(action==='run')return runAgent(el.dataset.mode);
    if(action==='refresh')return perform('refresh',async()=>{await flushSave();await syncEvidence();say('已读取服务器最新证据。','success');});
    if(action==='day'){const nextDay=Number(el.dataset.day);if(DAYS[nextDay-1])return go(DAYS[nextDay-1].view,{day:nextDay});return;}
    if(action==='document'){try{await flushSave();}catch{}doc=el.dataset.doc;render();return;}
    if(action==='role'){role=el.dataset.role;render();return;}
    if(action==='chat-starter'){state.chatDrafts[role]=state.chatDrafts[role]||ROLES.find(r=>r.id===role).starter;markDirty();render();root.querySelector('[data-chat-input]')?.focus();return;}
    if(action==='outline'){if(!state.docs[doc]){state.docs[doc]=OUTLINES[doc];markDirty();render();}return;}
    if(action==='prompt-starter'){if(!state.agentConfig.systemPrompt){state.agentConfig.systemPrompt='你是校园知识助手。先理解学生要完成的任务，按需使用允许的知识检索、通知读取和清单工具。回答引用实际资料来源，区分已核实的信息与缺失内容。没有可靠日期或规定时不要猜测，说明应去哪个正式渠道确认。给出简洁、可执行的下一步。';markDirty();render();}return;}
    if(action==='data-tab'){dataTab=el.dataset.tab;render();return;}
    if(action==='task-tab'){taskTab=el.dataset.tab;render();return;}
    if(action==='sort'){sortAsc=sortKey===el.dataset.sort?!sortAsc:false;sortKey=el.dataset.sort;render();return;}
    if(action==='reset-data'){cohort=channel=interviewTag='全部';render();return;}
    if(action==='interview'){interviewId=el.dataset.id;render();return;}
    if(action==='cite-funnel'){const {rows,total,info,value}=calculate();appendDoc('research',`[教学模拟漏斗：${rows.map(r=>r.id).join('、')}]\n筛选：${cohort} / ${channel}。${info.label} = ${info.formula} = ${total[info.n]} / ${total[info.d]} = ${value}。\n我的判断：`);return;}
    if(action==='cite-interview'){const i=INTERVIEWS.find(i=>i.id===el.dataset.id);if(i)appendDoc('research',`[教学模拟访谈 ${i.id} · ${i.cohort} · ${i.tag}]\n“${i.quote}”\n我的判断与待验证问题：`);return;}
    if(action==='cite-runs')return perform('cite',async()=>{
      await flushSave();await syncEvidence();
      if(conflict)throw new Error('请先处理作品版本冲突，再引用运行。');
      const {baseline,candidate,ready}=pair();
      if(!ready)throw new Error('当前输入或配置没有有效配对，请分别运行后再引用。');
      appendDoc('prd',`[真实模型运行对比]\nBaseline run：${baseline.id} · 配置版本：${baseline.configVersion}\nCandidate run：${candidate.id} · 配置版本：${candidate.configVersion}\n同题输入：${baseline.input}\n我的观察（来源、工具、输出、用量与失败状态）：`);
    });
    if(action==='inspect-run'){selectedRun=el.dataset.id;render();root.querySelector('.pw-run-record')?.setAttribute('open','');root.querySelector('.pw-run-record')?.scrollIntoView({block:'nearest'});return;}
    if(action==='seed-board'){if(!state.board.length){state.board=[['明确首次提问入口与示例','P0'],['接入来源展示与工具失败处理','P0'],['完成同题回归与验收记录','P1']].map(([title,priority],i)=>({id:`task-${Date.now()}-${i}`,title,priority,status:'todo'}));markDirty();render();}return;}
    if(action==='consider-solution'){const a=PROJECT_BRIEF.businessContext?.alternatives?.find(a=>a.id===el.dataset.id);if(a){state.decisions.scope+=(state.decisions.scope?'\n':'')+`待评估方案：${a.title}；预计投入：${a.cost}；依赖：${a.dependency}。`;markDirty();render();say('已列入范围草稿，请结合证据决定保留或延期。','success');}return;}
    if(action==='remove-task'){state.board=state.board.filter(t=>t.id!==el.dataset.id);markDirty();render();return;}
    if(action==='knowledge'){knowledgeId=el.dataset.id;render();return;}
    if(action==='cite-knowledge'){const k=[...KNOWLEDGE,...materials].find(k=>k.id===el.dataset.id);if(k)appendDoc(doc,`[${k.id}：${k.title}]\n${k.content?`原文：${k.content}\n`:''}我的判断与引用要点：`);return;}
    if(action==='evidence'){const id=el.dataset.id;if(runs.some(r=>r.id===id)){view='lab';selectedRun=id;render();root.querySelector('.pw-run-record')?.setAttribute('open','');return;}const evidence=(report?.evidence||[]).find(e=>e.id===id);const key=evidence?.docKey||id.split(':doc:')[1]||id.replace(/^doc[s]?[.:/-]/,'');if(DOCS[key])return go('docs',{doc:key});if(evidence?.role)return go('chat',{role:evidence.role});say(`证据 ${id}：请在提交记录、对应文档或运行记录中核对。`);return;}
    if(action==='navigate'){try{await flushSave();await navigate(el.dataset.route);}catch(e){actionError=errorText(e);render();}return;}
  }
  function onInput(event){
    const el=event.target;if(busy||closing)return;
    if(el.dataset.caseId&&['input','expected','notes'].includes(el.dataset.caseKey)){editCase(el.dataset.caseId,el.dataset.caseKey,el.value);updateEvaluation();return;}
    if(el.dataset.feedbackId&&['reason','resolution'].includes(el.dataset.feedbackKey)){const item=state.feedbackItems.find(i=>i.id===el.dataset.feedbackId);if(item){item[el.dataset.feedbackKey]=el.value;markDirty();}return;}
    if(el.dataset.field){set(state,el.dataset.field,el.value);markDirty();if(el.dataset.field.startsWith('entryPrototype.'))updatePrototype();if(el.dataset.field==='agentConfig.systemPrompt')invalidateCaseConfig();const count=root.querySelector('[data-doc-length]');if(count&&el.dataset.field.startsWith('docs.'))count.textContent=`${el.value.length} 字符`;return;}
    if(el.hasAttribute('data-chat-input')){state.chatDrafts[role]=el.value;markDirty();}
    if(el.hasAttribute('data-run-input')){runInput=el.value;testId=TESTS.find(t=>t.input===runInput)?.id||'custom';const select=root.querySelector('[data-ui="testId"]');if(select)select.value=testId;updateChrome();}
    if(el.hasAttribute('data-task-input'))taskDraft=el.value;
    if(el.hasAttribute('data-import-title'))importTitle=el.value;
    if(el.hasAttribute('data-import-content'))importContent=el.value;
    if(el.dataset.boardId&&el.dataset.boardKey==='title'){const t=state.board.find(t=>t.id===el.dataset.boardId);if(t){t.title=el.value;markDirty();}}
  }
  function onChange(event){
    const el=event.target;if(busy||closing)return;
    if(el.dataset.caseId&&['verdict','baselineRunId','candidateRunId'].includes(el.dataset.caseKey)){const item=caseFor(el.dataset.caseId);if(item.input!==item.input.trim())editCase(item.id,'input',item.input.trim());editCase(el.dataset.caseId,el.dataset.caseKey,el.value);render();return;}
    if(el.hasAttribute('data-feedback-doc')){if(feedbackDraft)feedbackDraft.docKey=el.value;return;}
    if(el.dataset.feedbackId&&el.dataset.feedbackKey==='disposition'){const item=state.feedbackItems.find(i=>i.id===el.dataset.feedbackId);if(item){item.disposition=el.value;markDirty();}return;}
    if(el.dataset.tool){state.agentConfig.enabledTools=TOOLS.filter(t=>t.id===el.dataset.tool?el.checked:state.agentConfig.enabledTools.includes(t.id)).map(t=>t.id);invalidateCaseConfig();markDirty();return;}
    if(el.dataset.conflict){if(conflict)conflict.choices[el.dataset.conflict]=el.value;return;}
    if(el.dataset.boardId){const t=state.board.find(t=>t.id===el.dataset.boardId);if(t){t[el.dataset.boardKey]=el.value;markDirty();render();}return;}
    switch(el.dataset.ui){case 'cohort':cohort=el.value;break;case 'channel':channel=el.value;break;case 'metric':metric=el.value;break;case 'interviewTag':interviewTag=el.value;break;case 'selectedRun':selectedRun=el.value;break;case 'testId':testId=el.value;if(testId!=='custom')runInput=TESTS.find(t=>t.id===testId).input;break;default:return;}
    render();
  }
  async function onSubmit(event){
    const form=event.target.closest('[data-form]');if(!form)return;event.preventDefault();if(busy||closing)return;
    if(form.dataset.form==='chat')return sendChat();
    if(form.dataset.form==='task'){if(!taskDraft.trim()){say('请写任务标题。','error');return;}state.board.push({id:`task-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,title:taskDraft.trim(),priority:'P1',status:'todo'});taskDraft='';markDirty();render();return;}
    if(form.dataset.form==='import'){if(!importTitle.trim()||!importContent.trim()){say('填写标题与历史正文后再导入。','error');return;}await perform('import',async()=>{const result=await request('/imports/legacy',{method:'POST',body:{title:importTitle.trim(),content:importContent,sourceVersion:'v11'}});if(!result?.artifact?.id)throw new Error('服务器未确认导入，请保留输入并重试。');importStatus=`已归档历史教学作品 ${result.artifact.id}，不计入新课程完成。`;say(importStatus,'success');});}
  }
  const onKey=event=>{if(event.target.hasAttribute('data-chat-input')&&event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();sendChat();}};
  const onToggle=event=>{if(event.target.classList?.contains('pw-all-tools'))toolsOpen=event.target.open;};
  const onLeave=event=>{if(loaded&&(seq>savedSeq||savePromise||busy)){event.preventDefault();event.returnValue='';}};
  // Rendering can detach the event target before document listeners inspect its
  // ancestry. Own these events here so the shell cannot handle scene/chat actions
  // a second time after their target has left #workspace-container.
  const localHandlers=Object.fromEntries(Object.entries({click:onClick,input:onInput,change:onChange,submit:onSubmit}).map(([type,handler])=>[type,event=>{event.stopPropagation();return handler(event);} ]));
  root.addEventListener('toggle',onToggle,true);for(const [type,handler] of Object.entries(localHandlers))root.addEventListener(type,handler);root.addEventListener('keydown',onKey);window.addEventListener('beforeunload',onLeave);
  await load();
  return {destroy:async()=>{
    if(disposed)return;closing=true;clearTimeout(timer);
    try{if(operationPromise)await operationPromise;await Promise.allSettled([...pending]);await flushSave();}
    catch(e){closing=false;render();throw e;}
    disposed=true;window.removeEventListener('beforeunload',onLeave);root.removeEventListener('toggle',onToggle,true);for(const [type,handler] of Object.entries(localHandlers))root.removeEventListener(type,handler);root.removeEventListener('keydown',onKey);root.remove();
  }};
}
