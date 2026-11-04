/* All people and behaviour below are reproducible teaching simulations. */
export const NEWS_CASE_ID='ai-news-assistant';
export const NEWS_STAGES=[
 {id:'intro',title:'团队入场',day:1,mentor:'先认识你要负责的产品。我们服务关注 AI 的大学生与产品新人：他们需要可靠出处，也希望少花时间重复检索。你负责判断应该改什么、怎样验证；研发负责调度代码。两周内先验证一个小范围方案，结果先保存在站内。'},
 {id:'trial',title:'亲自试用',day:1,mentor:'先做一次用户。读一条资讯的原文，再按主题问一个问题。记录你实际遇到的成本：找消息、判断出处、反复输入，还是过一会儿找不到结果？'},
 {id:'research',title:'数据与访谈',day:2,mentor:'早上访问多，说明阅读时段；是否愿意被通知，还要看明确偏好。把事件、访谈、反例放在一起，写清适用人群、问题和还需要验证的假设。'},
 {id:'competition',title:'竞品观察',day:2,mentor:'不要只抄功能列表。沿着创建、确认、找回、暂停和出错五个动作观察，写下你亲眼看到的、仅文档说明的和还没核验的部分。'},
 {id:'decision',title:'比较方案',day:2,mentor:'我们还没有决定要做定时简报。请比较它与晨间专栏、收藏回看、普通提醒。你的选择应该解决一类人的问题，也需要接受放弃另一类价值的成本。'},
 {id:'prd',title:'逐步写 PRD',day:3,mentor:'把证据变成一份研发能讨论的需求。先写用户、问题和范围，再补流程、规则、异常、指标和验收；写到哪一步就保存到哪一步。'},
 {id:'review',title:'同事评审',day:3,mentor:'先让带教检验问题，再请研发检查边界、设计检查控制感。把你接受和拒绝的意见写回方案；同事会依据你的作品与真实操作回应。'},
 {id:'acceptance',title:'走查与复测',day:4,mentor:'你不用写代码。请用可运行产品测试表达不明、确认、重复创建、暂停、修改和错误恢复。写出复现步骤、预期与实测，区分阻塞问题和下一期改善。'},
 {id:'iteration',title:'二期管理设计',day:5,mentor:'看一期的任务卡够不够用，再比较结构化表单与管理列表。入口放哪里取决于频率和可发现性。用右侧 GUI 真正创建、编辑和管理一次，再解释二期取舍。'},
 {id:'portfolio',title:'作品与修订',day:5,mentor:'把研究、方案、PRD、评审和走查连接起来。作品反馈会列出已有依据和仍需验证的事项。你可以修改再评审，保存后刷新会恢复同一账户的进度。'}
];
export const NEWS_SOLUTIONS=[
 {id:'scheduled',title:'定时简报',benefit:'固定时间、主动整理，减少重复检索',cost:'需要明确同意、时间确认、可暂停和失败记录',metric:'确认创建率、成功执行率、阅读率与取消率'},
 {id:'morning',title:'晨间专栏',benefit:'用户主动来看，不增加通知',cost:'需要用户形成回访习惯，不能解决忘记来看的问题',metric:'专栏访问用户的次日/七日回访与来源点击'},
 {id:'bookmark',title:'收藏回看',benefit:'保留感兴趣的内容，适合不固定的阅读时间',cost:'不能主动发现新资讯，收藏后未必阅读',metric:'收藏用户中的七日回看率'},
 {id:'reminder',title:'普通提醒',benefit:'实现成本较小，提醒用户自行阅读',cost:'不能省掉检索与整理，仍可能造成打扰',metric:'明确同意用户中的提醒后阅读率、关闭率'}
];
export const NEWS_COMPETITORS=[
 {name:'ChatGPT Scheduled Tasks',url:'https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt',source:'官方帮助，2026-10-14核对',observation:'自然语言提出任务，确认卡说明设置；可编辑、暂停、删除。任务集中管理。',status:'官方文档及已登录创建面板已核验；香港时间字段、每天/工作日/每周/每月/自定义已观察；未创建任务，管理/结果仍据文档'},
 {name:'腾讯 WorkBuddy（Workbody 的候选对应）',url:'https://www.codebuddy.cn/docs/workbuddymini/features/Auto',source:'腾讯官方文档，2026-10-14核对',observation:'小程序官方说明提供自然语言与GUI任务创建、测试运行、暂停、编辑和删除；项目端也可在配置里添加。',status:'官方公开页已观察；任务界面尚未登录实测；尚未唯一确定为口述原指产品'},
 {name:'Perplexity Scheduled Tasks in Computer',url:'https://www.perplexity.ai/help-center/en/articles/11521526-perplexity-tasks',source:'官方帮助，2026-10-14核对',observation:'自然语言提出时间表，用户确认后在 Automations 管理；支持立即运行、暂停、编辑和删除。',status:'文档及Automations公开界面已核验；创建时要求登录，创建/执行/管理尚未实测；旧Tasks已被替换'}
];
export const NEWS_DOCS={research:'问题与证据',competition:'竞品观察表',decision:'方案取舍',prd:'需求文档 PRD',review:'评审与修订',acceptance:'走查与发布条件',iteration:'二期管理方案',retro:'作品复盘'};
export const NEWS_PRD_SECTIONS=[
 ['背景与证据','服务谁？哪条事件或访谈支持问题？哪条反例改变适用范围？'],
 ['目标与非目标','本期改变哪项指标？明确分母与时间范围；哪些人/渠道暂不覆盖？'],
 ['范围与流程','入口→表达/表单→预览→确认→任务卡→站内结果；你的替代方案怎样走？'],
 ['规则与异常','时区、频率、时间含糊、重复创建、取消、暂停、失败、资讯不足、错过执行。'],
 ['埋点与验收','区分试运行与真实到点运行；列触发、结果、失败和阅读事件，写可复现验收。']
];
function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
export function createTeachingDataset(seed=16014){
 const rand=random(seed),users=[],events=[];
 for(let i=0;i<120;i++)users.push({id:`u${String(i+1).padStart(3,'0')}`,cohort:i<48?'固定晨读':i<84?'不定时阅读':'晚间阅读',notificationPreference:i<40?'yes':i<84?'conditional':'no'});
 const add=(user,day,type,hour,extra={})=>{const minute=Math.floor(rand()*60);events.push({id:`e${events.length+1}`,userId:user.id,type,localHour:hour,at:new Date(Date.UTC(2026,8,day+14,hour-8,minute)).toISOString(),...extra});};
 for(let day=0;day<14;day++)for(const user of users){
  if(rand()<(user.cohort==='固定晨读'?.87:.55)){
   const hour=user.cohort==='固定晨读'?(rand()<.85?8:12):user.cohort==='晚间阅读'?20:Math.floor(rand()*12)+9;
   add(user,day,'visit',hour);add(user,day,'item_open',hour,{itemId:`sample-${day%5+1}`});
   if(rand()<.66){add(user,day,'search',hour,{query:'AI产品新闻'});if(user.cohort==='固定晨读'&&rand()<.72)add(user,day,'brief_request',hour,{query:'AI产品新闻'});}
   if(rand()<.23)add(user,day,'missed_item',hour,{reason:'上次看到的消息找不到'});
  }
 }
 return {label:'教学模拟；不是线上用户数据',seed,period:{start:'2026-09-14',end:'2026-09-27',days:14,timezone:'Asia/Hong_Kong'},users,events,interviews:[
  {id:'I01',userId:'u008',preference:'yes',quote:'上课前都会搜一次。希望八点整理好放在站内，我来看就行。',signal:'重复手动检索与明确需求'},
  {id:'I02',userId:'u049',preference:'conditional',quote:'有重要发布才看，别每天给我发通知。能选主题、暂停，我才试。',signal:'条件同意，不支持默认开启'},
  {id:'I03',userId:'u101',preference:'no',quote:'我晚上读，不想被提醒。昨天看中的文章能收藏回来就好。',signal:'不愿通知；收藏替代方案'},
  {id:'I04',userId:'u018',preference:'yes',quote:'有摘要也要给原文。不足三条不要用旧消息凑数量。',signal:'来源与资讯不足规则'},
  {id:'I05',userId:'u080',preference:'conditional',quote:'我去不同地方上课。八点到底按哪个时区？先告诉我再确认。',signal:'时间语义和确认'},
  {id:'I06',userId:'u112',preference:'no',quote:'我只偶尔看看工具更新，固定一个晨间页面也可以，不需要主动推给我。',signal:'主动回访替代方案'}
 ]};
}
export function summarizeTeachingData(data){
 const visits=data.events.filter(e=>e.type==='visit');const ratio=(numerator,denominator)=>({numerator,denominator,rate:denominator?numerator/denominator:0});
 const counts=new Map();for(const e of data.events.filter(e=>e.type==='brief_request'))counts.set(e.userId,(counts.get(e.userId)||0)+1);
 return {period:data.period,sample:data.users.length,visits:{numerator:visits.length,denominator:visits.length},morning:ratio(visits.filter(e=>e.localHour>=7&&e.localHour<9).length,visits.length),repeat:ratio([...counts.values()].filter(n=>n>=3).length,data.users.length),missed:ratio(new Set(data.events.filter(e=>e.type==='missed_item').map(e=>e.userId)).size,data.users.length),notification:ratio(data.users.filter(u=>u.notificationPreference==='yes').length,data.users.length),conditional:ratio(data.users.filter(u=>u.notificationPreference==='conditional').length,data.users.length),refused:ratio(data.users.filter(u=>u.notificationPreference==='no').length,data.users.length)};
}
export function teachingEventsCSV(data=createTeachingDataset()){
 const fields=['id','userId','type','localHour','at','query','itemId','reason'];const csv=v=>`"${String(v??'').replaceAll('"','""')}"`;
 return fields.join(',')+'\n'+data.events.map(e=>fields.map(f=>csv(e[f])).join(',')).join('\n');
}
