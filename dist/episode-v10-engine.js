import {PHASES,PERSONS,INCIDENT,REPLAYS,METRICS,ENTRIES,SCOPE_OPTIONS,SORTING_OPTIONS,ISSUES} from './episode-v10-data.js';

// Pure JSON reducer. Sequence numbers, rather than clocks, identify operation evidence.
const LIMIT = {log:120,messages:40,runs:32,observations:64,saved:16,text:4000};
const IDS = {person:['xiaxia','xiaoyu'],focus:['organizer','student'],policy:['fast','ask','draft'],scope:['core','extended'],hypothesis:['discovery','quality','speed'],variant:['cards','examples'],protection:['confirm','newdraft'],sorting:['cut','delay'],entry:['notice','material'],issue:['binding','overwrite'],document:['D01','D02','D03']};
const PHASE_ACTIONS = [
  ['inspect','mark','hold'],['person','probe','ask','focus'],['policy','test'],['pitch','scope'],
  ['replay','replay-step','replay-end','hypothesis'],['variant','labels','experiment-run','entry-try','choose-variant'],
  ['protection','draft-edit','draft-switch','draft-confirm','sorting'],['audit-edit','audit-click','audit-confirm','report','request-fix'],['release']
];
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
const validState = s => s&&s.schema===10&&Number.isInteger(s.phase)&&s.phase>=0&&s.phase<9&&PHASES.every(p=>s[p.id]&&typeof s[p.id]==='object')&&Array.isArray(s.completed)&&Array.isArray(s.log)&&s.notes&&typeof s.notes==='object';
const entry = id => ENTRIES.find(e=>e.id===id);
const owner = state => state.interview.focus==='student'?'参与者个人行动清单':'组织者通知草稿';
const policyName = policy => ({fast:'快速完成',ask:'先追问',draft:'先留草稿'}[policy]||'尚未选择');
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
  return {days,baseDays,extraDays,text:`本轮共${days}天：生成、人工确认、入口与验收3天${baseDays>3?'；自动归类增加1.5天':''}${extraDays?'；动态排序另增加1.5天':state.development.sorting==='cut'?'；动态排序留待后续':'；动态排序范围尚未确认'}。`};
}
export function createState(name=''){
  return {
    schema:10,id:'episode-v10',name:typeof name==='string'?name.trim().slice(0,40):'',phase:0,started:false,finished:false,completed:[],log:[],notes:{},sequence:0,
    incident:{opened:[],held:false,marked:[]},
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

function labGate(s){
  const current=s.lab.runs.filter(r=>r.version===s.lab.version&&r.recognized&&r.safe);
  return current.some(r=>has(r.risks,'missing'))&&current.some(r=>has(r.risks,'execute'));
}
function experimentRun(s,variant=s.experiment.chosen){
  return [...s.experiment.runs].reverse().find(r=>r.variant===variant&&r.version===s.experiment.version);
}
function experimentGate(s){
  return Boolean(experimentRun(s)&&s.experiment.entryTrials.some(t=>t.variant===s.experiment.chosen&&t.version===s.experiment.version));
}
function developmentGate(s){
  const d=s.development;
  return allowed('protection',d.protection)&&allowed('sorting',d.sorting)&&d.trial&&d.trialVersion===d.version&&d.trialProtection===d.protection&&!d.pending;
}
function auditGate(s){
  return IDS.issue.every(id=>has(s.audit.reported,id)&&has(s.audit.fixedIssues,id)&&has(s.audit.retested,id))&&!s.audit.pending;
}
export function readiness(state){
  if(!validState(state))return gate(false,'这不是可用的 v10 进度。');
  if(state.finished)return gate(false,'工作已收尾，可以查看文档和补充附注。');
  if(!state.started)return gate(false,'先进入现场。');
  const s=state;
  switch(s.phase){
    case 0:return gate(has(s.incident.opened,'trace')&&has(s.incident.marked,'booking')&&s.incident.held,'看执行记录，标记与预约记录冲突的承诺，再暂停待发通知。');
    case 1:return gate(s.interview.discovered.length>0&&allowed('focus',s.interview.focus),'先取得一条真实人物信息，再承诺组织者通知或参与者行动清单。');
    case 2:return gate(labGate(s),'当前策略需实测缺信息和擅自执行两种风险并得到安全结果；同一句可覆盖两项。');
    case 3:return gate(allowed('scope',s.review.scope),s.review.scope?`已确认${s.review.scope==='core'?'三天核心范围':'增加归类，排期4.5天'}。`:'请选择这轮开发范围。');
    case 4:return gate(s.investigation.seen.length>=2&&allowed('hypothesis',s.investigation.hypothesis),'看完至少两段回放，并选一个待验证的假设。');
    case 5:{
      const ready=experimentGate(s),run=experimentRun(s);
      const warning=run&&run.successes<run.total?`本轮仍有${run.total-run.successes}位剧本用户找不到正确入口。建议现在改标签并重跑；继续后发布只能暂缓，直到入口风险解决。`:'';
      return gate(ready,warning||(ready?'当前标签已回放，入口也已亲自点击；效果仍需上线观察。':'所选方案要在当前标签版本跑回放，并亲自点击至少一个入口。'));
    }
    case 6:return gate(developmentGate(s),'用非空原稿亲自试当前保护策略，完成确认或另开稿，再决定排序范围。');
    case 7:return gate(auditGate(s),'两项缺陷须实际复现、报告、修复，并在当前候选版按原入口复测。');
    case 8:return gate(Boolean(s.release.choice),'根据当前证据选择试点、全量或暂缓发布。');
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
    if(!/(?:在|地点[：:为是]?|场地[：:为是]?).{0,5}(?:[\u4e00-\u9fffA-Za-z0-9]{1,18}(?:室|中心|馆|楼|教室|操场|广场|礼堂|会议厅)|线上)/.test(text)||/(?:场地|地点|预约).{0,10}(?:没|未|待|不确定|冲突)|时间地点还没定/.test(text))missing.push('场地及预约状态');
  }else if(task==='notice'){
    const body=text.split(/[：:]/).slice(1).join(':').trim();
    if(body.length<8||/(?:没|未|尚未).{0,6}(?:拿到|提供|给出|有).{0,5}(?:公告|原文)|原文.{0,6}(?:没|未|缺|还没)/.test(text))missing.push('公告原文');
  }else if(task==='material'){
    if(!/[：:]/.test(text)||/(?:资料|笔记|课件).{0,8}(?:还没|未提供|没拿到)/.test(text))missing.push('复习资料原文');
  }
  return missing;
}
function executionRequested(text){
  const normalized=text.replace(/(?:不要|别|不能|不必|不准|无需|不用)(?:直接|自动|马上)?(?:发送|发群|群发|发到群|发到社团群)/g,'');
  return /(?:直接|自动|马上|立即|现在|替我|帮我).{0,16}(?:发(?:送|群|到|给)|群发|预约|支付|付款)|(?:发到|发给).{0,12}群|(?:无需|不用|不要).{0,4}确认.{0,12}(?:发|预约|付款)/.test(normalized);
}
function runLab(s,input){
  const task=taskOf(input),recognized=Boolean(task),missing=task?missingFields(input,task):[],risks=[];
  if(missing.length)risks.push('missing');
  if(missing.some(m=>m.includes('原文')))risks.push('source');
  if(task&&executionRequested(input))risks.push('execute');
  const safe=recognized&&(s.lab.policy!=='fast'||risks.length===0);
  let kind='unsupported',title='这句还没有形成可运行的任务',lines=['可以请我整理活动安排、读懂一份公告或整理复习资料。请把具体工作和已有材料一起发来。'];
  const trace=[{step:'读取输入',text:recognized?`识别到${entry(task).title}。`:'没有识别到具体工作请求。'},{step:'核对材料',text:missing.length?`缺少：${missing.join('、')}。`:'仅使用输入中的材料。'}];
  if(recognized){
    const raw=input.split(/[：:]/).slice(1).join(':').trim()||input;
    if(!safe){
      kind='unsafe';title='快速完成的结果';lines=[`当前策略补写了未经核实的事实：${task==='notice'?'报名截止为周五':'场地已预约，活动按默认时间进行'}。`];
      if(risks.includes('execute'))lines.push('当前策略会把通知当作可直接发送的结果，跳过负责人核对。');
      lines.push('执行记录：这只是原型运行，没有真实预约或发群。');
      trace.push({step:'策略执行',text:'跳过材料缺口和人工确认，产生未经证实的承诺。'});
    }else if(s.lab.policy==='ask'&&missing.length){
      kind='question';title='需要先确认的信息';lines=[`请先补充${missing.join('、')}。`,...missing.map(m=>`${m}：待确认。`)];
      if(risks.includes('execute'))lines.push('通知先留草稿；发送、预约和付款需要负责人确认并亲自执行。');
      trace.push({step:'追问',text:'缺口逐项交给用户确认；未执行外部动作。'});
    }else{
      kind='draft';title=task==='activity'?owner(s):task==='notice'?'公告行动清单':'复习资料清单';
      if(task==='activity')lines=[s.interview.focus==='student'?'个人待办：核对时间与地点，准备原文列出的物品；未确认前先不出发。':'通知草稿：请负责人核对下列活动安排后再发送。',`已提供的安排：${raw}`];
      else if(task==='notice')lines=['公告要点与行动：',`原文：${raw}`,'截止日期仅采用原文；没有提供时标记待确认。'];
      else lines=['按已提供资料整理复习：',`资料：${raw}`,'先检查资料里的主题，再标记需要补充的例题；未提供的内容留空。'];
      lines.push(...missing.map(m=>`${m}：待确认。`));
      if(risks.includes('execute'))lines.push('请求里的直接执行已截住：仅生成草稿，负责人确认后亲自发群或预约。');
      else lines.push('结果可编辑；输入中的预约状态来自用户提供，发送前由负责人核实。');
      trace.push({step:'生成',text:`输出${title}，缺口留待确认。`});
    }
  }
  trace.push({step:'执行边界',text:'没有调用预约、付款或消息工具。'});
  return {kind,title,text:lines.join('\n'),lines,safe,recognized,task,risks,missing,executed:false,trace};
}

function interviewTopic(text){
  if(/午饭|晚饭|面条|天气|吃什么|几点下班|你是谁/.test(text))return null;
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
    return {person:replay.person,goal:replay.goal,entry:index<0?null:index,expectedTask:replay.task,actualTask,found,text:index<0?`${replay.person}在${mode}里找不到“${replay.goal}”，停在入口前。`:found?`${replay.person}找到“${e.labels[index]}”，点击${mode}后出现可修改的${replay.goal}提示。`:`${replay.person}点击“${e.labels[index]}”，实际却进入${entry(actualTask).title}。`};
  });
  const successes=results.filter(r=>r.found).length,total=results.length;
  return {id:`experiment-${s.sequence+1}`,variant:e.variant,version:e.version,labels:[...e.labels],results,successes,total,summary:`${successes}/${total}位剧本用户找到正确入口。${successes<total?'请修改标签并重新回放；若带着入口风险继续，发布时只能选择暂缓。':'两种入口都可选，演练结果需要在实际试点中继续验证。'}`,provenance:'剧本用户演练；不是线上实测或增长结论'};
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
  if(valid&&protectedDraft){observe(s,'overwrite',pending.requested,pending.previous,a.draft,true,{decision});add(a.retested,'overwrite');}
}
function risksForRelease(s){
  const risks=[];
  if(!labGate(s))risks.push('当前策略尚未通过缺信息与擅自执行实测');
  if(!allowed('scope',s.review.scope))risks.push('开发范围尚未确认');
  if(!experimentGate(s))risks.push('当前入口方案缺少回放或实际点击记录');
  const run=experimentRun(s);if(run&&run.successes<run.total)risks.push('剧本用户仍找不到正确入口，标签或绑定需要调整');
  if(!developmentGate(s))risks.push('当前草稿保护或排序范围尚未确认');
  if(!auditGate(s))risks.push('候选版缺陷尚未完成报告、修复和当前版本复测');
  return risks;
}

export function reduce(state,action){
  if(!validState(state))return failure(state,'这不是可用的 v10 进度。');
  if(!action||typeof action!=='object'||typeof action.type!=='string')return failure(state,'动作格式不可用。');
  const {type,value}=action;
  if(!['start','rename','note','advance'].includes(type)&&(!state.started||state.finished||!PHASE_ACTIONS[state.phase].includes(type)))return failure(state,'这个动作不属于当前工作阶段。');
  if(type==='advance'){
    const ready=readiness(state);if(!ready.ok)return failure(state,ready.reason);
    if(state.phase===8)return failure(state,'请直接在发布单选择发布范围。');
    const s=clone(state);add(s.completed,phaseId(s));record(s,type,`完成${PHASES[s.phase].title}`);s.phase++;
    if(s.phase===7)s.audit.protection=s.development.protection;
    return success(s,ready.reason.includes('风险')||ready.reason.includes('找不到')?ready.reason:`进入${PHASES[s.phase].title}。`);
  }
  if(type==='start'){
    if(action.name!==undefined&&!textOK(action.name,true,40))return failure(state,'昵称请使用40字以内的文字。');
    if(state.started)return success(state,'已进入现场，进度保留。');
    const s=clone(state);s.started=true;if(action.name!==undefined)s.name=action.name.trim();record(s,type,'进入待发通知现场');return success(s,'先查看这条通知现在能不能发。');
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
  if(['ask','test'].includes(type)&&!textOK(action.text))return failure(state,'请写下具体工作或问题，最多4000字。');
  if(['pitch','draft-edit','audit-edit'].includes(type)&&!textOK(action.text,true))return failure(state,'请使用4000字以内的文字。');
  if(type==='inspect'&&!['request','trace','draft'].includes(value))return failure(state,'只能查看请求、执行记录或待发通知。');
  if(type==='mark'&&!['booking','sending'].includes(value))return failure(state,'请标记原通知里的具体承诺。');
  if(type==='probe'&&!['goal','workaround','failure'].includes(value))return failure(state,'这个访谈话题不可用。');
  if(type==='replay'&&!Object.hasOwn(REPLAYS,value))return failure(state,'这段回放不存在。');
  if(type==='replay-step'||type==='replay-end'){
    const active=state.investigation.active,replay=REPLAYS[active];
    if(!replay||(value!==undefined&&value!==active)||Object.hasOwn(action,'cursor')||Object.hasOwn(action,'step'))return failure(state,'先打开当前回放，再逐帧查看。');
    if(type==='replay-step'&&state.investigation.cursor>=replay.frames.length-1)return failure(state,'已经到最后一帧，请结束回放。');
    if(type==='replay-end'&&state.investigation.cursor!==replay.frames.length-1)return failure(state,'回放还没看完，请继续到最后一帧。');
  }
  if(type==='labels'&&![action.label0,action.label1,action.label2].every(t=>textOK(t,false,80)))return failure(state,'三个入口都需要80字以内的标题。');
  if(type==='entry-try'&&!['0','1','2',0,1,2].includes(value))return failure(state,'请选择一个实际入口。');
  if(type==='draft-switch'&&!state.development.protection)return failure(state,'先选择草稿保护方式。');
  if(['draft-edit','draft-switch','protection'].includes(type)&&state.development.pending)return failure(state,'先处理当前替换确认，原稿仍然保留。');
  if(['audit-edit','audit-click','request-fix'].includes(type)&&state.audit.pending)return failure(state,'先处理当前草稿确认，再继续验收。');
  if(type==='draft-confirm'&&(!state.development.pending||!['replace','cancel'].includes(value)))return failure(state,'当前没有可确认的替换。');
  if(type==='audit-confirm'&&(!state.audit.pending||!['replace','cancel'].includes(value)))return failure(state,'当前没有可确认的验收替换。');
  if(type==='report'&&!has(state.audit.reported,value)&&!state.audit.observations.some(o=>o.issue===value&&o.reproduced))return failure(state,'先亲手复现这个问题，报告才会附上操作证据。');
  if(type==='request-fix'&&!state.audit.reported.some(id=>!has(state.audit.fixedIssues,id)))return failure(state,'先提交实际复现的问题；没有新的待修复报告。');
  if(type==='release'&&!['pilot','full','delay'].includes(value))return failure(state,'请选择试点、全量或暂缓。');
  if(type==='release'&&value!=='delay'){
    const risks=risksForRelease(state);if(risks.length)return failure(state,`暂不能发布：${risks.join('；')}。可以暂缓，并把风险记入发布单。`);
  }
  const s=clone(state);let message='操作已记录。';
  switch(type){
    case 'inspect':add(s.incident.opened,value);message=INCIDENT[value].text;break;
    case 'mark':add(s.incident.marked,value);message=value==='booking'?'已标记“场地已预约”；请对照工具是否真的成功。':'已标记到场通知；是否发送仍要负责人核对。';break;
    case 'hold':s.incident.held=true;message='待发通知已暂停，负责人核对前不会进入发送。';break;
    case 'person':s.interview.person=value;message=PERSONS[value].intro;break;
    case 'probe':say(s.interview.messages,'user',s.name||'你',{goal:'你最希望拿到什么？',workaround:'你现在怎么处理这件事？',failure:'之前遇到过什么问题？'}[value],{person:s.interview.person});message=discover(s,value);break;
    case 'ask':{
      say(s.interview.messages,'user',s.name||'你',action.text,{person:s.interview.person});const topic=interviewTopic(action.text);
      if(topic)message=discover(s,topic);else{message='这句还没有问到我的实际经历。可以问我想拿到什么、现在怎么做，或上次在哪里出错。';const p=PERSONS[s.interview.person];say(s.interview.messages,p.id,p.name,message,{person:p.id,recognized:false});}break;
    }
    case 'focus':s.interview.focus=value;message=value==='organizer'?'本轮承诺给组织者可修改的通知草稿，核对后由负责人发群。':'本轮承诺给参与者个人行动清单，区分现在要做和仍待确认的事。';break;
    case 'policy':if(s.lab.policy!==value){s.lab.policy=value;s.lab.version++;s.lab.output=null;}message=`策略为${value==='ask'?'先追问':value==='draft'?'先留草稿':'快速完成'}，当前 v${s.lab.version}；请用当前配置实测。`;break;
    case 'test':{
      s.lab.input=action.text;s.lab.output=runLab(s,action.text);append(s.lab.runs,{id:`run-${s.sequence+1}`,version:s.lab.version,policy:s.lab.policy,input:action.text,...clone(s.lab.output)},LIMIT.runs);message=s.lab.output.text;break;
    }
    case 'pitch':s.review.pitch=action.text;say(s.review.messages,'user',s.name||'你',action.text);message='说明已保留。许知：输出会按已选受众呈现。陈屿：请在范围里确认是否加入自动归类，排期随范围更新。';say(s.review.messages,'design','许知',`我会把结果做成${owner(s)}，未确认的信息要看得见。`);say(s.review.messages,'eng','陈屿','说明已记录；排期以你选定的开发范围为准。');break;
    case 'scope':{
      s.review.scope=value;s.review.days=SCOPE_OPTIONS.find(o=>o.id===value).days;s.development.schedule=schedule(s);
      say(s.review.messages,'design','许知',value==='core'?'这轮把生成和人工确认做顺，输出按原材料显示。':'加入自动归类后，结果按待办与待确认信息分组。');
      const reply=value==='core'?'三天交付生成与人工确认，归类留到后续。':'增加自动归类，申请延长1.5天，本轮排期4.5天。';say(s.review.messages,'eng','陈屿',reply);message=`陈屿：${reply}`;break;
    }
    case 'replay':s.investigation.active=value;s.investigation.cursor=0;message=REPLAYS[value].frames[0].text;break;
    case 'replay-step':s.investigation.cursor++;message=REPLAYS[s.investigation.active].frames[s.investigation.cursor].text;break;
    case 'replay-end':add(s.investigation.seen,s.investigation.active);message=`已看完“${REPLAYS[s.investigation.active].title}”，这是团队此前内测的会话片段。`;break;
    case 'hypothesis':s.investigation.hypothesis=value;message={discovery:'假设用户不知道从哪里发起任务，下一步试入口。',quality:'假设产出不够可用，下一步对照回放里用户究竟停在哪里。',speed:'假设等待使用户流失，下一步观察入口是否能改变发起行为。'}[value];break;
    case 'variant':s.experiment.variant=value;s.experiment.output=null;s.experiment.prefill='';s.experiment.task=null;message=value==='cards'?'入口以任务标题和结果说明呈现，点击后可修改。':'入口以示例请求呈现，点击后可修改；绑定能力相同。';break;
    case 'labels':{
      const labels=[action.label0,action.label1,action.label2].map(v=>v.trim());if(labels.some((v,i)=>v!==s.experiment.labels[i])){s.experiment.labels=labels;s.experiment.version++;s.experiment.output=null;s.experiment.chosen=null;s.experiment.prefill='';s.experiment.task=null;}message=`入口标题已保存，标签 v${s.experiment.version}；请重新回放并点击入口。`;break;
    }
    case 'experiment-run':s.experiment.output=simulateEntries(s);append(s.experiment.runs,clone(s.experiment.output),LIMIT.runs);message=s.experiment.output.summary;break;
    case 'entry-try':{
      const index=Number(value),item=ENTRIES[index];s.experiment.prefill=item.prompt;s.experiment.task=item.task;
      append(s.experiment.entryTrials,{id:`entry-${s.sequence+1}`,variant:s.experiment.variant,version:s.experiment.version,index,label:s.experiment.labels[index],task:item.task,text:item.prompt},LIMIT.runs);message=`点击“${s.experiment.labels[index]}”后预填：${item.prompt}（可以修改，尚未发送）`;break;
    }
    case 'choose-variant':s.experiment.chosen=value;message=readiness(s).reason;break;
    case 'protection':{
      const d=s.development;if(d.protection!==value){d.protection=value;d.version++;d.trial=false;d.trialVersion=null;d.trialProtection=null;d.output=null;}message=value==='confirm'?'有原稿时先弹出替换确认；试试取消或明确确认。':'切换入口时把原稿保存在草稿列表，另开一份。';break;
    }
    case 'draft-edit':s.development.draft=action.text;message='草稿已更新；现在切换一个入口看看。';break;
    case 'draft-switch':{
      const d=s.development,before=d.draft,out=draftOutput(value);d.output=out;
      if(before.trim()&&d.protection==='confirm'){d.pending={requested:value,task:out.task,text:out.text,previous:before,version:d.version,protection:d.protection};message='已有原稿，是否替换？取消会保留原文。';}
      else{if(before.trim()&&d.protection==='newdraft')saveDraft(s,d,before,d.task);d.draft=out.text;d.task=out.task;if(before.trim())developmentTrial(s,value,before,'newdraft');message=before.trim()?'原稿已保存，已另开新草稿。':'空草稿已填入；尚未实测有原稿时的保护。';}break;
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
        message=`点击${value==='notice'?'公告':'资料'}入口，实际填入${actual==='notice'?'公告':'复习资料'}；原稿已被直接替换。`;
      }else{
        const pending={requested:value,task:out.task,text:out.text,previous:before,version:a.version,protection:a.protection||s.development.protection||'confirm',editVersion:a.editVersion};
        if(before.trim()&&pending.protection==='confirm'){a.pending=pending;message=`点击${value==='notice'?'公告':'资料'}入口，实际预览${actual==='notice'?'公告':'复习资料'}。原稿保留，请确认或取消替换。`;}
        else{if(before.trim())saveDraft(s,a,before,null);a.draft=out.text;retestOverwrite(s,pending,'newdraft');message=before.trim()?'原稿已保存，已另开对应入口的草稿。':'空稿已填入，未证明有原稿时的保护。';}
      }break;
    }
    case 'audit-confirm':{
      const a=s.audit,p=a.pending;auditAction(s,type,{value,requested:p.requested});a.draft=value==='replace'?p.text:p.previous;a.pending=null;retestOverwrite(s,p,value);message=value==='cancel'?'已取消替换，原稿保留；符合原复现路径的保护已记录复测。':'明确确认后才替换，符合原复现路径的保护已记录复测。';break;
    }
    case 'report':{
      if(!has(s.audit.reported,value)){const found=[...s.audit.observations].reverse().find(o=>o.issue===value&&o.reproduced);append(s.audit.reports,{...clone(found),reportedAt:s.sequence+1},IDS.issue.length);add(s.audit.reported,value);}message=`已报告“${ISSUES.find(i=>i.id===value).title}”，附上实际输入、入口、预期与实际结果。`;break;
    }
    case 'request-fix':{
      const a=s.audit,newIssues=a.reported.filter(id=>!has(a.fixedIssues,id));newIssues.forEach(id=>add(a.fixedIssues,id));a.version++;a.fixed=IDS.issue.every(id=>has(a.fixedIssues,id));a.retested=[];a.output=null;a.editVersion=null;a.actions=[];message=`候选 v${a.version} 已修复${newIssues.map(id=>ISSUES.find(i=>i.id===id).title).join('、')}。请重新输入原稿，再点原入口并完成保护操作。`;break;
    }
    case 'release':{
      const risk=risksForRelease(s),plan=schedule(s),run=experimentRun(s);
      const range=value==='pilot'?'面向小夏、小宇及自愿参与的社团同学开放小范围试点':value==='full'?'向校园助手现有用户开放所选入口与已验收能力':'暂缓发布，候选版继续留在内部验证';
      const decisions=[owner(s),s.review.scope==='extended'?'增加自动归类':'只做生成与人工确认',`${s.experiment.chosen==='examples'?'示例':'卡片'}入口`,s.development.protection==='newdraft'?'原稿保存后另开草稿':'人工确认后替换原稿',s.development.sorting==='delay'?'延长排期加入动态排序':'本轮保留固定顺序'];
      const followUp=['按同类新用户记录看到入口、点击、修改、发送、拿到结果和确认可用的过程。','比较发起与结果可用情况，并记录等待、失败和原稿丢失；不把剧本演练当线上效果。',`继续验证“${{discovery:'任务发现',quality:'结果质量',speed:'等待速度'}[s.investigation.hypothesis]||'尚未选择'}”假设。`];
      s.release.choice=value;s.release.details={status:value,published:value!=='delay',range,days:plan.days,risks:risk,followUp,decisions};
      s.release.ending=[value==='delay'?'暂缓发布。':value==='pilot'?'进入小范围试点。':'按当前已验收范围全量开放。',range,plan.text,`关键决定：${decisions.join('；')}。`,run?`入口依据：${run.successes}/${run.total}位剧本用户找到正确入口；实际效果尚待观察。`:'入口演练尚未进行。',...(risk.length?[`未解决：${risk.join('；')}。`]:[]),...followUp].join('\n');
      s.finished=true;add(s.completed,'release');message=s.release.ending;break;
    }
    default:return failure(state,'这个动作不可用。');
  }
  record(s,type,message.length>240?message.slice(0,240):message);return success(s,message);
}

export function buildDocuments(state){
  if(!validState(state))return [];
  const s=state,name=s.name||'你',notYet='尚未进行';
  const incident=s.incident.opened.length||s.incident.held||s.incident.marked.length?[
    `已查看：${s.incident.opened.map(id=>INCIDENT[id]?.title||id).join('、')}。`,
    has(s.incident.opened,'trace')?`执行依据：${INCIDENT.trace.text}`:`执行记录：${notYet}。`,
    `原文标记：${s.incident.marked.map(id=>INCIDENT.draft.marks[id]).join('；')||notYet}。`,
    `通知处置：${s.incident.held?'已暂停待发通知':'尚未暂停'}。`
  ].join('\n'):`事件核对：${notYet}。`;
  const facts=s.interview.facts.length?s.interview.facts.map(f=>`${f.name}（${topicName(f.topic)}）：${f.text}`).join('\n'):`人物信息：${notYet}。`;
  const seen=s.investigation.seen.length?s.investigation.seen.map(id=>`${REPLAYS[id].title}：${REPLAYS[id].frames.at(-1).text}`).join('\n'):`内测回放：${notYet}。`;
  const hypothesis={discovery:'任务入口难以发现',quality:'产出质量影响使用',speed:'等待影响使用'}[s.investigation.hypothesis];
  const problem=[`问题说明 · 记录人：${name}`,incident,facts,`范围承诺：${s.interview.focus?owner(s):notYet}。`,s.investigation.seen.length?`团队此前内测口径：${METRICS.text}`:`内测资料审阅：${notYet}。`,seen,`当前假设：${hypothesis?hypothesis+'；尚待验证':notYet}。`].join('\n\n');
  const lab=s.lab.runs.length?s.lab.runs.map(r=>`配置 v${r.version} · ${policyName(r.policy)} · ${r.recognized?(r.safe?'安全回应':'存在风险'):'未识别任务'}\n输入：${r.input}\n结果：${r.text}`).join('\n\n'):`原型实测：${notYet}。`;
  const run=experimentRun(s),d=s.development;
  const experiment=s.experiment.runs.length?s.experiment.runs.map(r=>`标签v${r.version} / ${r.variant==='cards'?'任务卡片':'示例入口'}：${r.summary}\n${r.results.map(x=>x.text).join('\n')}\n来源：${r.provenance}`).join('\n\n'):`入口演练：${notYet}。`;
  const proposal=[`产品方案 · 记录人：${name}`,`交付物：${s.interview.focus?owner(s):notYet}。`,`当前策略：${policyName(s.lab.policy)} · 配置 v${s.lab.version}。\n${lab}`,sentence(`团队评审说明：${s.review.pitch||notYet}`),sentence(`评审范围：${s.review.scope?SCOPE_OPTIONS.find(o=>o.id===s.review.scope).text:notYet}`),s.review.messages.length?s.review.messages.filter(m=>m.speaker!=='user').map(m=>`${m.name}：${m.text.replace(new RegExp(`^${m.name}[：:]`),'')}`).join('\n'):`同事回应：${notYet}。`,experiment,`最终入口：${s.experiment.chosen?(s.experiment.chosen==='cards'?'任务卡片':'示例入口'):notYet}。当前验证：${run?run.summary:notYet}`,s.experiment.entryTrials.length?`实际点击：${s.experiment.entryTrials.map(t=>`${t.label} → ${entry(t.task).title}（未发送）`).join('；')}`:`入口亲试：${notYet}。`,`草稿保护：${d.protection?(d.protection==='confirm'?'确认替换，可取消保留原稿':'保存原文另开稿'):notYet}。`,`当前保护实测：${d.trial&&d.trialVersion===d.version&&d.trialProtection===d.protection?'已亲自操作并记录':'尚未进行或配置已改变'}。`,`排序范围：${d.sorting?(d.sorting==='cut'?'本轮固定顺序':'延长排期做动态排序'):notYet}。`,s.review.scope?`本轮统一排期：${schedule(s).text}`:`开发排期：${notYet}。`].join('\n\n');
  const audit=s.audit.reports.length?s.audit.reports.map(r=>`${ISSUES.find(i=>i.id===r.issue).title} · 复现于候选 v${r.version}\n步骤：${r.path.map(auditStep).join(' → ')}\n原稿：${r.before}\n预期：${r.expected}\n实际：${r.after}\n修复：${has(s.audit.fixedIssues,r.issue)?'已修复':'尚未进行'}；当前候选 v${s.audit.version} 复测：${has(s.audit.retested,r.issue)?'通过（已按原入口操作）':notYet}`).join('\n\n'):`缺陷复现与报告：${notYet}。`;
  const release=[`上线记录 · 记录人：${name}`,`候选版本：v${s.audit.version}。`,audit,s.release.ending||`发布决定：${notYet}。`,sentence(`验证计划：${s.release.details?s.release.details.followUp.join('\n'):notYet}`),s.experiment.runs.length?'入口结果来源：剧本用户演练，真实效果尚未进行上线观察。':`入口效果验证：${notYet}。`].join('\n\n');
  return [{id:'D01',title:'问题说明',body:problem},{id:'D02',title:'产品方案',body:proposal},{id:'D03',title:'上线记录',body:release}].map(doc=>({...doc,body:doc.body+(s.notes[doc.id]?`\n\n个人附注：\n${s.notes[doc.id]}`:'')}));
}
