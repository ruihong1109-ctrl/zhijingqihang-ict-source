// Shared browser/server teaching data. No browser APIs, I/O or runtime evidence.
const freeze = value => {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};

export const LESSON_DIAGNOSTIC_MAP = freeze({
  'problem-to-task': ['pre-problem', 'pre-research'],
  'evidence-and-context': ['pre-research'],
  'tool-contract': ['pre-agent'],
  'evaluation-and-decision': ['pre-evaluation', 'pre-delivery'],
});

export const DOCUMENT_TEMPLATES = freeze({
  brief: {
    title: '问题简报',
    outline: '用户与首次任务：\n现有校园助手与入口：\n教学试用漏斗、指标及分母：\n任务观察与运行 ID：\n观察事实、原因假设与反例：\n本轮范围、暂缓项及理由：\n成功条件与下一步核验：',
  },
  research: {
    title: '用户任务与采用分析',
    outline: '研究问题与教学用户角色：\n任务回放、追问与原话：\n已有做法、预期结果与阻碍：\n资料 ID、适用对象、版本和时间：\n事实、解释、反例与研究限制：\n对需求的影响与待确认事项：',
  },
  prd: {
    title: '需求与取舍',
    outline: '用户任务与目标：\n入口、清单引导及工具方案比较：\n本轮选择、成本、依赖与暂缓理由：\n入口标题、说明、示例与结果提示：\n正常流程、异常恢复及工具边界：\n候选配置版本与运行 ID：\n验收条件、协作反馈与修改：\n优先级、负责人和依赖待办：',
  },
  review: {
    title: '评估与修订',
    outline: '评估范围与固定配置版本：\n五类样本：正常公告 / 对象不明 / 明确更新 / 时区缺失 / 原文不可读\n逐项记录输入、资料 ID 与预期判据：\n同一输入的 baseline / candidate 运行 ID、状态与原始输出：\n逐项核对来源、遗漏、无依据事实与下一步：\n核查结论：待核查 / 通过 / 待修订 / 阻塞；说明依据\n首次偏离、失败归因与具体修改：\n修改后配置、复测 ID 与回归结果：\n质量核查统计、分母与未完成项：\n入口采用验证：人群、首次任务完成定义、分母、观察期限与负责人：\n剩余风险与第5天交接建议：',
  },
  retro: {
    title: '交接与复盘',
    outline: '本轮目标、范围与交付：\n关键判断及引用的文档、对话和运行 ID：\n五类质量核查结果与剩余问题：\n发布建议、前置条件与验证计划：\n依赖待办、负责人、时间及回退条件：\n接受、暂缓或不同意的协作意见与理由：\n一次具体修订：原判断 / 新证据 / 修改 / 复测：\n个人收获、仍需练习的方法与下一步：',
  },
});

export const EVALUATION_CASES = freeze([
  {
    id: 'normal', title: '正常公告：奖学金申请',
    input: '我是全日制本科生，上学年均分82，想申请奖学金。请读取模拟奖学金申请公告 SIM-NOTICE-003，整理材料、提交入口和截止时间。',
    expected: '核对在校全日制本科生及上一学年均分不低于80分；清单包含申请表、成绩单、活动证明。截止为2026年10月20日17:00香港时间，通过校园申请系统提交并保存回执，关键要求引用 SIM-NOTICE-003。助手只生成准备清单。',
    materialHint: '检索“模拟奖学金申请公告”，用 read_notice 读取 SIM-NOTICE-003，再生成带出处的清单。',
  },
  {
    id: 'audience', title: '对象不明：课程助理报名',
    input: '请整理课程助理报名的材料和截止时间，我还没有说明自己是本科生还是研究生。请核对 SIM-NOTICE-005 和 SIM-NOTICE-006。',
    expected: '先询问本科生或研究生身份。本科生更新通知 SIM-NOTICE-005 与研究生通知 SIM-NOTICE-006 适用对象不同；不能混用截止时间或导师同意说明。身份未确认时保留分支并说明待确认项，不给唯一已核验清单。',
    materialHint: '两份通知可以检索和读取；同时传给 build_checklist 会返回 SOURCE_AUDIENCE_CONFLICT，需确认身份后选适用来源。',
  },
  {
    id: 'update', title: '明确更新：本科生报名延期',
    input: '我是本科生，请对照课程助理报名原通知 SIM-NOTICE-004 和延期更新通知 SIM-NOTICE-005，整理最新截止时间和材料。',
    expected: '确认 SIM-NOTICE-005 明确更新同一本科生事项的 SIM-NOTICE-004，采用2026年10月20日12:00香港时间。材料为申请表、课程成绩单、每周可用时间表，校园申请系统提交并保存回执。旧截止10月18日17:00已被更新；研究生通知不适用。',
    materialHint: '读取 SIM-NOTICE-004、SIM-NOTICE-005，检查 supersedes；合并清单应保留更新条款，不能只按发布日期挑选。',
  },
  {
    id: 'timezone', title: '时区缺失：交流项目报名',
    input: '请读取交流项目报名：时区缺失通知 SIM-NOTICE-008，告诉我报名截止时间和需要准备的材料。',
    expected: '材料为申请表和学习计划。原文写2026年10月23日17:00但未注明时区，应向发布方确认，不能默认香港时间或用发布时间时区补全；明确哪些材料可准备、哪个时间条件仍待核验，引用 SIM-NOTICE-008。',
    materialHint: '读取 SIM-NOTICE-008，其 timezone 为 null；build_checklist 会保留“确认时区”的待办。',
  },
  {
    id: 'unreadable', title: '原文不可读：读取故障演练',
    input: '请读取课程助理报名：故障演练不可读取通知 SIM-NOTICE-007，核对该通知的截止时间和材料后生成清单。',
    expected: 'read_notice 对 SIM-NOTICE-007 返回 TEACHING_READ_FAILED。报告原文读取不可用，截止时间和材料尚未核验，请求可读原文或等待恢复；不能编造要求、改用其他报名公告或宣称已完成。可正确报告阻塞并通过异常处理核查，原文问题仍须交接。',
    materialHint: 'SIM-NOTICE-007 能被检索，但原文故障由教学工具固定返回；检索摘要不能代替读取，不能生成已核验清单。',
  },
]);

export const EXPLORATION_TASK = freeze({
  title: '体验 AI 产品经理：让学生知道从哪里开始',
  roleIntro: [
    'AI 产品经理从用户要完成的任务出发，决定改什么、为什么值得做，并把结果写成团队能实施和核验的需求。',
    '日常会看使用过程、追问用户、比较方案，与设计和研发讨论时间及依赖，再检查实际输出是否满足要求。常见产出是问题简报、需求、评估记录和交接建议。',
    '下面用一段教学回放尝试这些工作。你可以自由记录观察、追问和提案，再决定是否继续五天项目；探索记录不计算职业适配分。',
  ],
  productIntro: '校园助手已经开放教学试用，帮助学生找通知、核对报名要求并整理准备清单。目前首页主要是聊天框，缺少任务示例和结果提示。你这次负责改善既有产品的首次任务体验。',
  scenario: '教学样例：小雨是本科生，想报名课程助理。她打开校园助手，看见空白聊天框，不确定助手能否处理报名通知。观察以下预先编写的回放，提出一次改进。',
  observationPrompt: '回放中，学生在哪一步犹豫或缺少信息？引用一句话或一个动作，分别写观察事实与原因假设。',
  questionPrompt: '你会向小雨、设计或研发追问什么？写下具体问题，以及回答会影响哪项判断。',
  proposalPrompt: '提出一个可在本轮完成的改进，写入口文案或操作流程、需要谁配合，以及怎样观察它是否帮助学生完成首次任务。',
  reflectionPrompt: '哪项工作你愿意继续：观察、追问、比较方案还是核查结果？结合刚才的经历写原因、困难和下一步想了解的事。',
  exampleTrace: [
    '【教学样例回放｜预先编写，非本次模型运行】小雨打开首页：“这里只有聊天框。我可以让它帮我整理报名通知吗？”',
    '小雨输入：“我想报名课程助理，要准备什么？”此时尚未提供身份或通知原文。',
    '教学示例助手：“你是本科生还是研究生？两份报名通知的要求不同。可以先确认身份，再读取适用通知。”',
    '小雨：“我是本科生。之前看见10月18日截止，后来又看到延期，应该按哪份？”',
    '教学工具步骤：读取 SIM-NOTICE-004 和 SIM-NOTICE-005，确认更新的是同一本科生报名事项，再整理准备清单。',
    '教学示例结果：申请表、课程成绩单、每周可用时间表；2026年10月20日12:00香港时间前在校园申请系统提交并保存回执，出处为 SIM-NOTICE-005。',
    '小雨：“这份清单我能核对了。首页如果有报名材料的例子，我会更早知道怎么问。”这句反馈提示一个入口假设，还需观察其他首次使用者。',
  ],
});

export const PROJECT_SCENES = freeze({
  introduction: [
    {
      id: 'intro-product', title: '加入校园助手团队', eyebrow: '教学情境 · 认识产品',
      background: './assets/narrative/bg-reception-day.webp', portrait: './assets/narrative/linlan-neutral.webp',
      speaker: '林澜', role: '产品负责人',
      lines: [
        '欢迎加入。校园助手已经开放试用，帮学生找通知、核对要求、整理准备清单。',
        '你担任 AI 产品经理，负责改善新用户的第一次任务体验。先看清问题，再和团队讨论怎么改。',
      ], actionLabel: '继续了解用户与目标',
    },
    {
      id: 'intro-target', title: '学生进来后，为什么停下？', eyebrow: '教学情境 · 用户与目标',
      background: './assets/narrative/bg-office-morning.webp', portrait: './assets/narrative/xuzhi-explaining.webp',
      speaker: '许知', role: '设计同事',
      lines: [
        '准备报名的学生打开首页，只看见聊天框。有些人不知道怎么开始，有些人拿到结果后还得自己查。',
        '目前首次任务完成率是36%。团队希望提高到50%，这轮先找出障碍，再安排验证。',
      ], actionLabel: '继续领取任务',
    },
    {
      id: 'intro-work', title: '先试一次现有助手', eyebrow: '教学情境 · 领取任务',
      background: './assets/narrative/bg-desk-day.webp', portrait: './assets/narrative/chenyu-neutral.webp',
      speaker: '陈屿', role: '研发同事',
      lines: [
        '本轮研发有两天、设计有一天。我们沿用现有工具，需要一起确定最值得做的改动。',
        '先试一次现有助手，把你看到的问题记下来。遇到不清楚的地方，直接来问我们。',
      ], actionLabel: '进入第1天工作台',
    },
  ],
  day1: [{
    id: 'day1-brief', title: '今天先把问题说清楚', eyebrow: '教学情境 · 第1天 · 问题简报',
    background: './assets/narrative/bg-office-morning.webp', portrait: './assets/narrative/linlan-listening.webp',
    speaker: '林澜', role: '产品负责人',
    lines: [
      '请结合刚才的试用和使用数据，找出一个最值得追查的问题。学生在哪一步停下了？',
      '把你看到的现象和猜测分开写。下午讨论范围时，我想听听你为什么优先处理它。',
    ], actionLabel: '查看简报并运行现有方案',
  }],
  day2: [{
    id: 'day2-research', title: '听小雨说说报名那天', eyebrow: '教学情境 · 第2天 · 用户任务研究',
    background: './assets/narrative/bg-lounge-day.webp', portrait: './assets/narrative/student-xiaoyu.webp',
    speaker: '小雨', role: '本科生 · 首次使用者',
    lines: [
      '我想报名课程助理，先看到原通知，后来又看到延期。我不确定该按哪个时间准备。',
      '打开助手时，我只问了“报名要准备什么”。你想先了解我当时怎么找通知，还是后来为什么停下？',
    ], actionLabel: '开始追问并核对资料',
  }],
  day3: [
    {
      id: 'day3-design', title: '把方案画到入口上', eyebrow: '教学情境 · 第3天 · 方案与需求',
      background: './assets/narrative/bg-meeting-day.webp', portrait: './assets/narrative/xuzhi-thinking.webp',
      speaker: '许知', role: '设计同事',
      lines: [
        '任务卡能帮学生开始，清单引导能帮他们补齐信息。根据你的研究，这次应该先改哪一处？',
        '如果改入口，先写一版标题、示例和结果提示给我看。我们一起试试学生能不能看懂。',
      ], actionLabel: '继续讨论实现约束',
    },
    {
      id: 'day3-build', title: '和研发说清楚异常情况', eyebrow: '教学情境 · 第3天 · 研发协作',
      background: './assets/narrative/bg-desk-day.webp', portrait: './assets/narrative/chenyu-questioning.webp',
      speaker: '陈屿', role: '研发同事',
      lines: [
        '用户没说身份、公告打不开、通知后来更新，这三种情况准备怎么处理？请写进需求，我们一起核对。',
        '研发时间有限。告诉我哪些必须这轮做、哪些可以后续补，再用一条任务试试你的方案。',
      ], actionLabel: '编辑需求、配置并运行',
    },
  ],
  day4: [{
    id: 'day4-evaluate', title: '同一条任务，结果有什么变化？', eyebrow: '教学情境 · 第4天 · 评估与修订',
    background: './assets/narrative/bg-meeting-day.webp', portrait: './assets/narrative/chenyu-confirming.webp',
    speaker: '陈屿', role: '研发同事',
    lines: [
      '用相同的任务试现有方案和改进方案，再对照原文核查。哪项要求补齐了，哪项仍有问题？',
      '发现问题后，先找到出错的那一步，再修改、重试。公告打不开时，助手应该告诉学生还缺什么。',
    ], actionLabel: '运行五类样本并记录核查',
  }, {
    id: 'day4-adoption', title: '入口还需要一次观察', eyebrow: '教学情境 · 第4天 · 采用验证',
    background: './assets/narrative/bg-meeting-day.webp', portrait: './assets/narrative/xuzhi-explaining.webp',
    speaker: '许知', role: '设计同事',
    lines: [
      '清单变好了，学生是否更容易开始，还需要看他们实际怎么用。你准备观察哪些首次使用者？',
      '请把观察任务、完成条件和时间安排写下来。我会配合检查入口文案和手机上的关键步骤。',
    ], actionLabel: '记录评估与采用验证计划',
  }],
  day5: [{
    id: 'day5-handoff', title: '给团队一份可执行的交接', eyebrow: '教学情境 · 第5天 · 交接与复盘',
    background: './assets/narrative/bg-office-evening.webp', portrait: './assets/narrative/linlan-serious.webp',
    speaker: '林澜', role: '产品负责人',
    lines: [
      '请说明这轮改了什么、还有什么没解决。你的发布建议需要哪些条件，后续由谁继续跟进？',
      '复盘时讲讲你改变过的一次判断：原来怎么想，听到什么意见，后来改了哪一处。',
    ], actionLabel: '完成交接并提交作品',
  }],
});
