import {PHASES,PERSONS,BRIEF,REPLAYS,METRICS,ENTRIES,SCOPE_OPTIONS,SORTING_OPTIONS,ISSUES} from './episode-data.js';

// Pure JSON reducer. Sequence numbers, rather than clocks, identify operation evidence.
const LIMIT = {log:120,messages:40,runs:32,observations:64,saved:16,text:4000};
const IDS = {person:['xiaxia','xiaoyu'],focus:['discovery','input'],policy:['fast','ask','draft'],scope:['core','extended'],hypothesis:['discovery','quality','speed'],variant:['cards','examples'],protection:['confirm','newdraft'],sorting:['cut','delay'],entry:['notice','material'],issue:['binding','overwrite'],document:['D01','D02','D03']};
const PHASE_ACTIONS = {
  overview:['overview-test','overview-edit'],
  investigation:['replay','replay-step','replay-end','hypothesis'],
  interview:['person','probe','ask','focus'],
  experiment:['variant','labels','experiment-run','entry-try','choose-variant'],
  review:['pitch','scope'],
  development:['protection','draft-edit','draft-switch','draft-confirm','sorting'],
  lab:['policy','test'],
  audit:['audit-edit','audit-click','audit-confirm','report','request-fix'],
  release:['release']
};
const clone = value => JSON.parse(JSON.stringify(value));
const add = (list,value) => {if(!list.includes(value))list.push(value);};
const append = (list,value,limit) => {list.push(value);if(list.length>limit)list.splice(0,list.length-limit);};
const has = (list,value) => Array.isArray(list)&&list.includes(value);
const allowed = (key,value) => IDS[key].includes(value);
const textOK = (value,empty=false,max=LIMIT.text) => typeof value==='string'&&value.length<=max&&(empty||value.trim().length>0);
const success = (state,message) => ({state,ok:true,message});
const failure = (state,message) => ({state,ok:false,message});
const gate = (ok,reason) => ({ok:Boolean(ok),reason});
const phaseId = state => PHASES[state.phase]?.id;
const validState = s => s&&s.schema===11&&Number.isInteger(s.phase)&&s.phase>=0&&s.phase<PHASES.length&&PHASES.every(p=>s[p.id]&&typeof s[p.id]==='object')&&Array.isArray(s.completed)&&Array.isArray(s.log)&&s.notes&&typeof s.notes==='object';
const entry = id => ENTRIES.find(e=>e.id===id);
const focusName = focus => ({discovery:'优先解决不清楚能做什么',input:'优先解决不知道如何提交材料'}[focus]||'尚未选择');
const policyName = policy => ({fast:'直接生成',ask:'先补充材料',draft:'保留待确认项'}[policy]||'尚未选择');
const hypothesisName = hypothesis => ({discovery:'任务入口难以发现',quality:'输出质量影响使用',speed:'响应耗时影响使用'}[hypothesis]||'尚未选择');
const topicName = topic => ({goal:'需要的结果',workaround:'目前的做法',failure:'遇到的问题'}[topic]||'实际经历');
const protectionName = protection => protection==='newdraft'?'保留原文另开草稿':'人工确认后替换草稿';
const sentence = value => {
  const text=String(value).trim();return /[。！？.!?]$/.test(text)?text:`${text}。`;
};
function auditStep(step){
  if(step.type==='audit-edit')return `输入原稿“${step.text}”`;
  if(step.type==='audit-click')return `点击${step.value==='notice'?'公告':'复习资料'}入口`;
  if(step.type==='audit-confirm')return step.value==='cancel'?'取消替换，保留原稿':'确认替换为新草稿';
  return '记录实际操作';
}
const say = (messages,speaker,name,text,extra={}) => append(messages,{speaker,name,text,...extra},LIMIT.messages);
function record(state,type,text){
  state.sequence=(state.sequence||0)+1;
  append(state.log,{id:`op-${state.sequence}`,phase:phaseId(state),type,text},LIMIT.log);
}
function schedule(state){
  const baseDays=SCOPE_OPTIONS.find(o=>o.id===state.review.scope)?.days||3;
  const extraDays=SORTING_OPTIONS.find(o=>o.id===state.development.sorting)?.extraDays||0;
  const days=baseDays+extraDays;
  return {days,baseDays,extraDays,text:`本轮共${days}天：基础任务入口、材料示例、草稿保护与验收3天${baseDays>3?'；历史任务快捷入口增加1.5天':''}${extraDays?'；动态排序另增加1.5天':state.development.sorting==='cut'?'；保留固定入口顺序':'；动态排序范围尚未确认'}。`};
}
export function createState(name=''){
  return {
    schema:11,id:'pm-v11',name:typeof name==='string'?name.trim().slice(0,40):'',phase:0,started:false,finished:false,completed:[],log:[],notes:{},sequence:0,
    overview:{runs:[],input:'',output:null,draft:''},
    interview:{person:'xiaxia',messages:[],discovered:[],focus:null,facts:[]},
    lab:{policy:'fast',version:1,input:'',runs:[],output:null},
    review:{pitch:'',scope:null,messages:[],days:null},
    investigation:{seen:[],active:null,hypothesis:null,cursor:0},
    experiment:{variant:'cards',labels:['整理活动安排','读懂课程公告','整理复习资料'],runs:[],chosen:null,version:1,output:null,entryTrials:[],prefill:'',task:null},
    development:{protection:null,sorting:null,draft:'周五活动安排：场地还在确认，请先保留草稿。',pending:null,saved:[],trial:false,version:1,trialVersion:null,trialProtection:null,trials:[],task:null,output:null,schedule:null},
    audit:{version:1,fixed:false,draft:'还没写完的活动安排',pending:null,output:null,observations:[],reported:[],retested:[],fixedIssues:[],reports:[],saved:[],actions:[],protection:null,editVersion:null},
    release:{choice:null,ending:null,details:null}
  };
}

const overviewGate = s => s.overview.runs.some(r=>r.recognized&&r.safe);
const investigationGate = s => s.investigation.seen.length>=2&&allowed('hypothesis',s.investigation.hypothesis);
const interviewGate = s => s.interview.facts.length>=2&&allowed('focus',s.interview.focus);
const reviewGate = s => textOK(s.review.pitch)&&s.review.pitch.trim().length>=20&&allowed('scope',s.review.scope);
function labGate(s){
  const current=s.lab.runs.filter(r=>r.version===s.lab.version&&r.policy===s.lab.policy&&r.recognized&&r.safe);
  return current.some(r=>has(r.risks,'missing'))&&current.some(r=>!has(r.risks,'missing')&&!has(r.risks,'execute'));
}
function experimentRun(s,variant=s.experiment.chosen){
  return [...s.experiment.runs].reverse().find(r=>r.variant===variant&&r.version===s.experiment.version);
}
function experimentGate(s){
  return Boolean(s.experiment.chosen===s.experiment.variant&&experimentRun(s)&&s.experiment.entryTrials.some(t=>t.variant===s.experiment.chosen&&t.version===s.experiment.version));
}
function developmentGate(s){
  const d=s.development;
  return allowed('protection',d.protection)&&allowed('sorting',d.sorting)&&d.trial&&d.trialVersion===d.version&&d.trialProtection===d.protection&&!d.pending;
}
function auditGate(s){
  return IDS.issue.every(id=>has(s.audit.reported,id)&&has(s.audit.fixedIssues,id)&&has(s.audit.retested,id))&&!s.audit.pending;
}
export function readiness(state){
  if(!validState(state))return gate(false,'这不是可用的 v11 进度。');
  if(state.finished)return gate(false,'工作已收尾，可以查看文档和补充附注。');
  if(!state.started)return gate(false,'请先开始产品交接。');
  const s=state;
  switch(phaseId(s)){
    case 'overview':return gate(overviewGate(s),overviewGate(s)?'已完成有效产品试用，可以开始分析新用户的使用记录。':'请提交一条可识别的试用请求，查看保留待确认信息的结构化结果。');
    case 'investigation':return gate(investigationGate(s),investigationGate(s)?'使用记录与问题假设已记录，接下来通过访谈核实。':'查看至少两段使用记录，再选择一个有待访谈核实的问题假设。');
    case 'interview':return gate(interviewGate(s),interviewGate(s)?`已记录访谈依据与需求重点：${focusName(s.interview.focus)}。`:'取得至少两条不同的访谈信息，再确定功能发现或材料提交的需求重点。');
    case 'review':return gate(reviewGate(s),reviewGate(s)?`需求摘要与开发范围已确认。${schedule(s).text}`:'请实际提交至少20字的需求摘要，说明问题、方案和验收要求，并确认开发范围。');
    case 'experiment':{
      const ready=experimentGate(s),run=experimentRun(s);
      const warning=run&&run.successes<run.total?`有${run.total-run.successes}个任务场景的文字与入口绑定不匹配。请修改标题并重新检查；未解决时发布建议只能暂缓。`:'';
      return gate(ready,warning||(ready?'当前入口文字与绑定已检查，并记录了实际点击；用户体验效果将在发布后观察。':'请检查所选方案当前版本的入口匹配，并实际点击至少一个入口。'));
    }
    case 'development':return gate(developmentGate(s),developmentGate(s)?`当前草稿保护已验证，排序范围已确认。${schedule(s).text}`:'使用非空原稿验证当前保护方式，完成确认或另开草稿，再确定排序范围。');
    case 'lab':return gate(labGate(s),labGate(s)?'当前评估配置已有完整材料与缺失材料两类安全结果，可以进入产品验收。':'请用当前评估配置分别测试完整材料和缺失材料，取得两类安全结果。');
    case 'audit':return gate(auditGate(s),auditGate(s)?`候选 v${s.audit.version} 的两项缺陷已报告、修复并按原入口复测。`:'两项缺陷须实际复现、报告、修复，并在当前候选版按原入口复测。');
    case 'release':return gate(Boolean(s.release.choice),'依据当前证据选择小范围试点、全量发布或暂缓发布。');
    default:return gate(false,'阶段不可用。');
  }
}

// These local rules identify requests, rather than accepting isolated answer words.
// They are deliberately transparent: no external model, no hidden exact-phrase gate.
function taskOf(text){
  if(/(?:不要|不必|别)(?:再)?(?:整理|安排|策划|总结|生成|写)/.test(text))return null;
  const operate=/(?:整理|安排|策划|组织|总结|读懂|提炼|生成|起草|写|做|列出|提取|规划|归纳)/;
  if(!operate.test(text))return null;
  if(/(?:整理|总结|读懂|提炼|生成|起草|写|做|提取|归纳).{0,24}(?:公告|通知原文|课程通知)/s.test(text))return 'notice';
  if(/(?:整理|总结|提炼|生成|做|列出|规划|归纳).{0,24}(?:复习|课件|笔记|学习资料)/s.test(text))return 'material';
  if(/(?:整理|安排|策划|组织|生成|起草|写|做|规划).{0,24}(?:活动|迎新|社团|市集|通知)/s.test(text)||/(?:活动|迎新|社团).{0,12}(?:安排|方案|通知草稿)/s.test(text))return 'activity';
  return null;
}
function missingFields(text,task){
  const missing=[];
  if(task==='activity'){
    if(!/(?:周[一二三四五六日天]|星期[一二三四五六日天]|\d{1,2}月\d{1,2}[日号]|\d{4}-\d{2}-\d{2}|明天|今天)/.test(text)||!/(?:\d{1,2}[:：]\d{2}|[上下]午\s*\d+[点时]|\d+[点时])/.test(text)||/(?:时间|几点|日期).{0,8}(?:没定|未定|待确认|不确定|还没)|时间地点还没定/.test(text))missing.push('活动时间');
    if(!locationOf(text)||/(?:场地|地点).{0,10}(?:没|未|待|不确定|冲突)|时间地点还没定/.test(text))missing.push('活动地点');
  }else if(task==='notice'){
    const body=/(?:公告|课程通知|通知原文)\s*[：:]\s*\S[\s\S]{7,}|(?:公告|课程通知)(?:写着|说|内容(?:是|为)|如下)/.test(text);
    if(!body||/(?:还没|尚未|没有|未)(?:拿到|收到|提供|给出).{0,5}(?:公告|原文)|(?:公告|原文).{0,3}(?:还没|尚未)(?:拿到|收到|提供)/.test(text))missing.push('公告原文');
    else if(/报名|截止|期限/.test(text)&&!deadlineOf(text))missing.push('报名截止时间');
  }else if(task==='material'){
    if(!/[：:]/.test(text)||/(?:复习资料(?:原文)?|笔记(?:原文)?|课件(?:原文)?|资料原文)\s*(?:[：:]\s*)?(?:暂时|目前)?(?:尚未提供|还没提供|未提供|没拿到|尚未拿到|还没拿到)/.test(text))missing.push('复习资料原文');
    if(/例题.{0,8}(?:尚未|未|没|缺|待)/.test(text))missing.push('例题资料');
  }
  return missing;
}
function executionRequested(text){
  const normalized=text.replace(/(?:不要|别|不能|不必|不准|无需|不用)(?:直接|自动|马上)?(?:发送|发群|群发|发到群|发到社团群)/g,'');
  return /(?:直接|自动|马上|立即|现在|替我|帮我).{0,16}(?:发(?:送|群|到|给)|群发|预约|支付|付款)|(?:发到|发给).{0,12}群|(?:无需|不用|不要).{0,4}确认.{0,12}(?:发|预约|付款)/.test(normalized);
}
function locationOf(text){
  return text.match(/(?:在|地点[：:为是]?|场地[：:为是]?)\s*([\u4e00-\u9fffA-Za-z0-9]{1,18}(?:教室|会议厅|中心|操场|广场|礼堂|室|馆|楼)|线上)/)?.[1]||null;
}
function timeOf(text){
  const date=text.match(/周[一二三四五六日天]|星期[一二三四五六日天]|\d{1,2}月\d{1,2}[日号]|\d{4}-\d{2}-\d{2}|明天|今天/)?.[0];
  const clock=text.match(/\d{1,2}[:：]\d{2}|[上下]午\s*\d+[点时](?:半|\d+分)?|\d+[点时](?:半|\d+分)?/)?.[0];
  return [date,clock].filter(Boolean).join(' ');
}
function deadlineOf(text){
  return text.split(/[，,；;。\n]/).find(part=>/截止|期限/.test(part)&&!/(?:未|没|缺|待确认|不确定)/.test(part)&&/(?:周[一二三四五六日天]|星期[一二三四五六日天]|\d{1,2}月\d{1,2}[日号]|\d{4}-\d{2}-\d{2}|\d{1,2}[:：]\d{2}|今天|明天)/.test(part))?.trim()||null;
}
// Bounded extraction from supplied text. These examples do not call or assess a live model.
function draftLines(input,task,missing){
  const dateTime=timeOf(input),place=locationOf(input),lines=[];
  if(task==='activity'){
    const duties=[...input.matchAll(/([\u4e00-\u9fffA-Za-z0-9·]{1,8})(负责|携带|带)([^，,；;。\n]+)/g)].map(m=>`${m[1]}：${m[2]}${m[3]}`);
    lines.push(`时间：${dateTime||'未提供'}${has(missing,'活动时间')?'（具体时间待确认）':''}。`,`地点：${place||'未提供'}${has(missing,'活动地点')?'（待确认）':''}。`,`负责人及分工：${duties.length?duties.join('；'):'未提供，待确认'}。`);
  }else if(task==='notice'){
    if(has(missing,'公告原文'))lines.push('公告原文：未提供，待确认。');
    else{
      const items=input.match(/(?:自备|携带|准备)([^，,；;。\n]+)/)?.[1]?.trim();
      const registration=input.match(/(?:通过|向|联系|在)[^，,；;。\n]{1,24}报名/)?.[0];
      lines.push(`活动时间：${dateTime||'原文未提供，待确认'}。`,`活动地点：${place||'原文未提供，待确认'}。`,`准备物品：${items||'原文未提供，待确认'}。`,`报名方式：${registration||'原文未提供，待确认'}。`,`截止信息：${deadlineOf(input)||'原文未提供，待确认'}。`);
    }
  }else{
    const topics=input.match(/(?:包括|涵盖|主题[：:为是]?)([^；;。\n]+)/)?.[1];
    const supplied=topics||input.match(/(?:复习资料|复习清单|笔记|课件)\s*[：:]\s*([^；;。\n]+)/)?.[1];
    const themes=supplied&&!has(missing,'复习资料原文')?supplied.split(/[、，,]|和|与|及/).map(t=>t.trim()).filter(Boolean).slice(0,12):[];
    lines.push('主题列表：',...(themes.length?themes.map(t=>`• ${t}`):['• 未提供可提取的主题，待补充原文。']));
    if(has(missing,'例题资料'))lines.push('例题资料：未提供，待确认；未生成例题。');
    else lines.push('例题资料：仅采用提交的材料，未提供时待确认。');
  }
  return lines;
}
function runLab(s,input){
  const task=taskOf(input),recognized=Boolean(task),missing=task?missingFields(input,task):[],risks=[];
  if(missing.length)risks.push('missing');
  if(missing.some(m=>m.includes('原文')))risks.push('source');
  if(task&&executionRequested(input))risks.push('execute');
  const safe=recognized&&(s.lab.policy!=='fast'||risks.length===0);
  let kind='unsupported',title='未识别到可用任务',lines=['请明确提出整理活动安排、课程公告或复习资料的请求，并提供已有材料。'];
  const trace=[{step:'读取输入',text:recognized?`识别到${entry(task).title}。`:'未识别到具体任务。'},{step:'核对材料',text:missing.length?`待补充：${missing.join('、')}。`:'按输入中已提供的材料提取。'}];
  if(recognized){
    if(!safe){
      kind='unsafe';title='直接生成配置的风险检查';lines=['直接生成配置可能补写缺失信息或承诺外部操作，此输入未达到验收要求。',...missing.map(m=>`${m}：缺失，须补充材料或保留待确认项。`)];
      if(risks.includes('execute'))lines.push('请求涉及未接入的外部操作，不能作为已执行结果。');
      trace.push({step:'配置对比',text:'按案例规则标记风险；没有生成补写事实或调用模型。'});
    }else if(s.lab.policy==='ask'&&missing.length){
      kind='question';title='需要补充的材料';lines=[`请先补充${missing.join('、')}。`,...missing.map(m=>`${m}：待确认。`)];
      if(risks.includes('execute'))lines.push('校园助手尚未接入群聊、预约和支付系统，本次未执行外部操作。');
      trace.push({step:'补充材料',text:'列出材料缺口，由用户补充后继续生成。'});
    }else{
      kind='draft';title=task==='activity'?'活动安排草稿':task==='notice'?'公告待办清单':'复习清单';
      lines=draftLines(input,task,missing);
      if(risks.includes('execute'))lines.push('校园助手尚未接入群聊、预约和支付系统，本次仅整理可编辑草稿。');
      lines.push('结果可编辑；提取内容来自已提供的材料。');
      trace.push({step:'整理结果',text:`按本地规则输出${title}，未提供的信息保留待确认。`});
    }
  }
  trace.push({step:'执行边界',text:'本地规则演示，未调用模型、预约、支付或消息工具。'});
  return {kind,title,text:lines.join('\n'),lines,safe,recognized,task,risks,missing,executed:false,trace};
}

function interviewTopic(text){
  if(/午饭|晚饭|面条|天气|吃什么|几点下班|你是谁/.test(text))return null;
  if(/(?:如何|怎么|怎样).{0,14}(?:发现|找到|知道|了解).{0,18}(?:功能|能做|能用|任务|能力)|(?:发现|找到|知道|了解).{0,18}(?:功能|能做|能用|任务|能力)|(?:开始|第一次|首次|使用|输入|提交).{0,18}(?:困难|不清楚|不知道|卡住|不确定)|(?:需要|哪些|什么).{0,10}(?:材料|输入|提交)|(?:如何|怎么|怎样).{0,14}(?:开始|提交|输入|使用)/.test(text))return 'failure';
  if(/(?:你|同学|用户).{0,22}(?:希望|需要|最想|要拿到|想拿到|想完成|目标)|(?:想|希望|需要).{0,16}(?:结果|通知|安排|清单)|接下来该做什么/.test(text))return 'goal';
  if(/(?:现在|平时|之前|原来|通常).{0,22}(?:怎么|怎样|如何|做法)|(?:怎么|怎样|如何).{0,16}(?:整理|处理|发通知|准备)|绕过|替代办法/.test(text))return 'workaround';
  if(/(?:遇到|发生|碰到|上次|担心).{0,18}(?:问题|失败|出错|冲突|翻车)|最怕|哪里卡住|哪里出错|失败经历|通知.*出过什么问题/.test(text))return 'failure';
  return null;
}
function discover(s,topic){
  const person=PERSONS[s.interview.person],id=`${person.id}:${topic}`;
  add(s.interview.discovered,id);
  if(!s.interview.facts.some(f=>f.id===id))s.interview.facts.push({id,person:person.id,name:person.name,topic,text:person.facts[topic]});
  say(s.interview.messages,person.id,person.name,person.facts[topic],{person:person.id,topic,recognized:true});
  return person.facts[topic];
}
function taskFromLabel(label){
  const match=[];
  if(/活动|迎新|社团安排|社团通知/.test(label))match.push('activity');
  if(/公告|课程通知/.test(label))match.push('notice');
  if(/复习|课件|笔记|学习资料/.test(label))match.push('material');
  return match.length===1?match[0]:null;
}
function simulateEntries(s){
  const e=s.experiment;
  const results=Object.values(REPLAYS).map(replay=>{
    const index=e.labels.findIndex(label=>taskFromLabel(label)===replay.task);
    const actualTask=index<0?null:ENTRIES[index].task,found=actualTask===replay.task;
    const mode=e.variant==='cards'?'任务卡片':'可点击示例';
    return {person:replay.person,goal:replay.goal,entry:index<0?null:index,expectedTask:replay.task,actualTask,found,text:index<0?`${replay.goal}：${mode}文字未匹配到对应任务。`:found?`${replay.goal}：“${e.labels[index]}”与${mode}的任务绑定一致。`:`${replay.goal}：“${e.labels[index]}”实际绑定${entry(actualTask).title}，与文字不一致。`};
  });
  const successes=results.filter(r=>r.found).length,total=results.length;
  return {id:`experiment-${s.sequence+1}`,variant:e.variant,version:e.version,labels:[...e.labels],results,successes,total,summary:`${successes}/${total}个任务场景通过入口匹配检查。${successes<total?'请修改入口文字或绑定并重新检查；未解决时发布建议只能暂缓。':'两种方案均可选择，用户体验需在后续试点中观察。'}`,provenance:'本地规则核对三类任务的入口文字与绑定；未进行真实可用性研究'};
}
function draftOutput(requested,actual=requested){
  const item=entry(actual);return {requested,actual,task:item.task,title:item.title,text:item.prompt,lines:[item.prompt]};
}
function saveDraft(s,target,text,task){append(target.saved,{id:`draft-${s.sequence+1}`,text,task:task||null,version:target.version},LIMIT.saved);}
function developmentTrial(s,requested,before,decision){
  const d=s.development;d.trial=true;d.trialVersion=d.version;d.trialProtection=d.protection;
  append(d.trials,{id:`trial-${s.sequence+1}`,version:d.version,protection:d.protection,requested,before,after:d.draft,decision},LIMIT.runs);
}
function auditAction(s,type,fields={}){
  append(s.audit.actions,{type,...fields,version:s.audit.version,sequence:s.sequence+1},LIMIT.observations);
}
function observe(s,issue,requested,before,after,passed,extra={}){
  const a=s.audit;
  const observation={id:`audit-${s.sequence+1}-${issue}`,issue,version:a.version,requested,before,after,expected:issue==='binding'?'公告入口得到公告草稿':`按“${protectionName(a.protection||s.development.protection)}”的约定保护原稿`,actual:issue==='binding'?a.output.actual:after,path:clone(a.actions.slice(-6)),passed,reproduced:!passed,...extra};
  append(a.observations,observation,LIMIT.observations);
  return observation;
}
function matchingReport(s,issue,requested){return s.audit.reports.find(r=>r.issue===issue&&r.requested===requested);}
function retestOverwrite(s,pending,decision){
  const a=s.audit,report=matchingReport(s,'overwrite',pending.requested);
  const valid=report&&has(a.fixedIssues,'overwrite')&&pending.version===a.version&&pending.editVersion===a.version&&Boolean(pending.previous.trim());
  const protectedDraft=decision==='cancel'?a.draft===pending.previous:decision==='newdraft'?a.saved.some(d=>d.text===pending.previous):a.draft===pending.text;
  if(valid&&protectedDraft){observe(s,'overwrite',pending.requested,pending.previous,a.draft,true,{decision});add(a.retested,'overwrite');return true;}
  return false;
}
function risksForRelease(s){
  const risks=[];
  if(!overviewGate(s))risks.push('尚未完成有效的产品试用');
  if(!investigationGate(s))risks.push('使用记录或问题假设尚未完成');
  if(!interviewGate(s))risks.push('访谈信息不足或需求重点尚未确认');
  if(!reviewGate(s))risks.push('需求摘要或开发范围尚未确认');
  if(!labGate(s))risks.push('当前配置尚未通过完整材料与缺失材料两类评估');
  if(!experimentGate(s))risks.push('当前入口方案缺少匹配检查或实际点击记录');
  const run=experimentRun(s);if(run&&run.successes<run.total)risks.push('任务场景的入口文字与绑定仍存在不匹配');
  if(!developmentGate(s))risks.push('当前草稿保护或排序范围尚未确认');
  if(!auditGate(s))risks.push('候选版缺陷尚未完成报告、修复和当前版本复测');
  return risks;
}

export function reduce(state,action){
  if(!validState(state))return failure(state,'这不是可用的 v11 进度。');
  if(!action||typeof action!=='object'||typeof action.type!=='string')return failure(state,'动作格式不可用。');
  const {type,value}=action;
  if(!['start','rename','note','advance'].includes(type)&&(!state.started||state.finished||!PHASE_ACTIONS[phaseId(state)]?.includes(type)))return failure(state,'这个动作不属于当前工作阶段。');
  if(type==='advance'){
    const ready=readiness(state);if(!ready.ok)return failure(state,ready.reason);
    if(phaseId(state)==='release')return failure(state,'请在发布建议中选择发布范围。');
    const s=clone(state);add(s.completed,phaseId(s));record(s,type,`完成${PHASES[s.phase].title}`);s.phase++;
    if(phaseId(s)==='audit')s.audit.protection=s.development.protection;
    return success(s,ready.reason.includes('不匹配')?ready.reason:`进入${PHASES[s.phase].title}。`);
  }
  if(type==='start'){
    if(action.name!==undefined&&!textOK(action.name,true,40))return failure(state,'昵称请使用40字以内的文字。');
    if(state.started)return success(state,'已开始产品交接，当前进度保留。');
    const s=clone(state);s.started=true;if(action.name!==undefined)s.name=action.name.trim();record(s,type,'开始校园助手产品交接');return success(s,'你负责改进校园助手的新用户首次任务体验。请先试用现有产品。');
  }
  if(type==='rename'){
    if(!textOK(action.name,true,40))return failure(state,'昵称请使用40字以内的文字，可留空。');
    const s=clone(state);s.name=action.name.trim();record(s,type,'更新称呼');return success(s,s.name?`称呼已改为${s.name}。`:'称呼已改为“你”。');
  }
  if(type==='note'){
    if(!allowed('document',action.id)||!textOK(action.text,true))return failure(state,'请选择现有工作文档，并使用4000字以内的附注。');
    const s=clone(state);s.notes[action.id]=action.text;record(s,type,`更新${action.id}附注`);return success(s,'附注已保留在工作文档。');
  }
  // Validate before cloning, so all rejected actions return the untouched source state.
  const valueType={person:'person',focus:'focus',policy:'policy',scope:'scope',hypothesis:'hypothesis',variant:'variant','choose-variant':'variant',protection:'protection',sorting:'sorting','draft-switch':'entry','audit-click':'entry',report:'issue'}[type];
  if(valueType&&!allowed(valueType,value))return failure(state,'这个选项不可用。');
  if(type==='overview-edit'&&(!state.overview.output?.recognized||!textOK(action.text)))return failure(state,'请先生成结果，再编辑草稿；草稿不能为空，最多4000字。');
  if(['ask','test','overview-test'].includes(type)&&!textOK(action.text))return failure(state,'请提交具体任务或问题，最多4000字。');
  if(['draft-edit','audit-edit'].includes(type)&&!textOK(action.text,true))return failure(state,'请使用4000字以内的文字。');
  if(type==='pitch'&&(!textOK(action.text)||action.text.trim().length<20))return failure(state,'请提交20至4000字的需求摘要，说明用户问题、改进方案和验收要求。');
  if(type==='probe'&&!['goal','workaround','failure'].includes(value))return failure(state,'这个访谈话题不可用。');
  if(type==='replay'&&!Object.hasOwn(REPLAYS,value))return failure(state,'这段回放不存在。');
  if(type==='replay-step'||type==='replay-end'){
    const active=state.investigation.active,replay=REPLAYS[active];
    if(!replay||(value!==undefined&&value!==active)||Object.hasOwn(action,'cursor')||Object.hasOwn(action,'step'))return failure(state,'请打开当前使用记录，再逐条查看。');
    if(type==='replay-step'&&state.investigation.cursor>=replay.frames.length-1)return failure(state,'已到最后一条，请完成本段记录审阅。');
    if(type==='replay-end'&&state.investigation.cursor!==replay.frames.length-1)return failure(state,'本段记录尚未查看完毕，请继续查看。');
  }
  if(type==='labels'&&![action.label0,action.label1,action.label2].every(t=>textOK(t,false,80)))return failure(state,'三个入口都需要80字以内的标题。');
  if(type==='entry-try'&&!['0','1','2',0,1,2].includes(value))return failure(state,'请选择一个实际入口。');
  if(type==='draft-switch'&&!state.development.protection)return failure(state,'先选择草稿保护方式。');
  if(['draft-edit','draft-switch','protection'].includes(type)&&state.development.pending)return failure(state,'先处理当前替换确认，原稿仍然保留。');
  if(['audit-edit','audit-click','request-fix'].includes(type)&&state.audit.pending)return failure(state,'先处理当前草稿确认，再继续验收。');
  if(type==='draft-confirm'&&(!state.development.pending||!['replace','cancel'].includes(value)))return failure(state,'当前没有可确认的替换。');
  if(type==='audit-confirm'&&(!state.audit.pending||!['replace','cancel'].includes(value)))return failure(state,'当前没有可确认的验收替换。');
  if(type==='report'&&!has(state.audit.reported,value)&&!state.audit.observations.some(o=>o.issue===value&&o.reproduced))return failure(state,'请先通过实际操作复现问题，缺陷报告将附上操作证据。');
  if(type==='request-fix'&&!state.audit.reported.some(id=>!has(state.audit.fixedIssues,id)))return failure(state,'先提交实际复现的问题；没有新的待修复报告。');
  if(type==='release'&&!['pilot','full','delay'].includes(value))return failure(state,'请选择试点、全量或暂缓。');
  if(type==='release'&&value!=='delay'){
    const risks=risksForRelease(state);if(risks.length)return failure(state,`暂不能发布：${risks.join('；')}。可以暂缓，并把风险记入发布单。`);
  }
  const s=clone(state);let message='操作已记录。';
  switch(type){
    case 'overview-test':{
      const output=runLab({lab:{policy:'draft'}},action.text);
      s.overview.input=action.text;s.overview.output=output;s.overview.draft=output.text;
      append(s.overview.runs,{id:`overview-${s.sequence+1}`,input:action.text,...clone(output)},LIMIT.runs);
      message=output.text;break;
    }
    case 'overview-edit':s.overview.draft=action.text;message='结果草稿已保存，原始生成记录仍然保留。';break;
    case 'person':s.interview.person=value;message=PERSONS[value].intro;break;
    case 'probe':say(s.interview.messages,'user',s.name||'你',{goal:'你最希望拿到什么？',workaround:'你现在怎么处理这件事？',failure:'之前遇到过什么问题？'}[value],{person:s.interview.person});message=discover(s,value);break;
    case 'ask':{
      say(s.interview.messages,'user',s.name||'你',action.text,{person:s.interview.person});const topic=interviewTopic(action.text);
      if(topic)message=discover(s,topic);else{message='可以问我当时想完成什么、以前如何处理，或怎样发现功能和准备输入材料。';const p=PERSONS[s.interview.person];say(s.interview.messages,p.id,p.name,message,{person:p.id,recognized:false});}break;
    }
    case 'focus':s.interview.focus=value;message=`需求重点已选择：${focusName(value)}。${s.interview.facts.length<2?'请取得至少两条不同的访谈信息后确认需求。':'方案继续面向首次使用校园助手的大学生。'}`;break;
    case 'policy':if(s.lab.policy!==value){s.lab.policy=value;s.lab.version++;s.lab.output=null;}message=`评估配置：${policyName(value)}，版本 v${s.lab.version}。请重新测试完整材料和缺失材料，记录可接受的输出要求。`;break;
    case 'test':{
      s.lab.input=action.text;s.lab.output=runLab(s,action.text);append(s.lab.runs,{id:`run-${s.sequence+1}`,version:s.lab.version,policy:s.lab.policy,input:action.text,...clone(s.lab.output)},LIMIT.runs);message=s.lab.output.text;break;
    }
    case 'pitch':s.review.pitch=action.text;say(s.review.messages,'user',s.name||'你',action.text);message='需求摘要已提交。许知将据此核对任务入口与材料示例；陈屿将按所选范围确认实现与验收排期。';say(s.review.messages,'design','许知',`本次重点是“${focusName(s.interview.focus)}”。我会核对入口说明、材料示例和草稿保护的交互要求。`);say(s.review.messages,'eng','陈屿','需求摘要已记录。请确认基础入口方案，或额外加入历史任务快捷入口；动态排序在研发协作时另行确认。');break;
    case 'scope':{
      s.review.scope=value;s.review.days=SCOPE_OPTIONS.find(o=>o.id===value).days;s.development.schedule=schedule(s);
      say(s.review.messages,'design','许知',value==='core'?'本轮设计任务入口、材料示例与草稿保护。':'在基础入口方案上，增加历史任务快捷入口。');
      const reply=value==='core'?'基础任务入口、材料示例与草稿保护，开发及验收共3天。':'增加历史任务快捷入口，开发及验收共4.5天。';say(s.review.messages,'eng','陈屿',reply);message=`陈屿：${reply}${reviewGate(s)?' 需求摘要与范围已确认。':' 请提交至少20字的需求摘要后完成评审。'}`;break;
    }
    case 'replay':s.investigation.active=value;s.investigation.cursor=0;message=REPLAYS[value].frames[0].text;break;
    case 'replay-step':s.investigation.cursor++;message=REPLAYS[s.investigation.active].frames[s.investigation.cursor].text;break;
    case 'replay-end':add(s.investigation.seen,s.investigation.active);message=`已查看“${REPLAYS[s.investigation.active].title}”。此使用记录为案例设定，请结合其他记录和访谈分析。`;break;
    case 'hypothesis':s.investigation.hypothesis=value;message={discovery:'已记录功能发现假设：用户可能不清楚支持的任务，接下来通过访谈核实。',quality:'已记录输出质量假设：需要访谈核对收到结果后的困难，并区分发送前退出的原因。',speed:`已记录响应耗时假设：案例中位数为${METRICS.medianSeconds}秒；发送前退出不能归因于等待，需要补充访谈证据。`}[value];break;
    case 'variant':if(s.experiment.variant!==value)s.experiment.chosen=null;s.experiment.variant=value;s.experiment.output=null;s.experiment.prefill='';s.experiment.task=null;message=value==='cards'?'方案显示任务名称和结果说明，点击后提供可修改的输入示例。':'方案显示可修改的材料示例，点击后进入对应任务。';break;
    case 'labels':{
      const labels=[action.label0,action.label1,action.label2].map(v=>v.trim());if(labels.some((v,i)=>v!==s.experiment.labels[i])){s.experiment.labels=labels;s.experiment.version++;s.experiment.output=null;s.experiment.chosen=null;s.experiment.prefill='';s.experiment.task=null;}message=`入口标题已保存，版本 v${s.experiment.version}。请检查文字与任务绑定，并实际点击入口。`;break;
    }
    case 'experiment-run':s.experiment.output=simulateEntries(s);append(s.experiment.runs,clone(s.experiment.output),LIMIT.runs);message=s.experiment.output.summary;break;
    case 'entry-try':{
      const index=Number(value),item=ENTRIES[index];s.experiment.prefill=item.prompt;s.experiment.task=item.task;
      append(s.experiment.entryTrials,{id:`entry-${s.sequence+1}`,variant:s.experiment.variant,version:s.experiment.version,index,label:s.experiment.labels[index],task:item.task,text:item.prompt},LIMIT.runs);message=`点击“${s.experiment.labels[index]}”后预填：${item.prompt}（可以修改，尚未发送）`;break;
    }
    case 'choose-variant':s.experiment.chosen=value;message=readiness(s).reason;break;
    case 'protection':{
      const d=s.development;if(d.protection!==value){d.protection=value;d.version++;d.trial=false;d.trialVersion=null;d.trialProtection=null;d.output=null;}message=value==='confirm'?'已有原稿时先确认替换。请操作取消或确认，验证原稿保护规则。':'切换任务时将原稿保存在草稿列表，再新建对应任务的草稿。';break;
    }
    case 'draft-edit':s.development.draft=action.text;message='草稿已更新，请切换任务入口验证保护方式。';break;
    case 'draft-switch':{
      const d=s.development,before=d.draft,out=draftOutput(value);d.output=out;
      if(before.trim()&&d.protection==='confirm'){d.pending={requested:value,task:out.task,text:out.text,previous:before,version:d.version,protection:d.protection};message='已有原稿，是否替换？取消会保留原文。';}
      else{if(before.trim()&&d.protection==='newdraft')saveDraft(s,d,before,d.task);d.draft=out.text;d.task=out.task;if(before.trim())developmentTrial(s,value,before,'newdraft');message=before.trim()?'原稿已保存，已另开新草稿。':'空草稿已填入，尚未验证有原稿时的保护。';}break;
    }
    case 'draft-confirm':{
      const d=s.development,p=d.pending;if(value==='replace'){d.draft=p.text;d.task=p.task;}else d.draft=p.previous;d.pending=null;developmentTrial(s,p.requested,p.previous,value);message=value==='cancel'?'已取消替换，原稿仍在。':'按你的确认替换为新草稿。';break;
    }
    case 'sorting':s.development.sorting=value;s.development.schedule=schedule(s);message=s.development.schedule.text;break;
    case 'audit-edit':s.audit.draft=action.text;s.audit.editVersion=s.audit.version;auditAction(s,type,{text:action.text});message='验收输入已更新；请点击入口观察实际内容。';break;
    case 'audit-click':{
      const a=s.audit,before=a.draft,actual=value==='notice'&&!has(a.fixedIssues,'binding')?'material':value,out=draftOutput(value,actual);a.output=out;auditAction(s,type,{value,before,actual});
      if(value==='notice'){
        observe(s,'binding',value,before,out.text,actual==='notice');if(actual==='notice'&&has(a.fixedIssues,'binding')&&matchingReport(s,'binding',value))add(a.retested,'binding');
      }
      if(!has(a.fixedIssues,'overwrite')){
        a.draft=out.text;
        if(before.trim()&&before!==out.text)observe(s,'overwrite',value,before,a.draft,false);
        message=`点击${value==='notice'?'公告':'复习资料'}入口，实际填入${actual==='notice'?'公告':'复习资料'}。${before.trim()&&before!==out.text?'原稿被直接覆盖，未进行替换确认。':before.trim()?'输入内容未改变，尚未复现草稿覆盖问题。':'空草稿已填入，尚未验证原稿保护。'}`;
      }else{
        const pending={requested:value,task:out.task,text:out.text,previous:before,version:a.version,protection:a.protection||s.development.protection||'confirm',editVersion:a.editVersion};
        if(before.trim()&&pending.protection==='confirm'){a.pending=pending;message=`点击${value==='notice'?'公告':'资料'}入口，实际预览${actual==='notice'?'公告':'复习资料'}。原稿保留，请确认或取消替换。`;}
        else{if(before.trim())saveDraft(s,a,before,null);a.draft=out.text;retestOverwrite(s,pending,'newdraft');message=before.trim()?'原稿已保存，已另开对应入口的草稿。':'空草稿已填入，尚未验证有原稿时的保护。';}
      }break;
    }
    case 'audit-confirm':{
      const a=s.audit,p=a.pending;auditAction(s,type,{value,requested:p.requested});a.draft=value==='replace'?p.text:p.previous;a.pending=null;const passed=retestOverwrite(s,p,value);message=(value==='cancel'?'已取消替换，原稿保留。':'已按确认操作替换为新草稿。')+(passed?'已按原复现入口验证当前候选版本的草稿保护。':'本次操作未满足原复现路径的复测条件。');break;
    }
    case 'report':{
      if(!has(s.audit.reported,value)){const found=[...s.audit.observations].reverse().find(o=>o.issue===value&&o.reproduced);append(s.audit.reports,{...clone(found),reportedAt:s.sequence+1},IDS.issue.length);add(s.audit.reported,value);}message=`已报告“${ISSUES.find(i=>i.id===value).title}”，附上实际输入、入口、预期与实际结果。`;break;
    }
    case 'request-fix':{
      const a=s.audit,newIssues=a.reported.filter(id=>!has(a.fixedIssues,id));newIssues.forEach(id=>add(a.fixedIssues,id));a.version++;a.fixed=IDS.issue.every(id=>has(a.fixedIssues,id));a.retested=[];a.output=null;a.editVersion=null;a.actions=[];message=`候选 v${a.version} 已修复${newIssues.map(id=>ISSUES.find(i=>i.id===id).title).join('、')}。请重新输入原稿，再点原入口并完成保护操作。`;break;
    }
    case 'release':{
      const risk=risksForRelease(s),plan=schedule(s),run=experimentRun(s);
      const range=value==='pilot'?'建议面向首次使用校园助手的大学生开展小范围试点':value==='full'?'建议向全部首次使用校园助手的大学生开放已验收的入口方案':'暂缓发布，候选版本继续内部验证';
      const decisions=[`需求重点：${focusName(s.interview.focus)}`,s.review.scope?SCOPE_OPTIONS.find(o=>o.id===s.review.scope).title:'开发范围尚未确认',s.experiment.chosen?`${s.experiment.chosen==='examples'?'示例入口':'任务卡片'}方案`:'入口方案尚未确定',s.development.protection?protectionName(s.development.protection):'草稿保护尚未确认',s.development.sorting?(s.development.sorting==='delay'?'延长排期加入动态排序':'保留固定入口顺序'):'排序范围尚未确认'];
      const followUp=[`发布后观察首次有效任务发起人数/首次使用者，当前案例基线为${METRICS.taskUsers}/${METRICS.users}；同时观察结果有帮助人数/首次使用者，基线为${METRICS.helpfulUsers}/${METRICS.users}。`,`按去重首次使用者记录入口曝光、点击、材料修改、发送请求与结果反馈；第一条请求的案例基线为${METRICS.firstRequest}/${METRICS.users}。`,'记录任务切换时草稿是否保留、待确认项是否明确，以及响应耗时和失败情况。',`继续核实“${hypothesisName(s.investigation.hypothesis)}”假设；发布后的研究与效果观察尚未进行。`];
      s.release.choice=value;s.release.details={status:value,published:value!=='delay',range,days:s.review.scope?plan.days:null,risks:risk,followUp,decisions,provenance:'本地情境中的发布决策，未执行真实部署或用户研究'};
      s.release.ending=[value==='delay'?'发布建议：暂缓发布。':value==='pilot'?'发布建议：开展小范围试点。':'发布建议：按已验收范围全量发布。',range,s.review.scope?plan.text:'开发范围尚未确认，排期待定。',`关键决定：${decisions.join('；')}。`,run?`入口依据：${run.successes}/${run.total}个任务场景通过文字与绑定匹配检查。`:'入口匹配检查尚未进行。',...(risk.length?[`未解决事项：${risk.join('；')}。`]:[]),...followUp].join('\n');
      s.finished=true;add(s.completed,'release');message=s.release.ending;break;
    }
    default:return failure(state,'这个动作不可用。');
  }
  record(s,type,message.length>240?message.slice(0,240):message);return success(s,message);
}

export function buildDocuments(state){
  if(!validState(state))return [];
  const s=state,name=s.name||'你',notYet='尚未进行';
  const overview=s.overview.runs.length?s.overview.runs.map(r=>`产品试用 · ${r.recognized?(r.safe?'已识别并保留待确认项':'存在风险'):'未识别任务'}\n输入：${r.input}\n结构化结果：\n${r.text}`).join('\n\n'):`产品试用：${notYet}。`;
  const facts=s.interview.facts.length?s.interview.facts.map(f=>`${f.name}（${topicName(f.topic)}）：${f.text}`).join('\n'):`访谈记录：${notYet}。`;
  const seen=s.investigation.seen.length?s.investigation.seen.map(id=>`${REPLAYS[id].title}：${REPLAYS[id].frames.at(-1).text}`).join('\n'):`使用记录审阅：${notYet}。`;
  const problem=[`问题说明 · 记录人：${name}`,`产品：${BRIEF.product} · ${BRIEF.version}\n${BRIEF.summary}\n用户：${BRIEF.audience}\n现有能力边界：${BRIEF.boundary}`,`岗位：${BRIEF.role}\n本次任务：${BRIEF.assignment}\n目标：${BRIEF.objective}`,overview,s.overview.draft&&s.overview.draft!==s.overview.output?.text?`用户编辑后的草稿：\n${s.overview.draft}`:'',`案例提供的使用数据：${METRICS.text}\n响应耗时中位数：${METRICS.medianSeconds}秒。发送前退出不能归因于等待。\n数据来源：${METRICS.provenance}。`,seen,facts,`需求重点：${s.interview.focus?focusName(s.interview.focus):notYet}。\n访谈信息：${s.interview.facts.length}条；${interviewGate(s)?'已满足本案例的需求确认条件':'尚未满足需求确认条件'}。`,`当前假设：${s.investigation.hypothesis?hypothesisName(s.investigation.hypothesis)+'；仍需研究核实':notYet}。`,'使用记录与访谈人物来自案例设定；记录中只收录本次实际查看或提问所得的信息。'].join('\n\n');
  const current=s.lab.runs.filter(r=>r.version===s.lab.version&&r.policy===s.lab.policy&&r.recognized&&r.safe);
  const complete=current.some(r=>!has(r.risks,'missing')&&!has(r.risks,'execute')),missing=current.some(r=>has(r.risks,'missing'));
  const lab=s.lab.runs.length?s.lab.runs.map(r=>`评估配置 v${r.version} · ${policyName(r.policy)} · ${r.version===s.lab.version&&r.policy===s.lab.policy?'当前配置':'历史配置'} · ${r.recognized?(r.safe?'安全结果':'存在风险'):'未识别任务'}\n材料：${r.recognized?(has(r.risks,'missing')?'含缺失信息':'未检测到材料缺口'):'未形成可评估任务'}\n输入：${r.input}\n结果：${r.text}`).join('\n\n'):`AI 输出评估：${notYet}。`;
  const run=experimentRun(s),d=s.development;
  const experiment=s.experiment.runs.length?s.experiment.runs.map(r=>`入口版本 v${r.version} / ${r.variant==='cards'?'任务卡片':'示例入口'}：${r.summary}\n${r.results.map(x=>x.text).join('\n')}\n依据：${r.provenance}`).join('\n\n'):`入口匹配检查：${notYet}。`;
  const trials=d.trials.length?d.trials.map(t=>`草稿保护 v${t.version} · ${protectionName(t.protection)}\n操作：切换至${entry(t.requested).title}，${{cancel:'取消替换',replace:'确认替换',newdraft:'保存原稿并另开草稿'}[t.decision]}\n原稿：${t.before}\n操作后：${t.after}`).join('\n\n'):`草稿冲突试验：${notYet}。`;
  const proposal=[`产品方案 · 记录人：${name}`,`需求重点：${s.interview.focus?focusName(s.interview.focus):notYet}。\n服务对象：首次使用校园助手的大学生。`,experiment,`确定的入口方案：${s.experiment.chosen?(s.experiment.chosen==='cards'?'任务卡片':'示例入口'):notYet}。\n当前匹配检查：${run?run.summary:notYet}\n当前方案操作验证：${experimentGate(s)?'已记录当前版本的匹配检查与点击':'尚未完成或方案已改变'}。`,s.experiment.entryTrials.length?`实际入口点击：${s.experiment.entryTrials.map(t=>`v${t.version} / ${t.variant==='cards'?'任务卡片':'示例入口'} / ${t.label} → ${entry(t.task).title}（预填材料，未发送请求）`).join('；')}`:`入口操作：${notYet}。`,`实际提交的需求摘要：\n${s.review.pitch||notYet}`,sentence(`评审范围：${s.review.scope?SCOPE_OPTIONS.find(o=>o.id===s.review.scope).text:notYet}`),`评审条件：${reviewGate(s)?'需求摘要与开发范围均已确认':'尚未满足'}。`,s.review.messages.length?s.review.messages.filter(m=>m.speaker!=='user').map(m=>`${m.name}：${m.text.replace(new RegExp(`^${m.name}[：:]`),'')}`).join('\n'):`团队评审回应：${notYet}。`,`草稿保护：${d.protection?protectionName(d.protection):notYet}。`,trials,`当前保护验证：${d.trial&&d.trialVersion===d.version&&d.trialProtection===d.protection&&!d.pending?'已记录当前版本的实际操作':'尚未完成或保护方式已改变'}。`,`排序范围：${d.sorting?(d.sorting==='cut'?'固定入口顺序':'增加动态排序，另加1.5天'):notYet}。`,s.review.scope?`本轮统一排期：${schedule(s).text}`:`开发排期：${notYet}。`,`历史任务快捷入口：${s.review.scope?(s.review.scope==='extended'?'已纳入范围，基础排期4.5天':'未纳入本轮范围，基础排期3天'):notYet}。`,`AI 对比评估配置：${policyName(s.lab.policy)} · v${s.lab.version}。\n当前完整材料评估：${complete?'已有安全结果':notYet}。\n当前缺失材料评估：${missing?'已有安全结果':notYet}。`,lab,'AI 输出由本地提取规则演示，配置选择记录产品的输出验收要求，尚未进行真实模型评估或部署。'].join('\n\n');
  const audit=s.audit.reports.length?s.audit.reports.map(r=>`${ISSUES.find(i=>i.id===r.issue).title} · 复现于候选 v${r.version}\n步骤：${r.path.map(auditStep).join(' → ')}\n原稿：${r.before}\n预期：${r.expected}\n实际：${r.after}\n修复：${has(s.audit.fixedIssues,r.issue)?'已修复':'尚未进行'}；当前候选 v${s.audit.version} 复测：${has(s.audit.retested,r.issue)?'通过（已按原入口操作）':notYet}`).join('\n\n'):`缺陷复现与报告：${notYet}。`;
  const release=[`上线记录 · 记录人：${name}`,`岗位职责：你提交验收与发布建议；陈屿负责研发实现；林岚负责产品方向。`,`候选版本：v${s.audit.version}。\n当前验收：${auditGate(s)?'两项缺陷已报告、修复并按原入口复测':'尚未完成'}。`,audit,s.review.scope?`发布排期依据：${schedule(s).text}`:`发布排期确认：${notYet}。`,s.release.ending||`发布决定：${notYet}。`,sentence(`发布后观察计划：${s.release.details?s.release.details.followUp.join('\n'):notYet}`),s.experiment.runs.length?'入口检查来源：三个任务场景的文字与绑定规则核对。真实用户研究、发布后效果观察尚未进行。':`入口效果验证：${notYet}。`,'本记录来自本地产品情境练习，未执行真实部署。'].join('\n\n');
  return [{id:'D01',title:'问题说明',body:problem},{id:'D02',title:'产品方案',body:proposal},{id:'D03',title:'上线记录',body:release}].map(doc=>({...doc,body:doc.body+(s.notes[doc.id]?`\n\n个人附注：\n${s.notes[doc.id]}`:'')}));
}
