// Scene templates contain no state transitions. The director resolves only this run's facts.
export const NARRATIVE_ASSETS = Object.freeze({
  BG01:{file:'bg-office-morning.webp',fallback:'assets/story/office.png'},
  BG02:{file:'bg-meeting-day.webp',fallback:'assets/story/meeting.png'},
  BG03:{file:'bg-reception-day.webp',fallback:'assets/story/office.png'},
  BG04:{file:'bg-corridor-day.webp',fallback:'assets/story/office.png'},
  BG05:{file:'bg-desk-day.webp',fallback:'assets/story/office.png'},
  BG06:{file:'bg-lounge-day.webp',fallback:'assets/story/meeting.png'},
  BG07:{file:'bg-office-evening.webp',fallback:'assets/story/office.png'},
  CH01:{file:'linlan-neutral.webp',fallback:'assets/story/boss.png'},
  CH02:{file:'xuzhi-neutral.webp',fallback:'assets/story/design.png'},
  CH03:{file:'chenyu-neutral.webp',fallback:'assets/story/eng.png'},
  CH04:{file:'linlan-listening.webp',fallback:'assets/story/boss.png'},
  CH05:{file:'linlan-serious.webp',fallback:'assets/story/boss.png'},
  CH06:{file:'xuzhi-thinking.webp',fallback:'assets/story/design.png'},
  CH07:{file:'xuzhi-explaining.webp',fallback:'assets/story/design.png'},
  CH08:{file:'chenyu-questioning.webp',fallback:'assets/story/eng.png'},
  CH09:{file:'chenyu-confirming.webp',fallback:'assets/story/eng.png'},
  CH10:{file:'student-xiaoyu.webp',fallback:null},
});
export const SCENE_CHARACTERS = Object.freeze({
  linlan:{name:'林岚',role:'带教 · 产品负责人',expressions:{neutral:'CH01',listening:'CH04',serious:'CH05'}},
  xuzhi:{name:'许知',role:'设计师',expressions:{neutral:'CH02',thinking:'CH06',explaining:'CH07'}},
  chenyu:{name:'陈屿',role:'研发工程师',expressions:{neutral:'CH03',questioning:'CH08',confirming:'CH09'}},
  xiaoyu:{name:'小宇',role:'受访同学',expressions:{neutral:'CH10'}},
  narrator:{name:'旁白',role:'工作现场',expressions:{}},
});
const beat=(speakerId,text,expression='neutral',prop=null,transition='dialogue')=>({speakerId,text,expression,prop,transition});
const scene=(id,title,place,time,backgroundAsset,presentCharacters,exitAction,summary,beats)=>({
  id,title,place,time,backgroundAsset,presentCharacters,exitAction,summary,beats,
  entryCondition:'由当前任务的 sceneIds 触发',resumePolicy:'manual-cursor-per-segment',
});

export const SCENES_V09 = Object.freeze({
  S01:scene('S01','你的第一天','公司入口 → 前台','第一天 · 08:55','BG04',[],
    '去领工牌','确定同事对你的称呼，领工牌后去见林岚。',[
      beat('narrator','玻璃门后已经有人开始工作。今天，你来 AI 产品组，参与校园助手的第一版。', 'neutral','door','arrival'),
      {...beat('narrator','先领一张工牌。同事该怎么称呼你？不用真名，写下你希望大家叫的名字就好。','neutral','badge','handoff'),backgroundAsset:'BG03'},
    ]),
  S02:scene('S02','林岚递来第一件事','AI 产品组 · 晨间办公室','第一天 · 09:00','BG01',['linlan'],
    '看看这份安排','核算 20 人、600 元、2 小时活动的三项费用。',[
      beat('linlan','{playerName}，早。我是林岚，今天我带你。先坐这里，桌上这份活动安排正好需要人看一遍。','neutral','badge','character-enter'),
      beat('linlan','二十个人，预算六百元，活动两小时。校园助手已经写了一版，我们先看看能不能拿去用。','listening','budget','handoff'),
      beat('linlan','先看费用，别急着读完整份方案。三行加起来是多少？如果超了，你可以直接修改，再核算。','listening','budget'),
    ]),
  S03:scene('S03','费用对上了吗？','你的工位 · 活动费用清单','第一天 · 09:03','BG05',['linlan'],
    '打开费用清单','修改费用后重新核算，保存有效的检查记录。',[
      beat('linlan',c=>c.budgetLine,'listening','budget'),
      beat('linlan',c=>c.budgetReady?'这次计算在六百元以内。把改了哪一项、为什么这样改记下来，接下来我们会用到这份检查。':'你想先调整哪一项？三项都可以改，改完再算一次。清单上的数字和你这次的计算要对得上。','listening','note','handoff'),
    ]),
  S04:scene('S04','刚才 AI 做了什么？','你的工位 · 检查便笺','第一天 · 09:08','BG05',['linlan'],
    '辨认刚才的几个部分','把模型、上下文、工具与结果检查对应到刚才的操作。',[
      beat('linlan','二十个人、六百元，是这次任务给它的信息。这些信息叫上下文，会影响它怎么安排活动。','listening','context'),
      beat('linlan','模型会组织方案，也会决定下一步要不要算一遍。刚才算费用的，就是工具。','neutral','model'),
      beat('linlan','算完还得看结果，超了就接着改。Agent 会把这些步骤接起来：读目标、用工具、看结果，再决定下一步。','listening','loop'),
    ]),
  S05:scene('S05','第一位用户来了','洽谈区 · 用户来访','第一天 · 10:00','BG06',['xiaoyu','linlan'],
    '问问安排要怎么用','沿用已知人数、预算、时长，补问使用者和执行方式。',[
      beat('xiaoyu','周末要办活动，但我连怎么分工都没想好。我想拿到一份安排，好跟同学一起把事情做起来。','neutral','interview','character-enter'),
      beat('linlan','人数、预算和时长我们已经有了。接下来听听，这份安排要交给谁，他们拿到以后要做什么。','listening','interview'),
      beat('xiaoyu','我会发给负责活动的几个同学。每个人知道自己什么时候做什么，费用也有个清楚的数，就好办多了。','neutral','note'),
    ]),
  S06:scene('S06','把第一版讲给同事听','讨论区 · 输出结构讨论','第一天 · 11:20','BG06',['xuzhi','chenyu'],
    '回复许知和陈屿','确认输出结构、缺输入的处理及预约付款权限。',[
      beat('xuzhi','他拿到安排后先看哪一块？流程、分工、费用都有了，我们还得让他一眼找到自己要做的事。','thinking','v1-preview','character-enter'),
      beat('xuzhi','你刚才试过的结果就放在这里。说说为什么这样排，我再看看手机上会不会挤在一起。','explaining','v1-preview'),
      beat('chenyu','预算没写怎么办？我们先补问哪些信息，还有预约和付款，到哪一步要停下来等人确认？','questioning','scope','character-enter'),
    ]),
  S07:scene('S07','候选版本交到你手里','你的工位 · 第一版验收','第一天 · 15:00','BG05',['chenyu'],
    '拿原材料试一遍','对照原材料找出错误，修复后按同一步骤复测。',[
      beat('chenyu',c=>`这版可以点了。${c.versionLabel}已经放到你工位，拿原材料试一遍，先核对结果里的每个具体信息。`,'confirming','candidate','handoff'),
      beat('chenyu','尤其看看公告里的日期。发现材料对不上的地方，把操作步骤、预期和实际结果记下来，我按记录处理。','neutral','test-note'),
      beat('chenyu','收到修复版以后，还要由你再试一次。这样我们才知道这次改动解决了哪一个问题。','confirming','test-note'),
    ]),
  S08:scene('S08','第一份交付归档','你的工位 · 傍晚','第一天 · 18:00','BG07',['linlan'],
    '查看第一版记录','查看便笺、约定和复测记录，之后可继续两周后的工作。',[
      beat('linlan',c=>c.v1Saved?'你的第一份交付收好了。便笺、同事约定和复测记录，都能从工位里再打开。':'先把这次的便笺、同事约定和复测记录收进工位。保存之后，下一次回来才能接着这版做。','neutral','folder','handoff'),
      beat('linlan','今天从一份活动安排开始，最后能拿着材料检查一个版本。先看看你留下的记录，想休息也可以下次继续。','listening','folder'),
    ]),
  S09:scene('S09','两周后，一条新消息','同一个工位 · 校园助手迭代','两周后 · 09:10','BG01',['linlan'],
    '试试新增能力','试用新能力，再看使用记录和用户反馈。',[
      beat('narrator','两周过去，第一版便笺还在工位文件夹里。校园助手现在也能做学习计划和公告整理了。','neutral','capabilities','time-card'),
      beat('linlan','有同学问：“原来它还能帮我做这个？”能力加上了，入口是不是让人看得懂，我们得亲自试试。','serious','user-message','character-enter'),
      beat('linlan','先点一次新任务，再看使用记录。我把提问条数和几份访谈都放好了，先看见问题，再讨论改法。','listening','evidence'),
    ]),
  S10:scene('S10','带着自己的方案来评审','会议室 · 入口方案评审','两周后 · 14:00','BG02',['linlan','xuzhi','chenyu'],
    '说明这次的取舍','用当前方案和 D01 依据，回应设计及研发的关键问题。',[
      beat('linlan',c=>`投屏上是你现在的方案“${c.previewTitle}”。${c.strategy?'这次选择'+c.strategyLabel+'，先把要解决的问题讲给大家听。':'入口方案还没有确认，先说说你想让用户从哪里开始。'}`,'listening','projection','scene-change'),
      beat('xuzhi',c=>c.strategy==='task-cards'?'卡片能把结果说明摆出来。我想看看手机上这三张怎么排，用户点之前能不能知道会拿到什么。':c.strategy==='persistent-examples'?'示例放在输入区旁边，界面会轻一些。用户写过字以后，怎么再找到示例？结果说明准备放在哪里？':'你还没有确认入口。我先听听用户会在哪看到它，点之前怎么知道自己能拿到什么。','thinking','projection','character-enter'),
      beat('chenyu',c=>c.dynamicSort?'如果加动态排序，排期是四点五个研发日，我们现在只有三日。这次裁掉哪一项，还是明确延期？':'入口与绑定一点五日，草稿保护零点五日，联调验收一日，正好三日。把本期范围和验收办法一起确认。','questioning','schedule','character-enter'),
    ]),
  S11:scene('S11','陈屿来确认一个边界','研发工位 · 已有草稿','两周后 · 次日 10:30','BG05',['chenyu'],
    '试试已有草稿的情况','确认已有内容的保护方式，并记录对应范围与排期。',[
      beat('chenyu',c=>c.draftProtection?`你已经约定${c.draftProtectionLabel}。我来确认实现细节：${c.draftProtection==='confirm-replace'?'弹出确认时，点取消要保留原文，对吗？':'原草稿留在原处，新任务另开一份，对吗？'}`:c.documentProtection?'你在需求说明里已经写了草稿保护。我们把它落到原型里的具体动作，再确认取消或返回时原文怎么保留。':'用户已经写了字，再点这里，原来的内容怎么办？我们得先把这个行为说清楚。','questioning','draft','character-enter'),
      beat('chenyu',c=>c.draft?`原型里已有这段草稿：“${c.draft}”。用它试一次入口，观察原文、确认提示和新任务分别留在哪里。`:'先在输入区留一段草稿，再点另一个入口。看过实际变化以后，我们确认保护方式。','neutral','draft'),
      beat('chenyu',c=>c.dynamicSort?'动态排序还会多花一点五日。先确认本期范围或延期，再把这次约定写回需求说明。':'草稿保护已经算在三日内。把这次约定写回需求说明，验收时我们就按你确认的行为测试。','confirming','schedule'),
    ]),
  S12:scene('S12','按你的验收条件走查','测试工位 · 迭代候选版','两周后 · 第三日 15:00','BG05',['chenyu'],
    '打开候选版走查','按当前方案点击入口，核对任务绑定与草稿保护。',[
      beat('chenyu',c=>`${c.versionLabel}在这里。${c.strategy?'这次是'+c.strategyLabel+'，':'先核对这版入口，'}按你写的验收条件试，别只看静态画面。`,'confirming','candidate','handoff'),
      beat('chenyu','点公告入口，看看送出的任务和回来的一份结果。再留一段原文，检查草稿保护是否符合我们刚才的约定。','neutral','test-note'),
      beat('chenyu','记下具体步骤、预期、实际和优先级。收到修复版以后用相同材料复测，记录里要能看出前后差别。','questioning','test-note'),
    ]),
  S13:scene('S13','核对发布条件','会议室 · 发布短会','两周后 · 第三日 17:00','BG02',['linlan','chenyu'],
    '核对阻塞项与发布范围','根据当前版本的复测证据决定发布或回去处理阻塞项。',[
      beat('linlan',c=>c.releaseReady?'两项复测都有当前版本的记录，任务绑定和草稿保护的结果符合约定。我们再确认这次发布的范围。':`这版还需要复测：${c.pendingTests}。先把记录对上当前候选版，再决定发布。`,'serious','release-record','scene-change'),
      beat('chenyu',c=>c.releaseReady?'这次确认的范围我会保持。上线后还要看用户怎样发起任务、拿到什么结果、哪里失败，观察计划由你来定。':'我交付修复版以后，仍然等你按原步骤测试。修复记录和验收记录是两件要分别确认的事。','confirming','release-record','character-enter'),
      beat('linlan',c=>c.releaseReady?'还有什么要上线后观察？把指标、观察办法和可能的失败情况写下来，我们以后才能回头判断这次改动。':'如果今天来不及，我们就记录延期原因和剩余工作。先处理实际问题，发布时间也跟着调整。','listening','release-record'),
    ]),
  S14:scene('S14','这段工作，哪件事你还想做？','你的工位 · 个人回顾','两周后 · 傍晚','BG07',['linlan'],
    '打开本次成果与回顾','查看本次体验的原文、修改及测试，记录自己的工作偏好。',[
      beat('linlan',c=>c.artifactExcerpt?`你在这次记录里写过：“${c.artifactExcerpt}”。回头看看，哪些想法是做过、问过以后才改的？`:'先回到本次工作记录，看看你写过什么、改过什么。还没写完的地方也保留着，我们可以接着补。','listening','artifacts','handoff'),
      beat('linlan',c=>c.retestedCount?`这次有${c.retestedCount}项缺陷留下复测记录。看结果前后怎样变化，再想想哪一步你最愿意亲自再做一次。`:'把亲自试过的版本和得到的帮助一起看看。哪件事你还想再试一次，哪件最费劲？','neutral','artifacts'),
      beat('linlan','把你的感受记下来。这份成果属于本次体验；下次想试设计、研发或另一种职业，当前记录也能再打开。','listening','artifacts'),
    ]),
});

export const S04_FACT_CHECK = Object.freeze([
  beat('linlan','再看这句：“周六活动室已经订好。”我们手上还没有预约记录，先把它标成待确认。','serious','reservation'),
  beat('linlan','生成一句话和真正订到场地是两件事。看看已有材料，再决定向谁确认；没有记录的时候，别替用户承诺。','listening','reservation'),
  beat('linlan','费用检查和待核实信息都留在便笺里。确认保存后，我们去听听这位用户需要怎样的活动安排。','neutral','note','handoff'),
]);
