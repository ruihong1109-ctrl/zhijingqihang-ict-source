import {LEARNING_STEPS} from './apprentice-learning.js';
// Authored teaching scenario. Source mapping lives outside the public dist folder.
export const TITLE = '职场前传';
export const PRODUCT = '校园助手';
export const TEAM = 'AI 产品组';
export const PEOPLE = {
  mentor: { name:'林岚', job:'你的带教 · 产品负责人', image:'boss', color:'sage' },
  design: { name:'许知', job:'产品设计师', image:'design', color:'clay' },
  eng: { name:'陈屿', job:'研发负责人', image:'eng', color:'blue' }
};
export const TASKS = [
  {id:'activity', title:'做一份活动方案', result:'流程、分工与预算', prompt:'帮我策划一场社团迎新活动：20人，预算600元，室内，时长2小时。', icon:'calendar-check'},
  {id:'study', title:'安排学习计划', result:'可以照着执行的学习表', prompt:'帮我做一份7天的产品经理入门学习计划，每天有1小时。', icon:'book-open'},
  {id:'summary', title:'整理公告要点', result:'要做什么、何时做、还缺什么', prompt:'帮我整理公告：校园创意市集周六14:00在学生活动中心举行。参展同学需自备展板，通过社团负责人报名。', icon:'file-text'}
];
export const METRICS = [
  {label:'首轮主动选中任务入口', queries:50, tasks:34},
  {label:'对话中途切到任务入口', queries:100, tasks:14}
];
export const QUOTES = [
  {name:'大二 · 小宇', text:'进去就是一个聊天框。我以为问问题就行，不知道还可以给我做活动方案。'},
  {name:'大一 · 小夏', text:'“任务”听起来什么都能做。我不知道该怎么开头，也怕说得不够专业。'},
  {name:'大三 · 阿澄', text:'朋友教我让它做学习计划，结果挺好。但如果没人教，我不会这样问。'}
];
export const STEPS = [
  {id:'welcome', chapter:0, mode:'scene', tag:'第一天 · 09:00', title:"早上好，\n欢迎来校园助手。", body:"我是林岚，今天由我带你。我们在做一个帮大学生处理日常任务的 AI 助手。你会参与它的第一版，也会遇到上线后才发现的问题。工作中不懂的地方，随时来问我。", action:"开始第一天", tip:"点“开始第一天”。我会介绍今天的工作，遇到新概念时也会解释。右上角可以随时找我。"},
  {id:'role', chapter:0, mode:'lesson', tag:'认识你的工作', title:"产品经理每天\n都在忙什么？", body:"比如有位同学想办活动，却不知道怎么安排。你要问清他的困难，和设计、研发商量做什么，做好后试一试，看他用起来还会不会卡住。", action:"了解校园助手用到的 AI", tip:"你负责把用户的事问清楚，让团队知道要做什么、怎样才算做好。做 AI 产品还得考虑：它需要哪些资料，哪些结果要核实，办不到时怎么告诉用户。"},
  ...LEARNING_STEPS.slice(0,4),
  {id:'need', chapter:1, mode:'work', tag:"第一版 · 了解用户", title:"小宇要办一场\n社团迎新活动。", body:"他说想请 AI“帮忙写点东西”。下面是他补充的情况，读完后选出这次要帮他解决的事。", action:"记下小宇的需求", tip:"小宇要把方案交给社团成员照着做。除了活动内容，还得写清谁负责什么、要花多少钱。"},
  {id:'brief', chapter:1, mode:'work', tag:"第一版 · 写下需求", title:"这份需求，\n怎么跟同事说清楚？", body:"这版就做社团活动策划。试着写一句话，让没参加访谈的同事也知道：谁要用它，遇到了什么困难，希望拿到什么。", action:"和团队确认能做什么", tip:"可以这样写：帮第一次组织活动的大学生，按人数、预算和时长，做一份写清流程、分工和费用的活动方案。"},
  {id:'boundary', chapter:1, mode:'work', tag:"第一版 · 确认能做什么", title:"方案写好了，\n场地还得有人去订。", body:"校园助手能帮忙写方案，但还没接学校的预约系统。你需要跟团队说清楚，它可以答应用户做到哪一步。", action:"记下这个要求", tip:"预约场地、付款、通知同学，现在都要人来做。校园助手可以提醒用户去确认，但不能说已经办好了；公告没写的日期也不能自行补上。"},
  {id:'prototype', chapter:1, mode:'product', tag:"第一版 · 试用", title:"校园助手的第一版\n可以试用了。", body:"把小宇的需求发给它，看看结果里有没有安排好流程、分工和费用。也可以换个人数或预算，看看结果跟着变了没有。", action:"找同事聊聊", tip:"点“放入小宇的需求”，再点发送。对照人数、预算和时长看结果，想想小宇能不能拿着它安排同学做事。"},
  LEARNING_STEPS[4],
  {id:'review', chapter:1, mode:'chat', tag:"第一版 · 和同事讨论", title:"设计和研发\n各有一个问题。", body:"许知想知道结果怎么排版，陈屿想确认用户没填预算时怎么办。两个人都需要你的回复，点他们的名字就能切换对话。", action:"检查上线前的版本", tip:"许知在考虑怎么让结果好读，可以聊聊把流程、分工和预算分开。陈屿要知道缺了预算怎么处理，可以让校园助手补问，别替用户定一个金额。"},
  {id:'test', chapter:1, mode:'work', tag:"第一版 · 上线前检查", title:"这句“周五前报名”，\n原公告里有吗？", body:"我们拿一份市集公告试了试校园助手。对照原文检查下面的结果，发现问题后交给研发修改，再用这份公告试一次。", action:"确认检查完成", tip:"原文没写报名截止日期，校园助手却补了“周五前”。请研发把这里改成“待确认”，然后用同一份公告再试一次。"},
  {id:'release', chapter:1, mode:'scene', tag:"第一版 · 检查完成", title:"第一版检查完了。\n辛苦了。", body:"需求和检查记录已经放进右上角的工作台，随时能回看。后面团队又加了些功能，我们一起看看用户用得怎么样。", action:"看看两周后的情况", tip:"右上角的工作台里能找到刚才的需求和检查记录。点“看看两周后的情况”，就会继续这款产品的后续工作。"},
  {id:'bridge', chapter:2, mode:'product', tag:"两周后 · 新的任务", title:"校园助手又多了\n两项功能。", body:"现在它也能做学习计划、整理公告了，首页仍然是一个聊天框。你可以在下面试试新功能，我们接着看这一周的使用记录。", action:"查看这一周的记录", tip:"点“试试新增的学习计划”或“试试公告整理”，把内容发送出去。留意一下：如果没人提醒，你会想到这样用它吗？"},
  {id:'metrics', chapter:2, mode:'work', tag:"任务面板 · 看使用记录", title:"大家进来以后，\n都在问些什么？", body:"我们抽了150条提问，逐条看过，其中48条是在请校园助手做事，其他是普通问答。按进入方式分成两组后，差别还挺明显。", action:"听听用户怎么说", tip:"这里数的是提问，不是人数。任务型提问占48÷150，也就是32%；两组人的表现不同，但我们还不知道原因，得再听听他们怎么说。"},
  {id:'interviews', chapter:2, mode:'work', tag:"任务面板 · 听用户反馈", title:"“原来它还能\n帮我做这个？”", body:"三位同学说了各自的使用经历。结合刚才的数据，你觉得他们遇到的困难是什么？写下来，作为这次改版要解决的问题。", action:"看看有哪些办法", tip:"可以写：第一次进来的同学看到一个空白聊天框，不知道能让校园助手做什么，也不知道能拿到什么结果，所以不知道该怎么开口。"},
  {id:'solution', chapter:2, mode:'work', tag:"任务面板 · 选方案", title:"怎么让新用户\n知道校园助手能做什么？", body:"我们想让用户随时看得到能做的任务，还能修改自己的要求。下面三种办法，你会选哪一种来试？", action:"开始做任务面板", tip:"任务卡片可以写清要做的事和能拿到的结果，用户点击后还能改要求。自动判断意图要处理识别错误和额外等待，这一版暂时做不到。"},
  {id:'panel', chapter:2, mode:'product', tag:"任务面板 · 写卡片", title:"这些卡片，\n同学看得懂吗？", body:"给三张卡片起个名字，说清它能帮用户做什么。然后点一张试试：内容会填进输入框，可以改完再发。", action:"请同事看看方案", tip:"比如“做一份活动方案”就能让人知道用途。点卡片后先把内容填进输入框，给用户留出修改人数、预算等要求的机会。"},
  {id:'review2', chapter:2, mode:'chat', tag:"任务面板 · 和同事讨论", title:"面板这样做，\n还有什么没说清楚？", body:"许知想和你确认卡片上写什么，陈屿想知道点完卡片会发生什么。把你的想法分别告诉他们。", action:"看看研发遇到的问题", tip:"跟许知说清卡片的标题和结果说明。跟陈屿确认：点卡片会填入草稿，用户可以修改，按发送后才开始任务。"},
  {id:'development', chapter:2, mode:'work', tag:"开发中 · 陈屿发来消息", title:"“用户已经写了字，\n又点卡片怎么办？”", body:"这个情况在需求里漏写了。直接换成卡片内容会覆盖用户刚写的话，加一次确认又需要时间。距离上线还有三天，你要帮团队定下来。", action:"回复陈屿", tip:"可以保留原文，等用户确认后再替换。面板要2天，确认弹窗半天，验收半天，正好三天；动态排序只能放到后面做。"},
  {id:'audit', chapter:2, mode:'product', tag:"上线前 · 检查任务面板", title:"陈屿发来了\n待上线的版本。", body:"点一下“整理公告要点”，看看输入框里填了什么。这里的走查，就是照着需求亲手操作一遍，确认做出来的功能对不对。", action:"安排上线后的观察", tip:"这张公告卡片填进去的却是学习计划。把问题记下来，请研发修改，然后再点一次同样的卡片，确认它填入了市集公告。"},
  {id:'validation', chapter:2, mode:'work', tag:"上线安排 · 怎么判断效果", title:"上线以后，\n我们要看哪些数据？", body:"计划先让一小部分用户用上面板。我们想知道，他们有没有更容易发起任务，以及拿到的结果能不能用。选一份观察计划。", action:"记下观察计划", tip:"把看见面板、点击卡片、发送、拿到结果和确认可用都记下来。比较同一时期、同类新用户的表现，也看看等待有没有变长、失败有没有变多。"},
  {id:'finish', chapter:2, mode:'work', tag:"下班前 · 回顾一下", title:"今天的工作\n做到这里。", body:"你的需求、讨论和修改记录都留下来了。回头想想，这些工作里哪些让你愿意继续做，哪些让你觉得费劲？把感受记下来，下次选岗位时可以翻出来看看。", action:"下载工作记录", tip:"喜欢找问题，还是更喜欢想方案、跟同事沟通、检查功能？不喜欢哪部分也可以写。这里没有标准答案，记录是留给你自己看的。"}
];
export const CHAPTERS = {0:'入职序章 · AI 基础闯关',1:'第一幕 · 做出一个产品',2:'第二幕 · 让用户用起来'};
export const REVIEW_QUESTIONS = {
  review: {design:'这些结果如果堆成一大段，小宇可能不好找。流程、分工、预算，你想怎么排？',eng:'有个情况想跟你确认：用户没说人数或预算，能直接填20人、600元吗？还是要问一下？'},
  review2: {design:'卡片除了名字，还要不要写一句能拿到什么？第一次用的人可能不清楚。',eng:'点卡片以后，直接发送，还是填到输入框让用户自己改？我得按这个接交互。'}
};

// v09 stable task IDs, transcribed from the approved implementation specification.
export const CAMPUS_CASE = {
  "id": "campus-agent",
  "careerId": "pm",
  "productName": "校园助手",
  "teamName": "AI 产品组",
  "playerNameSource": "profile.name"
};
export const KNOWN_FACTS = {
  "people": 20,
  "budgetCNY": 600,
  "durationHours": 2,
  "initialCostsCNY": {
    "material": 240,
    "snack": 270,
    "reserve": 150
  },
  "queryGroups": [
    {
      "queries": 50,
      "taskQueries": 34
    },
    {
      "queries": 100,
      "taskQueries": 14
    }
  ],
  "capacityDays": 3,
  "baseCostsDays": {
    "entryAndBinding": 1.5,
    "draftProtection": 0.5,
    "integrationAndTest": 1
  },
  "extraDynamicSortDays": 1.5
};
export const MISSION_DEFINITIONS = [
  {
    "id": "C00.profile",
    "chapterId": "C00",
    "sceneIds": [
      "S01"
    ],
    "view": "profile",
    "objective": "确定称呼和工牌",
    "gateId": "profile-valid",
    "primaryAction": "去见带教",
    "nextTaskId": "C00.budget",
    "legacyStepIds": [
      "welcome",
      "role"
    ],
    "acceptanceIds": [
      "AC01",
      "AC02",
      "AC03"
    ]
  },
  {
    "id": "C00.budget",
    "chapterId": "C00",
    "sceneIds": [
      "S02",
      "S03"
    ],
    "view": "budget",
    "objective": "核算并调整活动费用",
    "gateId": "budget-valid",
    "primaryAction": "记下这次检查",
    "nextTaskId": "C00.components",
    "legacyStepIds": [
      "agent-lab"
    ],
    "acceptanceIds": [
      "AC04",
      "AC05",
      "AC06"
    ]
  },
  {
    "id": "C00.components",
    "chapterId": "C00",
    "sceneIds": [
      "S04"
    ],
    "view": "learning",
    "objective": "理解刚才模型、上下文与工具的作用",
    "gateId": "components-valid",
    "primaryAction": "再检查一句话",
    "nextTaskId": "C00.fact-check",
    "legacyStepIds": [
      "agent-parts",
      "agent-loop"
    ],
    "acceptanceIds": [
      "AC04",
      "AC07"
    ]
  },
  {
    "id": "C00.fact-check",
    "chapterId": "C00",
    "sceneIds": [
      "S04"
    ],
    "view": "evidence",
    "objective": "核实活动室是否已经预约",
    "gateId": "fact-check-valid",
    "primaryAction": "去听听用户需要什么",
    "nextTaskId": "C01.interview",
    "legacyStepIds": [
      "ai-basics"
    ],
    "acceptanceIds": [
      "AC04",
      "AC08"
    ]
  },
  {
    "id": "C01.interview",
    "chapterId": "C01",
    "sceneIds": [
      "S05"
    ],
    "view": "conversation",
    "objective": "确认安排给谁用、要怎样执行",
    "gateId": "user-need-confirmed",
    "primaryAction": "写下这次要解决的问题",
    "nextTaskId": "C01.brief",
    "legacyStepIds": [
      "need"
    ],
    "acceptanceIds": [
      "AC12"
    ]
  },
  {
    "id": "C01.brief",
    "chapterId": "C01",
    "sceneIds": [],
    "view": "document",
    "objective": "用自己的话写清受众、任务和交付物",
    "gateId": "brief-valid",
    "primaryAction": "准备第一版",
    "nextTaskId": "C02.configure",
    "legacyStepIds": [
      "brief"
    ],
    "acceptanceIds": [
      "AC10"
    ]
  },
  {
    "id": "C02.configure",
    "chapterId": "C02",
    "sceneIds": [],
    "view": "prototype",
    "objective": "确定输出结构、必要输入和人的确认权限",
    "gateId": "v1-config-valid",
    "primaryAction": "试试这份需求",
    "nextTaskId": "C02.try",
    "legacyStepIds": [
      "boundary"
    ],
    "acceptanceIds": [
      "AC12"
    ]
  },
  {
    "id": "C02.try",
    "chapterId": "C02",
    "sceneIds": [],
    "view": "prototype",
    "objective": "在原型发送任务并核对实际输出",
    "gateId": "v1-tried",
    "primaryAction": "和同事聊聊",
    "nextTaskId": "C02.review",
    "legacyStepIds": [
      "prototype",
      "agent-framework"
    ],
    "acceptanceIds": [
      "AC04"
    ]
  },
  {
    "id": "C02.review",
    "chapterId": "C02",
    "sceneIds": [
      "S06"
    ],
    "view": "conversation",
    "objective": "回答设计和研发尚未解决的问题",
    "gateId": "v1-review-agreed",
    "primaryAction": "接收候选版本",
    "nextTaskId": "C03.audit",
    "legacyStepIds": [
      "review"
    ],
    "acceptanceIds": [
      "AC11",
      "AC12"
    ]
  },
  {
    "id": "C03.audit",
    "chapterId": "C03",
    "sceneIds": [
      "S07"
    ],
    "view": "prototype",
    "objective": "找出材料外日期，报告、修复并复测",
    "gateId": "v1-audit-passed",
    "primaryAction": "整理第一份交付",
    "nextTaskId": "C03.wrap",
    "legacyStepIds": [
      "test"
    ],
    "acceptanceIds": [
      "AC18",
      "AC19"
    ]
  },
  {
    "id": "C03.wrap",
    "chapterId": "C03",
    "sceneIds": [
      "S08"
    ],
    "view": "chapter-end",
    "objective": "查看第一版便笺，解锁工位",
    "gateId": "v1-artifacts-saved",
    "primaryAction": "继续两周后的工作",
    "nextTaskId": "C04.try",
    "legacyStepIds": [
      "release"
    ],
    "acceptanceIds": [
      "AC08",
      "AC21"
    ]
  },
  {
    "id": "C04.try",
    "chapterId": "C04",
    "sceneIds": [
      "S09"
    ],
    "view": "prototype",
    "objective": "尝试新增能力，感受入口是否清楚",
    "gateId": "new-capability-tried",
    "primaryAction": "看看使用记录",
    "nextTaskId": "C04.data",
    "legacyStepIds": [
      "bridge"
    ],
    "acceptanceIds": [
      "AC04"
    ]
  },
  {
    "id": "C04.data",
    "chapterId": "C04",
    "sceneIds": [],
    "view": "evidence",
    "objective": "读懂提问条数和任务型提问比例",
    "gateId": "metrics-valid",
    "primaryAction": "听听用户怎么说",
    "nextTaskId": "C04.interviews",
    "legacyStepIds": [
      "metrics"
    ],
    "acceptanceIds": [
      "AC09"
    ]
  },
  {
    "id": "C04.interviews",
    "chapterId": "C04",
    "sceneIds": [],
    "view": "evidence",
    "objective": "引用反馈，形成可验证的问题假设",
    "gateId": "evidence-collected",
    "primaryAction": "记下问题与依据",
    "nextTaskId": "C04.document",
    "legacyStepIds": [
      "interviews"
    ],
    "acceptanceIds": [
      "AC09",
      "AC10"
    ]
  },
  {
    "id": "C04.document",
    "chapterId": "C04",
    "sceneIds": [],
    "view": "document",
    "objective": "完成并提交 D01 问题分析",
    "gateId": "d01-ready",
    "primaryAction": "给入口想个办法",
    "nextTaskId": "C05.strategy",
    "legacyStepIds": [],
    "acceptanceIds": [
      "AC10",
      "AC20"
    ]
  },
  {
    "id": "C05.strategy",
    "chapterId": "C05",
    "sceneIds": [],
    "view": "decision",
    "objective": "在两种可行入口中作出取舍",
    "gateId": "strategy-selected",
    "primaryAction": "做出这个入口",
    "nextTaskId": "C05.preview",
    "legacyStepIds": [
      "solution"
    ],
    "acceptanceIds": [
      "AC13",
      "AC14"
    ]
  },
  {
    "id": "C05.preview",
    "chapterId": "C05",
    "sceneIds": [],
    "view": "prototype",
    "objective": "修改标题、结果说明并操作真实预览",
    "gateId": "strategy-prototype-valid",
    "primaryAction": "把方案写清楚",
    "nextTaskId": "C05.document",
    "legacyStepIds": [
      "panel"
    ],
    "acceptanceIds": [
      "AC13",
      "AC14"
    ]
  },
  {
    "id": "C05.document",
    "chapterId": "C05",
    "sceneIds": [],
    "view": "document",
    "objective": "准备 D02 的范围、行为和验收标准",
    "gateId": "d02-review-ready",
    "primaryAction": "带着方案去评审",
    "nextTaskId": "C05.review",
    "legacyStepIds": [],
    "acceptanceIds": [
      "AC10",
      "AC20"
    ]
  },
  {
    "id": "C05.review",
    "chapterId": "C05",
    "sceneIds": [
      "S10"
    ],
    "view": "conversation",
    "objective": "回应同事问题并确认 D02 当前版本",
    "gateId": "iteration-review-agreed",
    "primaryAction": "交给研发实现",
    "nextTaskId": "C06.agreement",
    "legacyStepIds": [
      "review2"
    ],
    "acceptanceIds": [
      "AC11",
      "AC12",
      "AC17"
    ]
  },
  {
    "id": "C06.agreement",
    "chapterId": "C06",
    "sceneIds": [
      "S11"
    ],
    "view": "conversation",
    "objective": "确认已有草稿时的行为与实际成本",
    "gateId": "development-agreed",
    "primaryAction": "更新实现约定",
    "nextTaskId": "C06.document",
    "legacyStepIds": [
      "development"
    ],
    "acceptanceIds": [
      "AC15",
      "AC16",
      "AC17"
    ]
  },
  {
    "id": "C06.document",
    "chapterId": "C06",
    "sceneIds": [],
    "view": "document",
    "objective": "将研发约定写回 D02 并确认受影响内容",
    "gateId": "d02-current",
    "primaryAction": "打开验收候选版",
    "nextTaskId": "C07.report",
    "legacyStepIds": [],
    "acceptanceIds": [
      "AC20"
    ]
  },
  {
    "id": "C07.report",
    "chapterId": "C07",
    "sceneIds": [
      "S12"
    ],
    "view": "prototype",
    "objective": "复现绑定错误并记录预期与实际",
    "gateId": "defect-reproduced",
    "primaryAction": "请研发修复",
    "nextTaskId": "C07.fix",
    "legacyStepIds": [
      "audit"
    ],
    "acceptanceIds": [
      "AC18"
    ]
  },
  {
    "id": "C07.fix",
    "chapterId": "C07",
    "sceneIds": [],
    "view": "conversation",
    "objective": "获取对应缺陷的新版本",
    "gateId": "fix-delivered",
    "primaryAction": "按原步骤复测",
    "nextTaskId": "C07.retest",
    "legacyStepIds": [],
    "acceptanceIds": [
      "AC19"
    ]
  },
  {
    "id": "C07.retest",
    "chapterId": "C07",
    "sceneIds": [],
    "view": "prototype",
    "objective": "亲自验证修复版本与草稿保护",
    "gateId": "audit-current-passed",
    "primaryAction": "核对发布条件",
    "nextTaskId": "C08.release",
    "legacyStepIds": [],
    "acceptanceIds": [
      "AC16",
      "AC19",
      "AC20"
    ]
  },
  {
    "id": "C08.release",
    "chapterId": "C08",
    "sceneIds": [
      "S13"
    ],
    "view": "decision",
    "objective": "依据阻塞项决定是否按当前范围发布",
    "gateId": "release-decided",
    "primaryAction": "写下上线后要观察什么",
    "nextTaskId": "C08.plan",
    "legacyStepIds": [],
    "acceptanceIds": [
      "AC19"
    ]
  },
  {
    "id": "C08.plan",
    "chapterId": "C08",
    "sceneIds": [],
    "view": "document",
    "objective": "完成 D03 的验证计划与复测引用",
    "gateId": "d03-ready",
    "primaryAction": "回顾这段工作",
    "nextTaskId": "C08.reflection",
    "legacyStepIds": [
      "validation"
    ],
    "acceptanceIds": [
      "AC10",
      "AC29"
    ]
  },
  {
    "id": "C08.reflection",
    "chapterId": "C08",
    "sceneIds": [
      "S14"
    ],
    "view": "reflection",
    "objective": "回顾偏好、查看成果，决定下一职业",
    "gateId": "reflection-saved",
    "primaryAction": "查看我的成果",
    "nextTaskId": null,
    "legacyStepIds": [
      "finish"
    ],
    "acceptanceIds": [
      "AC22",
      "AC23",
      "AC28",
      "AC29"
    ]
  }
];
export const STRATEGIES = [{id:"task-cards",title:"常驻任务卡片",consequence:"许知请你检查手机上三张卡片的排列与结果说明"},{id:"persistent-examples",title:"常驻示例入口",consequence:"许知请你解释每个示例能拿到什么，并保留返回示例的入口"}];
export const EVIDENCE = [{id:"activity-plan",kind:"source",text:"20人，600元，2小时；场地预约没有记录"},{id:"user-xiaoyu",kind:"interview",text:"活动安排交给同学执行，需要流程、分工与预算"},{id:"metrics-total",kind:"metrics",queries:150,tasks:48,text:"150条提问中48条任务型提问，占32%"},{id:"metrics-first",kind:"metrics",queries:50,tasks:34,text:"首轮入口50条提问，34条任务型"},{id:"metrics-mid",kind:"metrics",queries:100,tasks:14,text:"中途入口100条提问，14条任务型"},{id:"interview-xiaoyu",kind:"interview",text:QUOTES[0].text},{id:"interview-xiaoxia",kind:"interview",text:QUOTES[1].text},{id:"interview-acheng",kind:"interview",text:QUOTES[2].text}];
