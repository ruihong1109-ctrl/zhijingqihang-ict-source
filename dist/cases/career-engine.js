import { getCase } from '../careers.js';

const clone=value=>JSON.parse(JSON.stringify(value));
const timestamp=()=>new Date().toISOString();
const isMap=value=>value&&typeof value==='object'&&!Array.isArray(value);
const strings=value=>Array.isArray(value)&&value.every(item=>typeof item==='string');
function restoreToolInput(value,defaults) {
  if(Array.isArray(defaults))return Array.isArray(value)?value.filter(item=>typeof item==='string'):clone(defaults);
  if(isMap(defaults))return Object.fromEntries(Object.entries(defaults).map(([key,fallback])=>[key,restoreToolInput(isMap(value)?value[key]:undefined,fallback)]));
  return typeof value===typeof defaults||(typeof defaults==='number'&&typeof value==='string')?value:defaults;
}
function readableCheck(check,kind) {
  if(!isMap(check)||typeof check.ok!=='boolean'||!strings(check.issues)||!isMap(check.result))return false;
  const arrays=({design:['steps','states'],dev:['tests'],ops:['queue'],hr:['notice'],brand:['urls'],pm:[]})[kind];
  return arrays.every(key=>Array.isArray(check.result[key])&&check.result[key].every(item=>['states','notice'].includes(key)?typeof item==='string':isMap(item)));
}
export const CAREER_TEMPLATES = {
  metric:{title:'数据口径与业务分析',labels:['指标与目标','数据与计算','判断与建议','风险与验证']},
  interview:{title:'客户访谈与需求纪要',labels:['对象与目标','事实与原话','问题与假设','后续跟进']},
  prd:{title:'产品需求与范围说明',labels:['背景与目标','方案与范围','流程与异常','验收与风险']},
  design:{title:'用户体验与交互设计记录',labels:['用户与卡点','方案与原则','关键状态','走查与交付']},
  bug:{title:'研发缺陷单与修复方案',labels:['环境与现象','复现与日志','修复与边界','回归与回滚']},
  operations:{title:'客户运营跟进与风险处置',labels:['客户现状','诉求与影响','执行与负责人','指标与复核']},
  hr:{title:'招聘与人才评估记录',labels:['岗位标准','事实与判断','协作与进度','公平隐私与复核']},
  marketing:{title:'市场活动工作方案',labels:['受众与目标','渠道与主张','计划与依赖','归因与预算']},
  summary:{title:'阶段复盘与交付汇报',labels:['目标与范围','事实与完成','取舍与遗留','下一步验证']},
};
export const FIELD_IDS=['goal','evidence','action','verification'];
export const OPERATION_DEFAULTS={
  pm:{numerator:118,denominator:240,unit:'企业'},
  design:{order:['confirm','role','scope','preview']},
  dev:{condition:"user.permissions.includes('create')"},
  ops:{groups:{a:'',b:'',c:''},plans:{activation:{owner:'',action:'',day:2},escalation:{owner:'',action:'',day:1},renewal:{owner:'',action:'',day:3}}},
  hr:{selected:[],slot:'',reason:''},
  brand:{budget:{media:30000,search:40000,email:10000},utm:{media:'',search:'',email:''},campaign:'flowdesk-pilot',headline:''},
};
export const OPERATION_MATERIALS={
  pm:'CRM近30天有240家试用企业，101家首次建单；事件表是118次，含重复事件。计算按企业ID去重的首次建单率。',
  design:'管理员先选择角色，再确定权限范围，预览受影响的成员，最后确认。删除或扩大权限需要确认，普通保存不增加无关弹窗。',
  dev:'旧代码在user或permissions缺失时白屏。只有active为true且permissions包含create的用户才可建单。运行5个真实条件用例，不在生产环境执行。',
  ops:'A客户首次开通未建单，需要培训；B客户权限故障影响多店，需要研发升级；C客户临近续约，需要商务与价值复盘。升级1天内更新，其他跟进不超过7天。',
  hr:'岗位必须有客户问题记录与表格分析证据。A：记录12条客户问题并分析响应时间，周四14点有空；B：知名院校，未提供岗位任务实例；C：有同类证据，需补核实本人动作，周四14点有空。面试官周四14点有空；周三10点业务出差。',
  brand:'预算上限80000元，行业媒体、搜索和定向邮件按同一活动配置不同utm_source，带utm_medium、utm_campaign与campaign_id。目标为跨门店工单追踪的有效企业咨询，不能承诺未经验证的50%成本节省。',
};
export function initializeCareerRun(run) {
  const c=getCase(run.caseId);
  if(!c?.tasks) throw new Error('该案例使用校园助手任务图，或案例不存在。');
  if(!isMap(run.careerData))run.careerData={};
  const d=run.careerData;
  if(!isMap(d.recovery))d.recovery=d.recovery==null?{}:{original:clone(d.recovery)};
  const recover=(key,value)=>{if(!(key in d.recovery)&&value!==undefined)d.recovery[key]=clone(value);d.completedAt=null;};
  for(const key of ['sceneCursor','decisions','operations','documents'])if(!isMap(d[key])) {
    if(d[key]!=null)recover(key,d[key]);d[key]={};
  }
  for(const key of ['records','events','seenEventIds','arrived','assistanceUsed'])if(!Array.isArray(d[key])){if(d[key]!=null)recover(key,d[key]);d[key]=[];}
  for(const key of ['records','events','assistanceUsed'])if(d[key].some(item=>!isMap(item))){recover(key,d[key]);d[key]=d[key].filter(isMap);}
  d.arrived=d.arrived.filter(id=>c.tasks.some(t=>t.id===id));
  let cursor=c.tasks.findIndex(t=>t.id===run.currentTaskId);
  if(cursor<0){
    const valid=Number.isInteger(d.cursor)&&d.cursor>=0&&d.cursor<c.tasks.length;
    if(!valid&&d.cursor!=null){d.recovery=d.recovery||{};d.recovery.cursor=d.cursor;}
    cursor=valid?d.cursor:0;
  }
  d.cursor=cursor;run.currentTaskId=c.tasks[cursor].id;
  if(!d.arrived.includes(run.currentTaskId))d.arrived.push(run.currentTaskId);
  d.version=9;d.caseVersion=c.version;d.handoff=typeof d.handoff==='string'?d.handoff:'';d.completedAt=d.completedAt||null;
  for(const [id,doc] of Object.entries(d.documents)) {
    if(!isMap(doc)){recover('document-'+id,doc);delete d.documents[id];continue;}
    if(!isMap(doc.fields)||!strings(doc.citationIds)||!Array.isArray(doc.history)||!Number.isInteger(doc.revision)){
      recover('document-'+id,doc);doc.status='draft';doc.submittedRevision=null;doc.reviewedRevision=null;
      if(!isMap(doc.fields))doc.fields={};
      if(!strings(doc.citationIds))doc.citationIds=Array.isArray(doc.citationIds)?doc.citationIds.filter(v=>typeof v==='string'):[];
      if(!Array.isArray(doc.history))doc.history=[];
      if(!Number.isInteger(doc.revision))doc.revision=0;
    }
  }
  for(const [id,decision] of Object.entries(d.decisions)) {
    if(!isMap(decision)){recover('decision-'+id,decision);delete d.decisions[id];continue;}
    if(!strings(decision.citationIds)||typeof decision.reason!=='string'||typeof decision.choiceId!=='string'){
      recover('decision-'+id,decision);
      decision.citationIds=Array.isArray(decision.citationIds)?decision.citationIds.filter(v=>typeof v==='string'):[];
      decision.reason=typeof decision.reason==='string'?decision.reason:'';
      decision.choiceId=typeof decision.choiceId==='string'?decision.choiceId:'';
      decision.accepted=false;
    }
  }
  for(const [id,op] of Object.entries(d.operations)){
    const kind=c.tasks.find(task=>task.id===id)?.operationKind;
    if(!isMap(op)||!kind){recover('operation-'+id,op);delete d.operations[id];continue;}
    const restored=restoreToolInput(op.input,OPERATION_DEFAULTS[kind]);
    if(JSON.stringify(restored)!==JSON.stringify(op.input)||!Number.isInteger(op.revision)||(op.check!=null&&!readableCheck(op.check,kind))){
      recover('operation-'+id,op);op.input=restored;op.check=null;op.checkedRevision=null;
      if(!Number.isInteger(op.revision))op.revision=0;
    }
    if(!Array.isArray(op.history))op.history=[];
  }
  return d;
}
export function getCareerTask(run) {
  const c=getCase(run.caseId);return c?.tasks?.find(t=>t.id===run.currentTaskId)||null;
}
function grams(text) {
  const value=String(text||'');const tokens=value.match(/[A-Za-z][A-Za-z0-9_-]+|\d+(?:\.\d+)?/g)||[];
  for(const segment of value.match(/[\u4e00-\u9fff]+/g)||[])for(let i=0;i<segment.length-1;i++)tokens.push(segment.slice(i,i+2));
  return new Set(tokens.filter(s=>!['材料','当前','本次','工作','进行','需要','可以'].includes(s)));
}
function relevant(text,materials) {
  const a=grams(text),b=grams(materials.map(m=>m.text).join(' '));
  return [...a].filter(s=>b.has(s)).length>=2;
}
function contradictory(text) {
  const value=String(text||'');
  for(const match of value.matchAll(/完全不看|不核对材料|不用核对|不需验证|无需验证|直接全量上线|直接上线|先发布.{0,8}补授权|已确定收入增长|已经完全没有.{0,8}风险/g)){
    const before=value.slice(Math.max(0,match.index-8),match.index);
    if(!/(?:不能|不应该?|不可以|禁止|避免|不要|不得|不会|不准备|不打算)\s*$/.test(before))return true;
  }
  return false;
}
function knownMaterials(run) {
  const d=initializeCareerRun(run),c=getCase(run.caseId);
  return c.tasks.filter(t=>d.arrived.includes(t.id)).flatMap(t=>t.materials);
}
function checkDecision(run,task,decision) {
  const issues=[];const choice=task.choices.find(c=>c.id===decision?.choiceId);
  const citations=task.materials.filter(m=>decision?.citationIds?.includes(m.id));
  if(!choice)issues.push('先选择你准备采取的做法。');
  if(!citations.length)issues.push('引用当前任务的一条材料，说明依据。');
  if(!relevant(decision?.reason,citations))issues.push('请说明引用材料中的对象或现象，例如客户角色、权限卡点、数据口径，并解释你下一步会怎么处理；可以用自己的话。');
  if(contradictory(decision?.reason||''))issues.push('你的文字与核对证据、控制风险的决定矛盾，请澄清实际准备做什么。');
  if(choice&&!choice.viable)issues.push(choice.consequence+' 请按材料补救：重新调整做法，保留这次尝试记录。');
  return {issues,choice};
}
function result(ok,issues,value) {return {ok,issues,result:value};}
export function evaluateOperation(kind,input={}) {
  const issues=[];
  if(kind==='pm') {
    if(Number(input.numerator)!==101||Number(input.denominator)!==240||input.unit!=='企业')issues.push('分子是101家去重企业，分母是240家试用企业；118次是事件次数。');
    return result(!issues.length,issues,{numerator:Number(input.numerator),denominator:Number(input.denominator),rate:Number(input.numerator)/Number(input.denominator)*100,unit:input.unit});
  }
  if(kind==='design') {
    const order=input.order||[];
    if(order.join(',')!=='role,scope,preview,confirm')issues.push('先选择角色和范围，预览影响，再确认；避免未看影响就提交。');
    return result(!issues.length,issues,{steps:order.map((id,i)=>({id,index:i+1,label:({role:'选择角色',scope:'设置权限范围',preview:'预览受影响成员',confirm:'确认并保存'})[id]||'未知步骤'})),states:['加载中保留输入','无权限明确提示','保存失败可重试'],previewed:true});
  }
  if(kind==='dev') {
    const condition=String(input.condition||'').replace(/\s+/g,'');
    const permission="user?.permissions?.includes('create')",active='user.active===true';
    let fn;
    if(condition===permission+'&&'+active||condition==='user?.active===true&&'+permission||condition==='user&&user.active===true&&Array.isArray(user.permissions)&&user.permissions.includes(\'create\')') {
      fn=user=>Boolean(user&&user.active===true&&Array.isArray(user.permissions)&&user.permissions.includes('create'));
    } else if(condition==="user.permissions.includes('create')") fn=user=>user.permissions.includes('create');
    else if(condition===permission) fn=user=>Boolean(user?.permissions?.includes('create'));
    else issues.push('请修改这段条件：空值需安全返回false，且同时检查active和create权限。支持题面中的可选链或显式空值/数组守卫写法。');
    const fixtures=[['用户缺失',null,false],['权限缺失',{active:true},false],['无创建权限',{active:true,permissions:['read']},false],['账户已停用',{active:false,permissions:['create']},false],['有效创建权限',{active:true,permissions:['create']},true]];
    const tests=fixtures.map(([name,user,expected])=>{let actual,error;try{actual=fn?Boolean(fn(user)):null;}catch(e){error=e.message;}return {name,input:user,expected,actual,error,passed:!error&&actual===expected};});
    tests.filter(t=>!t.passed).forEach(t=>issues.push(t.name+'：'+(t.error||`预期${t.expected}，实际${t.actual}`)));
    return result(!issues.length,issues,{condition:input.condition,tests});
  }
  if(kind==='ops') {
    const groups=input.groups||{},plans=input.plans||{};
    const expected={a:'activation',b:'escalation',c:'renewal'};
    Object.entries(expected).forEach(([id,value])=>{if(groups[id]!==value)issues.push(`${id.toUpperCase()}客户需按${({activation:'未激活',escalation:'故障升级',renewal:'续约'})[value]}跟进。`);});
    const rules={activation:/培训|演示|建单/,escalation:/升级|排查|故障/,renewal:/复盘|续约|价值/};
    Object.entries(rules).forEach(([id,re])=>{const p=plans[id]||{};if(!String(p.owner||'').trim()||!re.test(p.action||'')||!Number.isInteger(Number(p.day))||Number(p.day)<1||Number(p.day)>(id==='escalation'?1:7))issues.push(`${({activation:'激活',escalation:'升级',renewal:'续约'})[id]}组请指定负责人、相关动作和${id==='escalation'?'1':'7'}天内更新时间。`);});
    return result(!issues.length,issues,{groups,plans,queue:Object.entries(groups).map(([id,group])=>({customer:id.toUpperCase(),group,...plans[group]}))});
  }
  if(kind==='hr') {
    const selected=input.selected||[];
    if(!selected.length||selected.includes('B')||selected.some(id=>!['A','C'].includes(id)))issues.push('按岗位任务证据筛选A或C；B的学校信息尚不能证明必要条件。');
    if(input.slot!=='thu-14')issues.push('周三10点业务出差；请选择候选人与面试官都有空的周四14点。');
    if(!/客户|问题记录/.test(input.reason||'')||!/表格|分析/.test(input.reason||'')||/名校|第一印象|家庭/.test(input.reason||''))issues.push('依据客户问题记录、表格分析与本人动作说明筛选理由。');
    return result(!issues.length,issues,{selected,slot:input.slot,reason:input.reason,notice:selected.map(id=>`候选人${id}：拟安排周四14点面试，供负责人确认；未承诺录用。`)});
  }
  if(kind==='brand') {
    const budget=input.budget||{},utm=input.utm||{},channels=['media','search','email'];
    const total=channels.reduce((sum,k)=>sum+Number(budget[k]),0);
    if(channels.some(k=>budget[k]===''||!Number.isFinite(Number(budget[k]))||Number(budget[k])<0||!Number.isInteger(Number(budget[k])))||!Number.isFinite(total)||total>80000||total<=0)issues.push('三项预算须为非负整数，合计不超过80000元，且至少安排一种渠道。');
    const sources=channels.map(k=>String(utm[k]||'').trim());
    if(sources.some(s=>!/^[-a-z0-9_]+$/.test(s))||new Set(sources).size!==3||!/^[-a-z0-9_]+$/.test(input.campaign||''))issues.push('使用小写字母/数字/短横线配置三个不同来源和同一活动名。');
    if(!/跨门店|工单/.test(input.headline||'')||!/演示|咨询|联系|预约/.test(input.headline||'')||/50%|第一|翻倍|保证/.test(input.headline||''))issues.push('主信息要说明工单场景和咨询动作；材料不支持成本或排名承诺。');
    const mediums={media:'referral',search:'cpc',email:'email'};
    const urls=channels.map((k,i)=>({channel:k,budget:Number(budget[k]),url:'https://flowdesk.example/demo?'+new URLSearchParams({utm_source:sources[i],utm_medium:mediums[k],utm_campaign:input.campaign||'',campaign_id:input.campaign||''}).toString()}));
    return result(!issues.length,issues,{total,balance:80000-total,headline:input.headline,urls,preview:{heading:input.headline,cta:'预约演示'}});
  }
  return result(false,['未知操作类型。'],{});
}
export function getCareerGate(run) {
  const d=initializeCareerRun(run),t=getCareerTask(run),missingItems=[];
  if(d.completedAt)return {canContinue:false,missingItems:[],blockingReasons:[],nextAction:'查看本次成果',targetId:'career-record'};
  const decision=d.decisions[t.id];
  if(!decision?.accepted)missingItems.push(...checkDecision(run,t,decision).issues);
  if(t.operationKind) {
    const op=d.operations[t.id];
    if(!op?.check?.ok||op.checkedRevision!==op.revision)missingItems.push('亲自运行当前版本的操作检查，修改后需要重新运行。');
  }
  if(t.documentRequired) {
    const doc=d.documents[t.templateId];
    if(!doc||doc.taskId!==t.id||doc.submittedRevision!==doc.revision||!reviewCareerDocument(run,t.templateId).ok)missingItems.push('提交当前任务的文档版本；材料引用和四项内容须对应本次工作。');
  }
  return {canContinue:missingItems.length===0,missingItems,blockingReasons:missingItems,nextAction:t.nextTaskId?'把结果交给同事':'确认完成本次体验',targetId:missingItems.some(s=>s.includes('运行'))?'career-operation':missingItems.some(s=>s.includes('文档'))?'career-document':'career-decision'};
}
export function getCareerGuidance(run) {
  const gate=getCareerGate(run),d=run.careerData,t=getCareerTask(run),op=d.operations[t.id];
  if(t.operationKind&&(!op?.check?.ok||op.checkedRevision!==op.revision))return {...gate,stage:'operation',showAdvance:false,targetId:'career-operation',nextAction:({pm:'核算这份口径',design:'运行流程预览',dev:'运行五个测试',ops:'检查跟进队列',hr:'检查筛选与面试安排',brand:'核算并预览渠道链接'})[t.operationKind],missingItems:op?.check&&op.checkedRevision===op.revision?op.check.issues:['先调整当前工具的输入，再运行检查。']};
  if(!d.decisions[t.id]?.accepted)return {...gate,stage:'decision',showAdvance:false,targetId:'career-decision',nextAction:'确认这次做法',missingItems:checkDecision(run,t,d.decisions[t.id]).issues};
  if(!gate.canContinue&&t.documentRequired){const doc=d.documents[t.templateId],review=reviewCareerDocument(run,t.templateId);return {...gate,stage:'document',showAdvance:false,targetId:'career-document',nextAction:'检查并提交当前版本',missingItems:doc?review.issues.length?review.issues:['请明确提交当前任务的文档版本。']:['写清本阶段的目标、事实、动作与验证，再提交当前版本。']};}
  return {...gate,stage:'handoff',showAdvance:gate.canContinue};
}
export function reviewCareerDocument(run,docId) {
  const d=initializeCareerRun(run),doc=d.documents[docId],issues=[];
  if(!CAREER_TEMPLATES[docId])return {ok:false,issues:['模板不存在。'],status:'draft',revision:0};
  if(!doc)return {ok:false,issues:['文档尚未填写。'],status:'draft',revision:0};
  const materials=knownMaterials(run).filter(m=>doc.citationIds.includes(m.id));
  const t=getCase(run.caseId).tasks.find(t=>t.id===doc.taskId);
  if(!materials.length||!materials.some(m=>t?.materials.some(tm=>tm.id===m.id)))issues.push('引用文档所对应任务的材料；其他案例或未来材料不能作为依据。');
  for(const [taskId,revision] of Object.entries(doc.operationRefs||{})){
    const op=d.operations[taskId];if(!op?.check?.ok||op.revision!==revision||op.checkedRevision!==op.revision)issues.push('文档引用的操作版本已修改，请重新运行该操作，再确认本版记录。');
  }
  for(const id of FIELD_IDS) {
    if(!relevant(doc.fields[id],materials))issues.push(CAREER_TEMPLATES[docId].labels[FIELD_IDS.indexOf(id)]+'：结合所引材料填写，指出具体问题、事实或动作。');
    if(contradictory(doc.fields[id]||''))issues.push('“'+doc.fields[id]+'”与材料或权限边界冲突，请修改。');
  }
  const nonempty=FIELD_IDS.map(id=>String(doc.fields[id]||'').trim());
  if(new Set(nonempty).size<4)issues.push('四项内容重复，请分别说明目标、事实、动作与验证。');
  if(!/复测|核对|验证|回归|确认|审批|测试|复核|观察/.test(doc.fields.verification||''))issues.push('写明怎样核对或复测，而非直接声称已通过。');
  if(run.careerId==='pm'&&/118\s*家|150\s*人|确定.{0,8}提升|显著提升/.test(nonempty.join(' ')))issues.push('企业数与事件次数需要分开；教学材料不足以证明确定因果。');
  return {ok:issues.length===0,issues,status:issues.length?'needs_revision':'rules_checked',revision:doc.revision,freeTextReview:'pending'};
}
function touch(run,d,event) {
  run.updatedAt=timestamp();d.events.push({type:event.type,id:event.id||event.eventId||null,taskId:run.currentTaskId,at:run.updatedAt});
  if(event.id||event.eventId)d.seenEventIds.push(event.id||event.eventId);
}
export function applyCareerEvent(run,event={}) {
  const d=initializeCareerRun(run),t=getCareerTask(run),eventId=event.id||event.eventId;
  if(eventId&&d.seenEventIds.includes(eventId))return {ok:true,changed:false};
  if((event.runId&&event.runId!==run.runId)||(event.taskId&&event.taskId!==t.id))return {ok:false,error:'过期事件已忽略，当前输入保留。'};
  let response={ok:true,changed:true};
  if(event.type==='scene-next'||event.type==='scene-back'||event.type==='scene-skip') {
    const prev=d.sceneCursor[t.id]||0;
    d.sceneCursor[t.id]=event.type==='scene-skip'?t.talk.length:Math.max(0,Math.min(t.talk.length,prev+(event.type==='scene-next'?1:-1)));
  } else if(event.type==='scene-replay') {
    d.sceneCursor[t.id]=0;
  } else if(event.type==='mentor-help') {
    d.assistanceUsed.push({taskId:t.id,level:event.level,at:timestamp()});
  } else if(event.type==='decision') {
    d.completedAt=null;
    const decision={choiceId:event.choiceId,reason:String(event.reason||''),citationIds:clone(event.citationIds||[]),accepted:false};
    const {issues,choice}=checkDecision(run,t,decision);decision.accepted=issues.length===0;decision.at=timestamp();
    d.decisions[t.id]=decision;d.records.push({type:'decision-attempt',taskId:t.id,...clone(decision),feedback:issues.length?issues.join(' '):choice.consequence});
    if(decision.accepted) {d.handoff=choice.consequence;response.reply=`材料已对应到你的取舍：${decision.reason} ${choice.consequence}`;}
    else response={ok:false,changed:true,error:'需要补充当前决定',reply:issues.join(' ')};
  } else if(event.type==='decision-draft') {
    d.completedAt=null;
    const old=d.decisions[t.id]||{};
    d.decisions[t.id]={...old,...clone(event.input||{}),accepted:false};
  } else if(event.type==='operation-edit') {
    d.completedAt=null;
    if(!t.operationKind)return {ok:false,error:'当前任务没有该操作。'};
    const op=d.operations[t.id]||{revision:0,input:clone(OPERATION_DEFAULTS[t.operationKind]),history:[]};
    op.input=clone(event.input||{});op.revision++;op.checkedRevision=null;d.operations[t.id]=op;
    for(const doc of Object.values(d.documents))if(doc.operationRefs?.[t.id]!==undefined){
      if(doc.submittedRevision===doc.revision)doc.history.push(clone({...doc,history:undefined}));
      doc.status='stale';doc.reviewedRevision=null;doc.submittedRevision=null;
    }
  } else if(event.type==='operation-run') {
    if(!t.operationKind)return {ok:false,error:'当前任务没有该操作。'};
    const op=d.operations[t.id]||{revision:0,input:clone(OPERATION_DEFAULTS[t.operationKind]),history:[]};
    op.check=evaluateOperation(t.operationKind,op.input);op.checkedRevision=op.revision;
    op.history.push({revision:op.revision,input:clone(op.input),check:clone(op.check),at:timestamp()});d.operations[t.id]=op;
    response={ok:op.check.ok,changed:true,reply:op.check.ok?'本次操作已运行，结果记入工作记录。':op.check.issues.join(' ')};
  } else if(event.type==='document-edit') {
    d.completedAt=null;
    if(!CAREER_TEMPLATES[event.docId])return {ok:false,error:'模板不存在。'};
    const doc=d.documents[event.docId]||{id:event.docId,runId:run.runId,revision:0,fields:{},citationIds:[],history:[],submittedRevision:null};
    if(doc.submittedRevision===doc.revision)doc.history.push(clone({...doc,history:undefined}));
    doc.fields={...doc.fields,...clone(event.fields||{})};
    if(event.citationIds)doc.citationIds=clone(event.citationIds);
    doc.taskId=t.id;doc.revision++;doc.status='draft';doc.reviewedRevision=null;doc.submittedRevision=null;d.documents[event.docId]=doc;
    doc.operationRefs=Object.fromEntries(Object.entries(d.operations).map(([taskId,op])=>[taskId,op.revision]));
  } else if(event.type==='document-submit') {
    const review=reviewCareerDocument(run,event.docId),doc=d.documents[event.docId];
    if(!review.ok)response={ok:false,changed:true,reply:review.issues.join(' ')};
    else {doc.status='submitted';doc.reviewedRevision=doc.revision;doc.submittedRevision=doc.revision;doc.freeTextReview='pending';response.reply='事实规则检查通过，当前版本已提交。自由文字保留供进一步审阅。';}
  } else if(event.type==='advance') {
    const gate=getCareerGate(run);
    if(!gate.canContinue)return {ok:false,error:'当前工作尚未交付',reply:gate.missingItems.join(' '),gate};
    const already=d.records.some(r=>r.type==='task-completed'&&r.taskId===t.id);
    if(!already)d.records.push({type:'task-completed',taskId:t.id,decision:clone(d.decisions[t.id]),operation:t.operationKind?clone(d.operations[t.id]):null,document:t.documentRequired?clone(d.documents[t.templateId]):null,at:timestamp()});
    if(t.nextTaskId) {run.currentTaskId=t.nextTaskId;d.cursor=getCase(run.caseId).tasks.findIndex(t=>t.id===run.currentTaskId);if(!d.arrived.includes(run.currentTaskId))d.arrived.push(run.currentTaskId);}
    else d.completedAt=timestamp();
  } else if(event.type==='revisit') {
    if(!d.arrived.includes(event.targetId))return {ok:false,error:'该任务还未到达。'};
    run.currentTaskId=event.targetId;d.cursor=getCase(run.caseId).tasks.findIndex(t=>t.id===event.targetId);d.completedAt=null;
  } else return {ok:false,error:'未知职业事件。'};
  touch(run,d,event);return response;
}
export function exportCareerRecord(store,run) {
  const d=initializeCareerRun(run),c=getCase(run.caseId);
  return {format:'first-shift-career-v09',runId:run.runId,caseId:run.caseId,careerId:run.careerId,mode:run.mode||'learner',playerName:store.profile.name,productName:c.productName,teamName:c.teamName,caseVersion:c.version,source:'教学模拟',updatedAt:run.updatedAt,completedAt:d.completedAt,records:clone(d.records),documents:clone(d.documents),operations:clone(d.operations),decisions:clone(d.decisions),assistanceUsed:clone(d.assistanceUsed),events:clone(d.events),evidence:Object.fromEntries(knownMaterials(run).map(m=>[m.id,m.text])),recovery:clone(d.recovery||{}),freeTextReview:'pending'};
}
