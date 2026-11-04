// Authored iteration of the existing v0.8 campus assistant.
// The host must resolve {name} from player settings.
// Stage labels follow the workflow; scope and sorting determine the schedule.
// Beats advance through player actions, without timers.
export const SCENES = {
  overview: {
    location: '校园助手团队 · 产品交接',
    time: '产品交接',
    bg: 'assets/narrative/bg-office-morning.webp',
    beats: [
      {
        speaker: '林岚',
        role: '产品负责人 · 带教',
        portrait: 'assets/narrative/linlan-serious.webp',
        text: '{name}，欢迎加入校园助手团队。你担任 AI 产品经理，负责改进新用户的首次使用体验。校园助手是一款面向大学生的网页助手，现有 v0.8 内测版首页只有聊天框。',
      },
      {
        speaker: '陈屿',
        role: '研发负责人',
        portrait: 'assets/narrative/chenyu-questioning.webp',
        text: '目前可以根据用户提供的文字整理活动安排、提取课程公告待办和生成复习清单。结果都能继续编辑。群聊发送、场地预约和支付尚未接入。',
      },
      {
        speaker: '林岚',
        role: '产品负责人 · 带教',
        portrait: 'assets/narrative/linlan-listening.webp',
        text: '请先选一个样例，或者提交自己的材料，试用现有产品。留意输入怎样变成可编辑结果，缺失信息如何呈现。了解产品以后，我们再一起看使用数据和学生访谈。',
      },
    ],
  },
  investigation: {
    location: '你的工位 · 使用记录分析',
    time: '需求研究',
    bg: 'assets/narrative/bg-office-morning.webp',
    beats: [
      {
        speaker: '林岚',
        role: '产品负责人 · 带教',
        portrait: 'assets/narrative/linlan-serious.webp',
        text: '这份内测记录覆盖过去七天的120名首次使用者。72人发送了请求，46人发起产品支持的任务，30人标记结果有帮助。比例统一以120名去重用户为分母。',
      },
      {
        speaker: '许知',
        role: '产品设计师',
        portrait: 'assets/narrative/xuzhi-thinking.webp',
        text: '先看至少两段使用记录，判断学生是否知道能做什么、需要提供哪些材料。响应耗时反映发送后的等待体验。发送前退出的原因，我们还需要通过访谈核实。',
      },
    ],
  },
  interview: {
    location: '洽谈区 · 学生访谈',
    time: '需求研究',
    bg: 'assets/narrative/bg-lounge-day.webp',
    beats: [
      {
        speaker: '林岚',
        role: '产品负责人 · 带教',
        portrait: 'assets/narrative/linlan-listening.webp',
        text: '数据让我们看到了用户在哪一步离开，原因还需要听学生说。请了解小夏和小宇当时的目标、原有做法和首次输入。我们再判断，优先说明产品能力还是材料要求。',
      },
      {
        speaker: '小宇',
        role: '大二学生 · 首次使用者',
        portrait: 'assets/narrative/student-xiaoyu.webp',
        text: '我想从课程公告里整理报名要求和截止时间，第一次只输入了“报名”。助手给了概念解释，我不知道应该接着提供什么。后来同学提醒我粘贴公告全文，才得到需要的清单。',
      },
    ],
  },
  experiment: {
    location: '设计工位 · 入口方案讨论',
    time: '方案讨论',
    bg: 'assets/narrative/bg-desk-day.webp',
    beats: [
      {
        speaker: '许知',
        role: '产品设计师',
        portrait: 'assets/narrative/xuzhi-explaining.webp',
        text: '我准备了任务卡片和示例入口两种方案，分别说明能做什么、需要什么材料。请根据访谈重点调整入口文字，再实际点击一次。我们一起核对名称、示例和关联的任务。',
      },
      {
        speaker: '林岚',
        role: '产品负责人 · 带教',
        portrait: 'assets/narrative/linlan-listening.webp',
        text: '三个任务场景的匹配检查，核对的是入口文字和任务绑定。请结合检查结果与自己的操作说明选择理由。方案能否帮助学生顺利开始，还要在实际发布后观察。',
      },
    ],
  },
  review: {
    location: '会议室 · 需求评审',
    time: '范围评审',
    bg: 'assets/narrative/bg-meeting-day.webp',
    beats: [
      {
        speaker: '许知',
        role: '产品设计师',
        portrait: 'assets/narrative/xuzhi-thinking.webp',
        text: '请用自己的话提交需求摘要，说明用户问题、页面改动和验收要求。我会据此确认页面信息与交互细节。陈屿会核对实现成本，我们再一起确定本轮范围。',
      },
      {
        speaker: '陈屿',
        role: '研发负责人',
        portrait: 'assets/narrative/chenyu-questioning.webp',
        text: '基础范围包括任务入口、材料示例和草稿保护，开发及验收预计共需 3 天。增加历史任务快捷入口，预计共需 4.5 天。范围确定后，新增需求仍会影响排期。',
      },
    ],
  },
  development: {
    location: '研发工位 · 草稿保护与排期',
    time: '开发阶段',
    bg: 'assets/narrative/bg-desk-day.webp',
    beats: [
      {
        speaker: '陈屿',
        role: '研发负责人',
        portrait: 'assets/narrative/chenyu-questioning.webp',
        text: '实现任务切换时，我发现新示例可能覆盖用户已经输入的文字。请先保留一段原稿，比较确认替换和另开草稿的结果。我们需要把取消切换与原稿保留的规则补充清楚。',
      },
      {
        speaker: '林岚',
        role: '产品负责人 · 带教',
        portrait: 'assets/narrative/linlan-serious.webp',
        text: '{name}，草稿保护方式需要实际验证，入口顺序也要确定。保留固定顺序沿用当前排期，加入动态排序则另加 1.5 天。请把选择和对应总时长更新到需求记录。',
      },
    ],
  },
  lab: {
    location: '研发工位 · AI 输出评估',
    time: '配置评估',
    bg: 'assets/narrative/bg-desk-day.webp',
    beats: [
      {
        speaker: '陈屿',
        role: '研发负责人',
        portrait: 'assets/narrative/chenyu-questioning.webp',
        text: '我们要检查当前配置如何处理学生提交的材料。请用同一组样例比较直接生成、先补充材料和保留待确认项，分别测试完整与缺失信息的输入。记录每种输出是否有原文依据。',
      },
      {
        speaker: '林岚',
        role: '产品负责人 · 带教',
        portrait: 'assets/narrative/linlan-serious.webp',
        text: '你负责判断配置是否符合产品要求，并整理测试依据交给研发。当前配置需要在完整材料和缺失材料两类输入上得到合格结果。更换待评估配置后，请重新检查两类输入。',
      },
    ],
  },
  audit: {
    location: '测试工位 · 候选版本验收',
    time: '候选版本验收',
    bg: 'assets/narrative/bg-desk-day.webp',
    beats: [
      {
        speaker: '陈屿',
        role: '研发负责人',
        portrait: 'assets/narrative/chenyu-confirming.webp',
        text: '候选版本已交付，请按需求检查任务入口。先核对名称、示例和实际关联的任务，再带着已有草稿切换任务。取消、替换和另开草稿后的结果，都需要与约定一致。',
      },
      {
        speaker: '许知',
        role: '产品设计师',
        portrait: 'assets/narrative/xuzhi-thinking.webp',
        text: '发现问题后，请写明复现步骤、预期表现和实际结果。陈屿会依据报告定位并修复问题。收到修复版本后，沿相同操作路径复测，把当前版本是否满足要求记下来。',
      },
    ],
  },
  release: {
    location: '会议室 · 发布决策',
    time: '发布讨论',
    bg: 'assets/narrative/bg-meeting-day.webp',
    beats: [
      {
        speaker: '林岚',
        role: '产品负责人 · 带教',
        portrait: 'assets/narrative/linlan-serious.webp',
        text: '{name}，请把配置评估、候选版本复测和最新排期放在一起核对。你可以建议小范围试点、按已定范围发布或暂缓。说明判断依据，以及发布前还需要满足哪些条件。',
      },
      {
        speaker: '陈屿',
        role: '研发负责人',
        portrait: 'assets/narrative/chenyu-confirming.webp',
        text: '建议确认后，我们会据此安排后续工作。实际发布后，再观察首次有效任务发起比例、结果有帮助的用户比例和草稿保留情况。观察计划将保存在项目文档中，你可以继续补充统计周期与检查方法。',
      },
    ],
  },
};

// Optional guidance shown when the player asks Linlan for help.
export const MENTOR = {
  overview: '试用时先核对输入与输出，看看哪些内容来自原文，哪些信息仍待确认。再想一想，第一次打开页面的学生能否知道该交什么材料、会得到什么结果。把观察记成具体的问题，后续研究时回到使用记录和访谈中核实。',
  investigation: '先把每段记录中的用户目标、首次输入和结束前的操作连起来，找出尚未解释的现象。比例统一按120名去重首次使用者计算。响应耗时对应发送后的等待，发送前退出需要结合当时的操作判断，再通过访谈核实。',
  interview: '请问学生第一次使用时具体想完成什么，原先怎样处理材料，以及为什么输入那句话。把回答与已有使用记录对照，找出能支持需求判断的具体经历。再比较能力说明和材料示例，哪一种更能回应已经确认的困难。',
  experiment: '点击入口前，先根据标题和说明判断它应该提供什么，再核对实际关联的任务与示例。匹配检查用于发现入口文字和绑定是否一致。确定方案时，把选择理由对应到访谈中的困难，并写下实际发布后需要观察的用户行为。',
  review: '需求摘要按问题、方案和验收要求说明即可，每项都对应已有证据或可以检查的行为。范围选择时，优先判断哪些改动直接帮助首次任务体验，再核对设计、研发与验收的预计时长。把本轮交付内容和待后续考虑的需求写清楚，便于后续协作。',
  development: '保留一段容易核对的原稿，再切换任务，分别观察取消、替换和另开草稿后的内容与位置。先确认保护方式符合预期，再决定是否加入动态排序。排期要从已选范围计算，把排序增加的时间计入总时长，并同步到需求记录。',
  lab: '比较配置时使用相同输入，重点看输出是否依据原文，以及信息不足时如何处理缺口。材料充分时应给出可用结果，材料缺失时应补问或保留待确认项。记录能够支持判断的输入与输出，更换配置后重新核对两类情况。',
  audit: '报告缺陷时，把输入、操作步骤、预期表现和实际结果写在一起，让研发能够按记录复现。修复后沿相同路径复测，比较修复前后的变化。最后回到需求要求，确认入口绑定和草稿保护的实际表现，并保留当前版本的验收依据。',
  release: '先确认评估和复测记录对应当前版本，再核对发布范围与最新排期。选择试点、按范围发布或暂缓时，说明证据支持的判断和仍需验证的条件。观察计划应明确统计周期、用户分母和草稿检查方法，实际发布后才能核实改进效果。',
};
