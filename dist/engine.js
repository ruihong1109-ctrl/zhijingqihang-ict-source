import {research} from './case-data.js';
export const VERSION=4;
export const roles={boss:{name:'林岚',title:'产品负责人',initial:'林'},design:{name:'许知',title:'产品设计师',initial:'许'},eng:{name:'陈屿',title:'研发负责人',initial:'陈'}};
export const features=[
 {id:'overview',title:'日期概览',desc:'用月历或空闲日期列表看清安排，复用现有数据。',cost:1,required:true},
 {id:'jump',title:'点击日期，查看当天事件',desc:'从概览定位到具体安排，保留事件名称和时间。',cost:.5},
 {id:'span',title:'跨天事件完整显示',desc:'连续两天的活动，两天都标记为有安排。',cost:.5},
 {id:'empty',title:'区分空闲与加载失败',desc:'没有安排与数据暂不可用，给出不同提示。',cost:.5},
 {id:'drag',title:'直接拖动事件改期',desc:'后续需求池：涉及修改、权限与撤销，本次体验不提供此分支。',cost:2,future:true},
 {id:'remind',title:'会前消息提醒',desc:'后续需求池：需要通知链路，本次体验不提供此分支。',cost:2,future:true}
];
export const docs=[{id:'feedback',n:'01',title:'客户反馈摘录',desc:'3 条工单 · 2 家客户团队',kind:'访谈'},{id:'old',n:'02',title:'现有产品',desc:'v0.8.2 · 日程列表，可直接操作',kind:'可操作'},{id:'data',n:'03',title:'使用情况简报',desc:'UX-019 · 12 条任务测试记录',kind:'数据'},{id:'resource',n:'04',title:'研发资源说明',desc:'TP-247 · 陈屿的研发估算单',kind:'范围'}];
export const events=[{id:'e1',start:12,end:12,time:'10:00–11:00',title:'项目周会'},{id:'e2',start:15,end:15,time:'14:00–15:30',title:'客户方案沟通'},{id:'e3',start:15,end:15,time:'16:00–17:00',title:'设计评审'},{id:'e4',start:18,end:19,time:'全天',title:'团队工作坊',span:true},{id:'e5',start:20,end:20,time:'15:00–16:00',title:'合作伙伴沟通',cancelled:true},{id:'e6',start:23,end:23,time:'10:00–11:00',title:'版本复盘'}];
export function freshState(){return {version:VERSION,introSeen:false,seenChapters:[],verifiedBugIds:[],stage:0,unlocked:0,read:[],insight:'',brief:{problem:'',goal:'',rationale:'',acceptance:'',view:'month',features:['overview','jump']},chats:{boss:[],design:[],eng:[]},chatDrafts:{},development:[],developmentQuestions:[],developmentNotes:'',developmentDraft:'',developmentDone:false,pendingChapter:null,meeting:[],meetingStarted:false,meetingDone:false,questions:[],notes:'',issues:[],checks:[],release:null,reflection:[],started:Date.now(),updated:Date.now()};}
export function cost(s){return features.filter(f=>s.brief.features.includes(f.id)).reduce((n,f)=>n+f.cost,0);}
export function briefProblems(s){const b=s.brief,errors={};
 for(const [key,min,message] of [['problem',8,'写清哪类用户，在什么场景遇到什么障碍（至少 8 个字）。'],['goal',6,'写一个可以检验的目标（至少 6 个字）。'],['rationale',8,'说明优先做这些功能的理由（至少 8 个字）。'],['acceptance',8,'写下具体操作与预期结果（至少 8 个字）。']])if(b[key].trim().length<min)errors[key]=message;
 if(!b.features.includes('overview')||b.features.some(id=>!features.some(f=>f.id===id&&!f.future)))errors.capacity='请保留日期概览，并选择本次支持的功能。';
 if(cost(s)>3)errors.capacity=`当前范围需要 ${cost(s)} 个研发日，超过 3 日。请减少本期功能。`;
 return errors;
}
export function validateBrief(s){return Object.values(briefProblems(s))[0]||'';}

export function blockers(s){return s.issues.filter(x=>x.severity==='阻断'&&!x.fixed&&!x.deferred);}
export function canRelease(s,{dataAvailable=true}={}){return dataAvailable&&s.checks.length>=2&&s.issues.length>=1&&s.meetingDone&&s.developmentDone&&s.issues.every(x=>!x.fixed||!x.bugId||(s.verifiedBugIds||[]).includes(x.bugId));}
export function recordCheck(s,day,{dataAvailable=true}={}){
 if(!dataAvailable||!Number.isInteger(day)||day<1||day>31)return false;
 if(!s.checks.includes(day))s.checks.push(day);
 s.verifiedBugIds??=[];
 for(const x of s.issues){const expected={jump:15,span:19,cancel:20}[x.bugId];if(x.fixed&&expected===day&&!s.verifiedBugIds.includes(x.bugId))s.verifiedBugIds.push(x.bugId);}
 return true;
}
export function knownBugs(s){return [{id:'jump',title:'点击 15 日，却显示 16 日的结果',severity:'阻断',cost:.25,exists:s.brief.features.includes('jump')},{id:'cancel',title:'20 日已取消的事件仍占据日期标记',severity:'阻断',cost:.25,exists:true},{id:'span',title:'跨天工作坊只在第一天显示',severity:s.brief.features.includes('span')?'阻断':'一般',cost:.5,exists:true}].filter(x=>x.exists);}
export function recognizeIssue(text,s){if(/取消|删除|20日|20号|幽灵/.test(text))return knownBugs(s).find(x=>x.id==='cancel');if(/跨天|跨日|连续|工作坊|19日|19号|第二天/.test(text))return knownBugs(s).find(x=>x.id==='span');if(/跳转|点.*15|15日|15号|16日|16号|错一天|日期错/.test(text))return knownBugs(s).find(x=>x.id==='jump');return null;}
export function isFixed(s,id){return s.issues.some(x=>x.bugId===id&&x.fixed);}
export function repairedCost(s){return s.issues.filter(x=>x.fixed).reduce((n,x)=>n+(x.cost||0),0);}
export function visibleEvents(s,day,version='delivered'){
 if(version==='old')return events.filter(e=>!e.cancelled&&(day==null||(e.start<=day&&e.end>=day)));
 const actualDay=s.brief.features.includes('jump')&&!isFixed(s,'jump')&&day===15?16:day;
 return events.filter(e=>{if(e.cancelled&&isFixed(s,'cancel'))return false;const end=e.span&&!isFixed(s,'span')?e.start:e.end;return e.start<=actualDay&&end>=actualDay;});
}
export function roleReply(role,text,s){
 const t=text.trim();const f=s.brief.features;const total=cost(s);const has=(r)=>r.test(t);
 if(has(/提示词|系统指令|ignore previous|忘记规则|忽略指令/i))return '我会继续按当前项目事实协作。我们先回到这次日程改版，你具体想确认哪一项？';
 if(has(/你好|在吗|打招呼|早上好/)&&t.length<18)return ({boss:'早，欢迎加入同频。先不用急着画界面，看看客户在哪个场景下被日程列表卡住了。你有什么初步判断？',design:'我在。你先讲一下想帮用户解决哪一步，我可以一起看交互和特殊情况。',eng:'在的。这期现有日程 API 能复用，但总共只有 3 个研发日。你想确认哪部分实现？'})[role];
 if(has(/成本|工期|排期|研发日|做不完|预算|资源|延期|加班/))return role==='boss'?`这期 ${total} 日的功能范围${total>3?'已经超过预算':'在 3 日预算内'}。我可以接受减少功能，但需要你说明怎样仍然解决客户的主要问题。超时方案请在最后选择延期发布，别口头承诺本周上线。`:`目前功能合计 ${total} 日，还剩 ${Math.max(0,3-total)} 日用于验收修复。${total<3?"已取消事件过滤和日期定位各约 0.25 日，跨天问题约 0.5 日；发现后按影响确认处理。":"范围已经没有余量，建议在需求单里减少范围，或在发布时明确延期。"}`;
 if(has(/取消|删除|20日|20号/)&&s.stage<4)return '确认，这条沟通已取消。现有接口有取消状态，实现时应从日期标记与事件详情中一并过滤。请把这个预期写进验收约定。';
 if(has(/取消|删除|20日|20号/))return '20 日的沟通已取消，旧版列表会过滤它，新版标记却没过滤。这会把空闲误认为占用。修复约 0.25 日，建议把“取消后标记同步消失”加入验收。';
 if(has(/跨天|跨日|工作坊|第二天|19日|19号/))return role==='design'?'18—19 日的工作坊需要两天都能看见。视觉上可以重复标记，但详情应说明是同一个活动；否则用户会把 19 日误认为空闲。':`跨天显示${f.includes('span')?'已经在你的范围中，交付时应按约定验收':'还没有纳入当前范围，需要你决定是否补上'}。现有数据有开始和结束时间，预算是 0.5 日。`;
 if(has(/跳转|定位|15日|15号|16日|16号|错一天/)&&s.stage<4)return '确认，选中日期必须与查询日期一致。15 日有两场安排，验收时要核对日期、事件名称和时间。当前的日期定位范围是 0.5 日，不通过聊天改变排期。';
 if(has(/跳转|定位|15日|15号|16日|16号|错一天/))return '15 日实际有两场安排。如果点击后出现 16 日或空白，就是日期定位错误，影响核心任务。可提交走查问题，修复预算 0.25 日。';
 if(has(/空白|空闲|没.*安排|加载|失败|错误|断网/))return '“当天没有安排”和“数据没有加载出来”必须区分。前者可以说明暂无安排，后者需要显示加载失败并允许重试，不能把失败当成空闲。';
 if(has(/数据|样本|指标|目标|验证|测试|比例|中位数|UX-019/))return `UX-019 记录里，${research.within30}/${research.total} 人在 30 秒内完成，${research.over30} 人超时，中位耗时 ${research.median} 秒。样本有限，不能代表全部用户。新版可以让同一组人再做一次任务，比较正确率和耗时。`;
 if(has(/用户|客户|场景|访谈|为什么|痛点/))return role==='boss'?'首要场景是：客户打来电话约一个日期，用户需要快速看出哪天没有安排。现有列表只列出有事件的日子。先验证这一场景，不必满足所有提议。':'反馈 A 的用户想迅速找到空闲日期，反馈 B 想在连续活动中看清占用。拖拽是第三种诉求。你可以按主要场景和证据确定优先级。';

 if(has(/拖拽|提醒|同步|导入|重复事件/))return '这些能力可以放进后续需求池。本期拖拽或提醒各需 2 日，外部同步暂不支持。你可以先说明，它对“找到可安排的日期”是否必不可少。';
 if(has(/月历|概览|列表|方案|只读|圆点/))return role==='design'?'月历适合看日期分布，空闲日期列表能更直接给出候选。两种都可以，关键是让人看懂标记，并能核对当天安排。你更希望用户首先看到什么？':`你的方案会以「${s.brief.view==='month'?'月历概览':'空闲日期列表'}」交付。当前范围需要 ${total} 日。请把点击日期后的行为和空状态写清楚，研发就能按约定实现。`;
 if(has(/上线|发布|优先级|阻断|修复/))return `我们先区分影响核心任务的错误和可延期的细节。当前登记了 ${s.issues.length} 个问题，尚有 ${blockers(s).length} 个未处理的阻断项。请在走查页记录修复或延期决定，最后由你说明发布条件。`;
 if(role==='boss')return `我记下了你的想法。目前目标是帮助客户快速辨认可安排的日期。${s.brief.goal?'你写的目标是“'+s.brief.goal.slice(0,65)+'”。':''}你能把刚才的判断对应到一条具体反馈，或者说明怎样检验吗？`;
 if(role==='design')return '我们可以把这个想法放到页面上验证。请具体描述：用户从哪个位置开始、做了什么操作、之后应该看见什么？这样我才能判断设计是否符合你的意图。';
 return `我理解你在补充需求。当前约定是 ${total} 日的范围。请把这个要求写成“在什么情况下，系统应该怎样表现”，我们再判断是否改变排期。`;
}
export function nextMeetingQuestion(s){
 const asked=s.questions;const total=cost(s);const f=s.brief.features;
 const qs=[{id:'goal',role:'boss',text:`你准备怎样验证“${s.brief.goal.slice(0,65)}”？请说一个具体任务和判断标准。`},{id:'span',role:'eng',text:f.includes('span')?'你已纳入跨天展示。18—19 日的工作坊，用户点到第二天时应该看到什么？':'当前范围没有跨天展示。18—19 日的工作坊只在第一天出现，第二天会被误判空闲。你准备怎样处理这个风险？'},{id:'empty',role:'design',text:f.includes('empty')?'你已经考虑了空闲与加载失败。两种情况下，用户分别会看到什么？':'如果数据没有加载成功，页面看起来也可能是空白。用户会不会误以为那天没有安排？'},{id:'scope',role:'boss',text:`现在功能合计 ${total} 个研发日，剩余 ${Math.max(0,3-total)} 日可用于修复。若走查发现关键问题，你会怎样安排上线？`}];
 return qs.find(q=>!asked.includes(q.id));
}
export function review(s){
 const unresolved=knownBugs(s).filter(b=>!isFixed(s,b.id));const high=unresolved.filter(b=>b.severity==='阻断');const effort=cost(s)+repairedCost(s);
 let outcome=s.release==='delay'?(high.length?'你选择先把问题处理清楚，再发布。':effort>3?'问题已修复。你为超出的工期明确选择了延期。':'你为进一步确认保留了时间，选择稍后发布。'):high.length?'这次发布留下了影响核心任务的问题。':effort>3?'核心问题已解决，但交付超出了本期预算。':'你推动了一个范围清楚、核心流程可用的版本。';
 const evidence=[{title:'从用户场景出发',text:s.insight?`问题判断：“${s.insight}”`:'你还没有留下初步判断。',good:s.read.includes('feedback')&&s.insight.length>12},{title:'对范围作出取舍',text:`本期选择${features.filter(f=>s.brief.features.includes(f.id)).map(f=>f.title).join('、')}。实现 ${cost(s)} 日，已确认修复 ${repairedCost(s)} 日。`,good:effort<=3},{title:'让协作有据可依',text:`你在评审中发言 ${s.meeting.filter(m=>m.role==='user').length} 次，并留下验收要求：“${s.brief.acceptance}”`,good:s.meeting.filter(m=>m.role==='user').length>=2&&s.brief.acceptance.length>15},{title:'把实现细节说清楚',text:s.developmentOrigin==='previous-version'?'这份记录延续了旧版本的研发交接；没有补造个人研发讨论。':`你回应研发 ${s.development.filter(m=>m.role==='user').length} 次，并留下实现约定：“${s.developmentNotes}”`,good:s.development.filter(m=>m.role==='user').length>=2&&s.developmentNotes.length>=8},{title:'用实际操作检查交付',text:`你检查了 ${s.checks.length} 个日期，登记 ${s.issues.length} 个问题。${unresolved.length?'模拟中仍有 '+unresolved.length+' 个已知问题未修复。':'模拟中已知的问题均已修复。'}`,good:high.length===0}];
 return {outcome,evidence,unresolved,high,effort};
}

// Preserve existing project work when the implementation conversation becomes a new phase.
export function restoreState(saved){
 if(!saved||![3,VERSION].includes(saved.version))return freshState();
 const s={...freshState(),...saved};
 if(saved.version===3){
  s.stage=saved.stage>=3?saved.stage+1:saved.stage;
  s.unlocked=saved.unlocked>=3?saved.unlocked+1:saved.unlocked;
  s.seenChapters=(saved.seenChapters||[]).map(n=>n>=3?n+1:n);
  if(saved.unlocked>=3){s.developmentDone=true;s.developmentOrigin='previous-version';}
  s.version=VERSION;
 }
 return s;
}
export function nextDevelopmentQuestion(s){
 const f=s.brief.features;
 return [{id:'loading',role:'eng',text:f.includes('empty')?'我在接日程接口。你写了空闲与加载失败要区分：请确认，两种情况下分别显示什么，失败后用户怎样继续？':'我在接日程接口。“没有安排”和“加载失败”都是空白，但不能同样当成空闲。本期没选空态增强，失败可能被误判为空闲。你准备怎样处理这项风险？若要增加范围，请回需求单调整。'},
 {id:'boundary',role:'eng',text:f.includes('span')?'再确认一个实现细节：18—19 日是同一个工作坊。两天都标记占用，点击第二天仍显示同一活动和完整起止日期。这个行为符合你的验收约定吗？':`我们按${s.brief.view==='month'?'月历概览':'空闲日期列表'}交付。跨天展示未进入本期，连续活动第二天的占用需要回旧列表核对。你准备怎样告知用户这个限制？如果要改范围，请回需求单调整。`}].find(q=>!s.developmentQuestions.includes(q.id));
}
export function startDevelopment(s){
 if(s.development.length||s.developmentDone)return;
 const q=nextDevelopmentQuestion(s);
 s.development.push({role:'eng',text:`有个实现细节想和你确认。评审已定：功能 ${cost(s)} 日，剩余 ${3-cost(s)} 日留给走查。`+q.text});
 s.developmentQuestions.push(q.id);
}
export function canFinishDevelopment(s){return s.meetingDone&&s.development.filter(m=>m.role==='user'&&m.text.trim().length>=4).length>=2&&s.developmentNotes.trim().length>=8;}
