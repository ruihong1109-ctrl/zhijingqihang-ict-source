import {cost,repairedCost} from './engine.js';

export const openingBeats=[
 {scene:'office',time:'周一 08:50 · 同频办公室',title:'你推开了第一天的门。',role:null,text:'今天，你是同频产品组的新同事。桌上有一份客户反馈，周五之前，你要推动一个小需求落地。',cue:'你的身份：产品经理',duration:6000},
 {scene:'office',time:'周一 09:00 · 你的工位',title:'“欢迎。先别急着画界面。”',role:'boss',text:'我是林岚，负责产品。客户说想要一个日历。但我们先弄清楚：他们真正被哪一步卡住了？',cue:'林岚关心：你解决的到底是谁的问题',duration:5500},
 {scene:'office',time:'周一 09:05 · 一通客户电话之后',title:'“客户等着约时间，人却找不到空档。”',role:'design',text:'我是许知，负责设计。拾光的协调者一边接电话，一边翻日程列表。她需要快速找到能约的日期。资料里还有另外两种诉求。',cue:'许知关心：用户做了什么，又看见了什么',duration:6500},
 {scene:'meeting',time:'周一 09:10 · 小会议室',title:'“只有三天。还得留时间修问题。”',role:'eng',text:'我是陈屿，负责研发。现有日程数据能复用，但本期只有 3 个研发日。周五 18 点要交付；做什么、先舍弃什么，需要你来定。',cue:'陈屿关心：范围、边界和交付时间',duration:6500},
 {scene:'office',time:'周一 09:12 · 项目开始',title:'“第一步，去听听客户怎么说。”',role:'boss',text:'先读客户反馈，再亲手试一下现有产品。写下你的问题判断，我们再一起讨论。你随时可以找我们聊，卡住了就看“下一步”。',cue:'你的任务：找线索 → 写需求 → 主持评审 → 研发同步 → 走查 → 决定发布',duration:0}
];

export const chapters=[
 {scene:'office',role:'boss',location:'你的工位',title:'客户要一个日历。你先找线索。',quote:'“先了解客户的那通电话，再决定我们要做什么。”'},
 {scene:'office',role:'design',location:'项目工作台',title:'让你的判断，成为一份需求。',quote:'“不用写得很长。告诉我们用户做什么、之后应该看见什么。”'},
 {scene:'meeting',role:'boss',location:'需求评审室',title:'人都到齐了。会议由你主持。',quote:'“我们会追问，你也可以提问。最后，请把共同的决定记下来。”'},
 {scene:'office',role:'eng',location:'研发工位',title:'陈屿来找你。实现里还有几个问号。',quote:'“文档没有写完所有细节。开工之后，我们还需要继续对齐。”'},
 {scene:'meeting',role:'eng',location:'测试环境',title:'版本交到你手上。现在由你把关。',quote:'“别只看页面有没有。点进去、核对日期，修完再检查一次。”'},
 {scene:'office',role:'design',location:'周五的办公室',title:'第一周结束。你留下了什么？',quote:'“回看你作出的选择。也问问自己：这个过程里，哪一刻最投入？”'}
];

export function shouldShowIntro(s){return !s.introSeen&&s.stage===0&&s.unlocked===0&&s.read.length===0&&!s.insight&&!s.sample;}
const guide=(role,title,body,label,action,target,day)=>({role,title,body,label,action,target,day});
export function nextAction(s,{loadFailed=false,meetingBusy=false,developmentBusy=false}={}){
 if(s.stage===0){
  if(!s.read.includes('feedback'))return guide('boss','先听客户怎么说','打开三条客户反馈。试着找到：谁在什么情况下，被哪一步卡住了？','打开客户反馈','doc','feedback');
  if(!s.read.includes('old'))return guide('design','亲手试一下现有产品','想象你正在接客户电话。用旧版列表找出 12—23 日里一个空闲日期。','试用现有产品','doc','old');
  if(s.insight.trim().length<8)return guide('boss','写下你的第一个判断','不用急着提方案。按“谁／在什么场景／遇到什么障碍”写一句话。','去写工作笔记','focus','#insight');
  return guide('boss','你已经找到一个切入口','把这个问题交给下一阶段。接下来，你决定这期做哪些功能、怎样验收。','开始整理需求','to-definition');
 }
 if(s.stage===1){
  if(s.meetingStarted||s.meetingDone)return guide('boss','这份需求已进入评审','继续查看评审记录。如果要改变范围，先点击“重新调整需求”。','回到评审室','goto',2);
  const fields=[['problem',8,'说清要解决的问题','给许知一个具体的用户场景，不要只写“做个日历”。'],['goal',6,'你怎样知道它有改善？','写一个可以检验的目标，例如用同一份日程，30 秒内找到空闲日期。'],['rationale',8,'给这个范围一个理由','挑出这期必须解决的事，也说明其他诉求为什么先放下。'],['acceptance',8,'给研发一份能照着检查的约定','写出操作和预期，例如点击 15 日，应显示当天两场安排。']];
  const missing=fields.find(([f,n])=>s.brief[f].trim().length<n);
  if(missing)return guide('design',missing[2],missing[3],'去写这一项','focus',`[data-field="${missing[0]}"]`);
  if(cost(s)>3)return guide('eng','范围已经超出三天','先减少本期功能，再进入评审。别忘记，验收修复也需要时间。','调整功能范围','focus','[data-feature="span"]');
  return guide('boss','带着你的方案，来开一次评审','先介绍问题、目标和本期范围。设计和研发会根据你的选择追问。','进入需求评审','to-meeting');
 }
 if(s.stage===2){
  if(s.meetingDone)return guide('eng','需求已定，研发还有细节想确认','陈屿开始接接口了。他会主动找你确认实现边界，接下来回应他的消息。','去和研发对齐','to-development');
  if(meetingBusy)return guide('boss','听听同事怎样回应','先看清对方提出的限制，再决定怎样回答。','同事正在回应','waiting');
  if(s.meeting.filter(m=>m.role==='user').length<2){
   const last=[...s.meeting].reverse().find(m=>m.role!=='user');
   const started=s.meeting.some(m=>m.role==='user');
   return guide(last?.role||'boss',started?'接住同事的追问':'先用自己的话介绍方案',started&&last?last.text.split(/[。！？]/)[0].slice(0,64)+'。完整消息在下方评审记录，读完再回应。':'说说你发现了什么、本期怎么解决、为什么这么选。至少完成两轮讨论。','去发言','focus','#meeting-input');
  }
  if(s.notes.trim().length<8)return guide('boss','把讨论变成明确的决定','记下本期做什么、暂缓什么、验收什么。若还有疑问，可以继续自由发言。','写下会议决定','focus','#meeting-notes');
  return guide('eng','评审决定已留下，研发开始动手','结束评审后，陈屿会主动提出实现中的细节。需求确认之后，协作还会继续。','结束评审，进入研发同步','to-development');
 }
 if(s.stage===3){
  if(developmentBusy)return guide('eng','听听研发怎样回应','等待陈屿回应这一轮讨论，再确认共同的实现约定。','陈屿正在回应','waiting');
  if(s.developmentDone)return guide('eng','实现约定已确认，测试版本就绪','带着刚才留下的约定去检查，确认真正做出来的行为和讨论一致。','进入交付走查','to-audit');
  if(s.development.filter(m=>m.role==='user').length<2){return guide('eng','回应研发的实现疑问','陈屿的消息在下方讨论区。先读他的疑问，再说明你希望系统怎样表现；也可以反问。','回应陈屿','focus','#development-input');}
  if(s.developmentNotes.trim().length<8)return guide('eng','把口头对齐变成实现约定','记下确认的行为、保留的范围与未解决的限制。之后可以拿它对照交付。','写下实现约定','focus','#development-notes');
  return guide('eng','约定已记下，可以检查版本了','研发按已确认范围交付。你将操作版本，找出讨论和实际行为之间的差别。','确认约定，进入走查','to-audit');
 }
 if(s.stage===4){
  if(loadFailed)return guide('eng','先恢复数据，再继续检查','刚才模拟了请求失败。空白并不能证明这天没有安排，恢复后再作判断。','恢复测试数据','restore-data');
  const dates={jump:15,span:19,cancel:20};
  const recheck=s.issues.find(x=>x.fixed&&x.bugId&&!(s.verifiedBugIds||[]).includes(x.bugId));
  if(recheck)return guide('eng','修好了，但还需要你复验',`回到 ${dates[recheck.bugId]} 日，核对修复后的实际结果。复验完成后才能继续发布。`,'检查修复后的 '+dates[recheck.bugId]+' 日','inspect',null,dates[recheck.bugId]);
  if(s.checks.length<2)return guide('eng','先操作交付版本','点开日期，核对详情与原始资料。重点看看 15 日和工作坊的第二天。','检查 '+(s.checks.includes(15)?19:15)+' 日','inspect',null,s.checks.includes(15)?19:15);
  if(!s.issues.length)return guide('eng','把观察变成一条走查问题','写清点击了哪里、实际看见什么、原本应该怎样。研发会给你估算。','登记走查问题','focus','#issue-input');
  const pending=s.issues.find(x=>!x.fixed&&!x.deferred);
  if(pending&&!pending.bugId)return guide('eng','这条观察还需要进一步确认','研发尚未定位原因。补充影响与预期，记录后续安排，暂时不计入已修复项。','查看处理选项','focus',`[data-issue="${pending.id}"]`);
  if(pending)return guide('eng','决定这条问题怎样处理',`${pending.title}。确认修复，或者写明延期原因。决定之前可以先和我聊聊影响。`,'查看处理选项','focus',`[data-issue="${pending.id}"]`);
  return guide('boss',cost(s)+repairedCost(s)>3?'工期超出了，作出明确的发布决定':'再看一眼验收约定，作出发布决定','核对跨天和已取消事件，确认有没有漏项。对剩余风险和工期作出发布或延期决定，复盘会给你反馈。','决定怎样发布','release-dialog');
 }
 return guide('design','留下一份属于你的项目记录','记录你喜欢的环节，再保存需求、会议和走查记录。下次体验可以对照看。','保存我的项目记录','export');
}

export function chapterBeats(s,n){
 const c=chapters[n];
 const texts=[null,
 ['你带回了客户的一句话。接下来，它要变成大家都能理解、能照着做的需求。','先决定这期解决哪个问题，再选实现方式。三天里留多少时间给修复，也是一项产品决定。'],
 ['林岚合上笔记，许知打开设计稿，陈屿看了一眼排期。现在，大家等你介绍自己的方案。','没有标准台词。说清依据、目标和范围；同事会追问。最后，把共同决定写下来。'],
 ['陈屿在工位上抬头：“接口开始接了，有两个细节，文档里还没完全说明白。”','研发会先发来消息。你来澄清预期，确认边界，然后把约定留给后面的验收。'],
 ['陈屿把测试地址发给了你：“版本好了。之前说过的那些行为，麻烦你亲手核对一下。”','打开日期，比较实际与预期。发现问题就登记；修复后再回到原处检查。发布决定由你来作。'],
 ['周五的办公室安静下来。你第一次推动的小需求，已经留下了一串具体的决定。','我们一起回看：你怎样找问题、取舍、协作和把关。再问问自己，哪一段经历让你想继续做下去？']];
 const labels=['','打开我的需求单','进入需求评审室','回应研发消息','打开测试版本','进入我的复盘'];
 return texts[n].map((text,i)=>({scene:c.scene,time:['','周一 10:30 · 项目工作台','周二 14:00 · 需求评审室','周三 11:20 · 研发工位','周四 16:00 · 测试环境','周五 17:30 · 项目复盘'][n],role:i?c.role:null,title:i?c.title:['','你的判断，开始成为一个方案。','会议由你主持。','一条来自研发的新消息。','这一次，交付由你把关。','你的第一段前传，有了结尾。'][n],text,cue:i?c.quote:'故事继续，工作也继续。',duration:0,finishLabel:labels[n]}));
}
