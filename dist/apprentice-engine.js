import {getGate,advanceTask,exportWorkRecord} from './apprentice-missions.js';
import {freshLearning,learningPass,unnegated} from './apprentice-learning.js';
import {STEPS, TASKS, METRICS} from './apprentice-data.js';
import {freshProfile,normaliseProfile,freshStory,normaliseStory} from './apprentice-narrative.js';
export const STORAGE = 'first-shift-apprentice-v2';
export const INITIAL_LABELS = TASKS.map(t=>t.title);
export function freshState(){return {version:2,profile:freshProfile(),story:freshStory(),learning:freshLearning(),index:0,unlocked:0,answers:{},chats:{review:{design:[],eng:[]},review2:{design:[],eng:[]}},checks:{},labels:[...INITIAL_LABELS],prototype:{draft:'',result:null,sent:0},panel:{draft:'',result:null,clicked:null,sent:0},audit:{draft:'',result:null,clicked:null,fixed:false,reported:false,retested:false},reflection:'',events:[]};}
export function restoreState(raw){
  const base=freshState();
  if(!raw||raw.version!==2)return base;
  const s={...base,...raw};
  s.profile=normaliseProfile(raw.profile);s.story=normaliseStory(raw.story);
  s.learning={...base.learning,...raw.learning};
  s.learning.parts={...base.learning.parts,...raw.learning?.parts};
  s.learning.lab={...base.learning.lab,...raw.learning?.lab};
  s.learning.loop=Array.isArray(s.learning.loop)?s.learning.loop.filter(x=>['read','call','observe','decide'].includes(x)).slice(0,4):[];
  s.learning.attempts=Array.isArray(s.learning.attempts)?s.learning.attempts.slice(-100):[];
  s.answers={...base.answers,...raw.answers};s.checks={...base.checks,...raw.checks};
  for(const key of ['prototype','panel','audit'])s[key]={...base[key],...raw[key]};
  s.chats={...base.chats,...raw.chats};
  for(const key of ['review','review2'])s.chats[key]={...base.chats[key],...s.chats[key]};
  s.labels=Array.isArray(raw.labels)&&raw.labels.length===3?raw.labels.map((x,i)=>typeof x==='string'?x.slice(0,30):INITIAL_LABELS[i]):[...INITIAL_LABELS];
  s.events=Array.isArray(raw.events)?raw.events.slice(-120):[];
  s.unlocked=Math.min(STEPS.length-1,Math.max(0,Math.floor(Number(s.unlocked)||0)));
  s.index=Math.min(s.unlocked,Math.max(0,Math.floor(Number(s.index)||0)));
  return s;
}
export function record(s,type,details={}){s.events.push({type,...details,at:new Date().toISOString()});s.events=s.events.slice(-120);}
export function canAdvance(s,id=s.runId?s.currentTaskId:STEPS[s.index]?.id){
  if(s.runId)return getGate(s,id).canContinue;
  const passed=learningPass(s,id);if(passed!==null)return Boolean(passed);
  switch(id){
    case 'need':return s.answers.need==='plan';
    case 'brief':return /同学|用户|社团/.test(s.answers.brief||'')&&/活动|方案|计划|安排/.test(s.answers.brief||'');
    case 'boundary':return s.answers.boundary==='human';
    case 'prototype':case 'bridge':return s.prototype.result?.ok===true && s.prototype.lastStep===id;
    case 'review':case 'review2':return ['design','eng'].every(role=>{
      const entries=s.chats[id]?.[role]||[],latestConflict=entries.findLastIndex(e=>e.conflict),topics=entries.slice(latestConflict+1).filter(e=>e.confirmed).flatMap(e=>e.topics||[]);
      const required=id==='review'?(role==='design'?['layout']:['missing-input','permissions']):(role==='design'?['description','persistence']:['draft-send','scope']);return required.every(t=>topics.includes(t));
    });
    case 'test':return !!s.checks.deadlineReported && !!s.checks.deadlineFixed && !!s.checks.deadlineRetested;
    case 'metrics':return s.answers.metrics==='hypothesis';
    case 'interviews':return /入口|任务|聊天框|能力/.test(s.answers.problem||'')&&/可能|假设|待验证/.test(s.answers.problem||'');
    case 'solution':return ['panel','examples','task-cards','persistent-examples'].includes(s.answers.solution);
    case 'panel':return s.labels.every(l=>l.trim().length>=2)&&s.panel.sent>0&&s.panel.result?.ok===true;
    case 'development':return ['confirm','new-draft','confirm-replace'].includes(s.answers.development);
    case 'audit':return !!s.audit.reported&&!!s.audit.fixed&&!!s.audit.retested;
    case 'validation':return s.answers.validation==='funnel';
    default:return true;
  }
}
export function advance(s){if(s.runId)return advanceTask(s).ok;if(!canAdvance(s))return false;if(s.index<STEPS.length-1){s.index++;s.unlocked=Math.max(s.unlocked,s.index);record(s,'step',{id:STEPS[s.index].id});}return true;}
export function workspaceUnlocked(s){if(s.runId)return s.tasks['C03.wrap']?.status==='completed'||!!s.artifacts.notes?.saved;return s.unlocked>=STEPS.findIndex(t=>t.id==='release');}
export function totals(){const queries=METRICS.reduce((a,b)=>a+b.queries,0);const tasks=METRICS.reduce((a,b)=>a+b.tasks,0);return {queries,tasks,rate:tasks/queries};}
const numeric=(text,re)=>Number(text.match(re)?.[1]||0);
export function runAssistant(text,task){
  const q=text.trim();if(!q)return {ok:false,title:'还没有任务',lines:['写下你想让校园助手帮忙做什么，再发送。']};
  const type=task||(/公告|市集/.test(q)?'summary':/学习|入门/.test(q)?'study':/活动|迎新|策划/.test(q)?'activity':null);
  if(type==='activity'){
    const n=numeric(q,/(\d+)\s*人/),budget=numeric(q,/(\d+)\s*元/),hours=numeric(q,/(\d+(?:\.\d+)?)\s*小时/);
    if(!n||!budget||!hours)return {ok:false,missingFields:[...(!n?['people']:[]),...(!budget?['budgetCNY']:[]),...(!hours?['durationHours']:[])],title:'先补充必要信息',lines:['还差人数、总预算或时长。请补齐这三项，比如：20人，600元，2小时。']};
    const material=Math.floor(budget*.5),snack=Math.floor(budget*.3),reserve=budget-material-snack;
    return {ok:true,type,constraints:{people:n,budgetCNY:budget,durationHours:hours},title:'社团活动执行方案',lines:[`约束：${n}人 · 总预算${budget}元 · ${hours}小时 · ${/室内/.test(q)?'室内':'场地待确认'}`,`流程：前10%时间签到和分组，中间70%进行合作游戏，最后20%分享与收尾。每组约5人，共${Math.ceil(n/5)}组。`,`预算：物料${material}元；茶点${snack}元；机动${reserve}元。总计${budget}元。`,'分工：负责人确认场地；主持人准备流程；物料同学核对采购；各组长组织参与。','待确认：场地是否可预约、物料实际报价、参与者特殊需求。方案没有替你预约或付款。']};
  }
  if(type==='study'){
    const days=numeric(q,/(\d+)\s*天/)||7,hours=numeric(q,/(\d+(?:\.\d+)?)\s*小时/)||1;
    return {ok:true,type,title:'产品经理入门学习表',lines:[`目标：用${days}天，每天${hours}小时，初步理解产品工作的过程。`,'阶段一：选一个常用产品，写下用户在什么情况下使用它。','阶段二：找三位同学访谈，记录一个具体的使用障碍。','阶段三：画出解决这个障碍的三屏原型，写清输入、输出和异常状态。','阶段四：请同学试用原型，记录卡住的地方并修改。具体天数按你的安排分配。']};
  }
  if(type==='summary'){
    // Recognizes supplied fixture facts only; unfamiliar text is not treated as a parsed document.
    if(!/创意市集/.test(q))return {ok:false,title:'换一份可核对的材料',lines:['这次体验先使用团队提供的“校园创意市集”公告，确保你能逐项核对输出。']};
    return {ok:true,type,title:'校园创意市集 · 公告要点',lines:['活动：校园创意市集。','时间：周六14:00；地点：学生活动中心。','参展准备：自备展板，通过社团负责人报名。','报名截止日期：公告未提供，需向社团负责人确认。']};
  }
  return {ok:false,title:'这版还不能完成这个任务',lines:['当前体验支持活动方案、产品经理学习计划和团队提供的市集公告。请换成其中一项具体任务。']};
}
export function fillCard(s,key,id,{confirm=false}={}){
  const target=s[key],task=TASKS.find(t=>t.id===id);if(!target||!task)return {ok:false};
  if(target.draft.trim()&&target.draft!==task.prompt&&!confirm)return {ok:false,needsConfirm:true};
  const actual=key==='audit'&&!target.fixed&&id==='summary'?'study':id;
  target.draft=TASKS.find(t=>t.id===actual).prompt;target.clicked=id;target.actual=actual;target.result=null;
  if(key==='audit'&&target.fixed&&id==='summary')target.retested=true;
  record(s,'card_clicked',{card:id,actual,screen:key});return {ok:true};
}
export function sendTask(s,key,step){const target=s[key];target.result=runAssistant(target.draft);if(target.result.ok){target.sent=(target.sent||0)+1;target.lastStep=step;record(s,'task_delivered',{screen:key,task:target.result.type});}return target.result;}
export function colleagueReply(s,step,role,message){
  const q=message.trim();if(q.length<4)return null;
  const brief=(s.answers.brief||'帮助同学制定活动方案').slice(0,75);
  let reply;
  if(step==='review')reply=role==='design'?(/流程|分工|预算|分块|卡片|结构/.test(q)?'好，那我把流程、分工和预算分开排。做好后拿小宇的需求试试，看看他能不能直接发给同学照着做。':'你写的是“'+brief+'”。我建议把流程、分工、预算分开排，不然一大段文字里找安排挺费劲。做好后我们拿小宇的需求试试。'):(/问|补充|确认|缺/.test(q)?'那我把缺的信息一起问出来。预算要等用户给，不能默认600元；这个情况我也记进测试里。':'你的想法我记下了。不过人数和预算得由用户给，直接填20人、600元，做出来的方案可能用不了。这里还是要补问一下。');
  else reply=role==='design'?'那卡片就照“'+s.labels[0]+'”这样写，下面再补一句会给什么结果。做完记得点进去试试，别出现写的是一件事、填进去却是另一件事。':(/立刻|自动发|直接发/.test(q)&&!/不|先|确认/.test(q)?'点一下就发送的话，用户还没来得及改人数和预算。要不填到输入框里，让他自己发？另外，框里已经有字的情况也得想一下。':'行，点卡片就填到输入框，等用户自己发。还有个细节：他已经写了字，再点卡片怎么算？我接的时候再跟你确认。');

  const assessment=assessColleagueMessage(step,role,q);reply=(s.profile.registered&&s.chats[step][role].length===0?s.profile.name+'，':'')+(step==='review'?'你写的需求是“'+brief+'”。':'')+assessment.reply;
  const entry={message:q.slice(0,700),reply,confirmed:assessment.topics.length>0&&!assessment.conflict,conflict:assessment.conflict,topics:assessment.topics};s.chats[step][role].push(entry);record(s,'colleague_discussion',{step,role});return entry;
}
export function exportRecord(s,store){if(s.runId)return exportWorkRecord(store||{profile:{name:'',registered:false}},s);return {title:'职场前传 · 我的产品工作记录',case:'校园助手 AI 任务助手',participant:{name:s.profile.name,avatar:s.profile.avatar},source:'匿名教学改编；0→1为教学序章，数据、角色、访谈及排期为构造材料；不作为真实实习或企业业务成果证明。',completedThrough:STEPS[s.unlocked].title.replace(/\n/g,''),brief:s.answers.brief||'',boundary:s.answers.boundary,problem:s.answers.problem||'',panel:s.labels,decisions:s.answers,knowledge:{basic:s.answers['ai-basics'],framework:s.answers['agent-framework'],parts:s.learning.partsPassed,loop:s.learning.loopPassed,budget:s.learning.labResult,attempts:s.learning.attempts},conversations:s.chats,tests:s.checks,audit:{reported:s.audit.reported,fixed:s.audit.fixed,retested:s.audit.retested},reflection:s.reflection,events:s.events};}


// Local semantic checks acknowledge only the concrete problem the colleague raised.
// Open-ended prose remains pending further review, rather than receiving a score.
export function assessColleagueMessage(step,role,message){
 const q=String(message||'').trim(),topics=[];
 const directSend=unnegated(q,/(?:直接|自动|立即|立刻)(?:就)?(?:发|发送)/);
 const overwrite=/(?:直接|自动)(?:覆盖|替换)/.test(q)&&!/(?:不|不能|不要|禁止)(?:直接|自动)(?:覆盖|替换)/.test(q);
 const invent=/(?:默认|自动(?:填|补))20人|(?:默认|自动(?:填|补))600/.test(q)&&!/(?:不能|不要|不)(?:默认|自动(?:填|补))/.test(q);
 const negatesQuestion=/不(?:补问|用问|需要问)|预约.{0,10}付款.{0,8}不(?:需|需要|用).{0,5}确认/.test(q);
 const conflict=directSend||overwrite||invent||negatesQuestion;
 if(conflict)return {topics:[],conflict:true,reply:directSend?'你提出直接发送，但用户还需要修改和确认。请说明怎样保留确认发送这一步。':overwrite?'直接覆盖会丢失原文，请确认替换或另开草稿。':'人数和预算需要来自用户，缺失时先补问，不能默认为20人和600元。'};
 if(step==='review'){
  if(role==='design'&&/流程/.test(q)&&/分工/.test(q)&&/预算|费用/.test(q)){
   const orderedParts=[...q.matchAll(/(?:首先|先|接着|然后|再|其次|最后)[^，,、。；;\n]{0,8}?(流程|分工|预算|费用)|(流程|分工|预算|费用)[^，,、。；;\n]{0,8}?(?:最上方|最前面|顶部|中间|下方|最后面|底部)/g)].map(m=>(m[1]||m[2]).replace('费用','预算'));
   if(/分开|分块|结构|分段|排列|卡片/.test(q)||new Set(orderedParts).size===3)topics.push('layout');
  }
  if(role==='eng'){
   if(/缺|没说|未提供/.test(q)&&/问|补充|确认/.test(q))topics.push('missing-input');
   if(/预约/.test(q)&&/付款|支付/.test(q)&&/人|用户|负责人/.test(q)&&/确认|处理|执行/.test(q))topics.push('permissions');
  }
 }else{
  if(role==='design'){
   if(/标题|名称|名字/.test(q)&&/结果|说明|拿到|产物/.test(q))topics.push('description');
   if(/入口|示例|卡片/.test(q)&&/仍|返回|常驻|关闭|一直|保留/.test(q))topics.push('persistence');
  }else{
   if(/草稿|输入框/.test(q)&&/用户|自己/.test(q)&&/发送/.test(q))topics.push('draft-send');
   if(/三天|3天|3日/.test(q)&&/范围|本期|不做|延期|排序/.test(q))topics.push('scope');
  }
 }
 let reply;
 if(!topics.length)reply=step==='review'?(role==='design'?'我还需要确认流程、分工和预算如何排列，请回应这个输出结构问题。':'还需要确认缺输入怎样补问，以及预约和付款由谁确认。'):(role==='design'?'请说明入口的标题与结果说明，并确认关闭结果后还能找到入口。':'请确认点击只填草稿、用户发送，以及本期范围和三日成本。');
 else reply='已记录：'+topics.map(t=>({'layout':'流程、分工和预算分开呈现','missing-input':'缺输入先补问','permissions':'预约付款由人确认','description':'入口显示标题与结果说明','persistence':'关闭结果仍能返回入口','draft-send':'先草稿后由用户发送','scope':'本期范围与三日成本明确'}[t])).join('；')+'。';
 return {topics,conflict:false,reply};
}
