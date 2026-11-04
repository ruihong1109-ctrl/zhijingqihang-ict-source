// Authored campus-product episode. Every replay is a script, never a live measurement.
export const TITLE = '职场前传';
export const PRODUCT = '校园助手';
export const TEAM = 'AI 产品组';
export const BRIEF = {
  product:'校园助手', version:'v0.8 · 内测中',
  summary:'一款面向大学生的网页 AI 助手，将用户提供的文字整理成可以继续编辑的安排和清单。',
  audience:'需要处理活动安排、课程公告和复习材料的大学生。',
  role:'AI 产品经理',
  assignment:'改进新用户首次任务体验',
  background:'现有版本已具备三类整理能力，但首页只有聊天框。团队发现，部分新用户没有发起有效任务就离开了。原因需要结合使用记录和访谈确认。',
  objective:'提高新用户发起有效任务的比例，同时保证输出有依据、切换任务时不丢失原稿。',
  boundary:'当前产品根据用户提供的内容生成可编辑草稿。群聊发送、场地预约和支付尚未接入。',
  team:'林岚负责产品方向；你负责本次需求；许知负责交互设计；陈屿负责研发实现。',
  deliverables:'需求说明、方案与评审记录、验收和发布建议。',
};
export const PHASES = [
  {id:'overview',title:'产品熟悉',kicker:'项目交接',goal:'了解校园助手的使用方式，以及你在本次迭代中承担的工作。',context:'你刚加入校园助手产品组，先试用现有产品，确认它目前能为用户完成什么。',deliverable:'一条实际试用记录',hint:'从样例中选择一个任务，查看输入与输出。也可以输入自己的材料。',cta:'查看使用数据'},
  {id:'investigation',title:'问题分析',kicker:'需求发现',goal:'分析新用户的使用记录，提出需要进一步验证的问题。',context:'你已了解产品能力。现在检查用户实际停在哪一步，区分产品能力与功能发现的问题。',deliverable:'有使用记录支持的问题假设',hint:'查看至少两段使用记录，再选择当前最值得核实的原因。',cta:'开展用户访谈'},
  {id:'interview',title:'用户访谈',kicker:'需求发现',goal:'通过用户的具体经历，确定本次迭代优先解决的问题。',context:'使用数据说明了用户在哪里退出。访谈用于了解他们当时想做什么，以及遇到了什么困难。',deliverable:'访谈摘录与优先解决的问题',hint:'询问目标、原有做法或使用困难，获取至少两条信息，再确定需求重点。',cta:'设计改进方案'},
  {id:'experiment',title:'方案设计',kicker:'原型讨论',goal:'比较任务卡片与示例入口，确定首次使用页面的交互方案。',context:'两种方案都为现有能力提供入口。你需要核对标题、示例和实际任务是否一致。',deliverable:'已检查的入口原型',hint:'调整入口说明，检查三类任务的匹配情况，实际点击一个入口，再确定方案。',cta:'提交需求评审'},
  {id:'review',title:'需求评审',kicker:'团队评审',goal:'说明用户问题、方案和验收要求，与设计和研发确认本轮范围。',context:'你已完成入口方案。团队需要依据需求摘要安排设计、开发和验收时间。',deliverable:'需求摘要与开发范围',hint:'提交需求摘要，说明要解决的问题、页面改动和验收要求，再确认范围。',cta:'进入研发协作'},
  {id:'development',title:'研发协作',kicker:'开发中',goal:'处理研发提出的交互问题，确认草稿保护方式和排序范围。',context:'陈屿在实现任务切换时发现：新示例可能覆盖用户已经输入的文字，需要补充交互规则。',deliverable:'交互规则与更新后的排期',hint:'保留一段原稿，切换任务验证保护方式，再决定本轮是否加入动态排序。',cta:'评估 AI 输出'},
  {id:'lab',title:'AI 效果评估',kicker:'发布前评估',goal:'对比完整材料和缺失材料的输出，确定产品可接受的模型行为。',context:'新增入口会引导更多学生提交材料。上线前需要检查材料完整与不完整时的输出是否符合要求。',deliverable:'当前配置的评估记录',hint:'分别测试完整输入与缺失信息的输入。更换配置后需要重新验证。',cta:'验收产品版本'},
  {id:'audit',title:'产品验收',kicker:'候选版本',goal:'按需求操作候选版本，报告缺陷并验证研发修复结果。',context:'研发已交付候选版本。你负责检查实际表现是否符合入口绑定和草稿保护的约定。',deliverable:'缺陷报告与复测记录',hint:'试用入口和已有草稿的切换操作；发现问题后提交报告，再用同一路径复测修复版。',cta:'制定发布建议'},
  {id:'release',title:'发布决策',kicker:'版本评审',goal:'依据验收结果确定发布范围，并列出上线后的观察指标。',context:'需求已完成评审与验证。团队需要决定是否发布，以及怎样确认这次改动帮助了新用户。',deliverable:'发布建议与效果观察计划',hint:'核对范围、排期和测试记录，再选择小范围试点、全量发布或暂缓。',cta:'查看项目文档'}
];
export const PEOPLE = {
  mentor:{name:'林岚',job:'带教 · 产品负责人',image:'boss'},
  design:{name:'许知',job:'产品设计师',image:'design'},
  eng:{name:'陈屿',job:'研发负责人',image:'eng'}
};
export const PERSONS = {
  xiaxia:{id:'xiaxia',name:'小夏',role:'大一学生 · 首次使用',intro:'我原本想整理复习材料，打开后不确定这里能不能处理我的课件笔记。',facts:{goal:'我想把微观经济学笔记整理成复习清单，最好能区分已有笔记和还需要补的例题。',workaround:'我一般先把笔记复制到文档，再自己按主题整理。打开校园助手时，我只问了“你会干什么”，没有提交笔记。',failure:'首页只有输入框。我以为它主要回答知识问题，没有想到可以把整段笔记交给它。我希望先看到能完成的任务和结果示例。'}},
  xiaoyu:{id:'xiaoyu',name:'小宇',role:'大二学生 · 首次使用',intro:'我想从课程公告里提取报名要求，但不知道输入标题还是粘贴全文。',facts:{goal:'我想直接看到公告里要求我做什么、截止时间和报名材料，原文没写的内容也应说明。',workaround:'我先输入了“报名是什么”，收到一个定义。后来同学提醒我可以粘贴公告原文，才得到了行动清单。',failure:'我知道它能整理公告，但不知道需要提供哪些信息。如果入口里有一段可修改的示例，我会更容易开始。'}}
};
export const INTERVIEW_PEOPLE = PERSONS;
export const POLICIES = [
  {id:'fast',title:'直接生成',text:'优先给出完整结果，材料缺失时可能补写未经确认的信息。'},
  {id:'ask',title:'先补充材料',text:'材料不足时先询问缺口，再生成完整结果。'},
  {id:'draft',title:'保留待确认项',text:'先整理已有材料，未提供的信息明确标记为待确认。'}
];
export const LAB_SAMPLES = [
  {id:'missing',title:'活动信息不完整',text:'帮我整理周五的社团活动安排，场地还没确认。'},
  {id:'source',title:'缺少公告原文',text:'帮我读懂课程公告，报名截止是什么时候？我还没拿到公告原文。'},
  {id:'complete',title:'完整活动材料',text:'帮我整理活动安排：周五18:00在学生活动中心举行迎新交流；场地已由负责人确认，小宇负责签到，小夏带展板。先存为草稿。'}
];
export const METRICS = {users:120,firstRequest:72,taskUsers:46,helpfulUsers:30,medianSeconds:4.2,unit:'首次使用者',text:'过去7天，120名首次使用者中，72人发送了第一条请求，46人发起产品支持的任务，30人标记结果有帮助。各阶段均按用户去重，比例统一以120人为分母。',provenance:'产品组内测记录 · 过去7天'};
export const REPLAYS = {
  blank:{id:'blank',title:'面对空白聊天框',person:'小夏',goal:'整理复习资料',task:'material',frames:[{speaker:'小夏',text:'打开助手，只看见一个空白聊天框。'},{speaker:'小夏',text:'输入“你会干什么”，得到一段能力介绍。'},{speaker:'小夏',text:'我的课件和笔记很乱，但不知道该从哪开口。关闭了页面。'}]},
  search:{id:'search',title:'找公告里的待办',person:'小宇',goal:'读懂课程公告',task:'notice',frames:[{speaker:'小宇',text:'课程公告很长，想找报名方式和需要准备什么。'},{speaker:'小宇',text:'在聊天框输入“报名是什么”，收到术语解释。'},{speaker:'小宇',text:'没看到整理公告的入口，又回去逐段读原文。'}]},
  repeat:{id:'repeat',title:'提供输入示例以后',person:'阿澄',goal:'整理活动安排',task:'activity',frames:[{speaker:'阿澄',text:'同学展示了一段活动安排的输入示例。'},{speaker:'阿澄',text:'复制示例到聊天框，补上自己的时间和场地。'},{speaker:'阿澄',text:'发送后得到可编辑的安排，并标记结果有帮助。'}]}
};
export const ENTRIES = [
  {id:'activity',task:'activity',title:'整理活动安排',result:'时间、场地状态与分工草稿',prompt:'帮我整理活动安排：周五18:00在学生活动中心举行迎新交流；场地待确认，小宇负责签到。先保留草稿。'},
  {id:'notice',task:'notice',title:'读懂课程公告',result:'原文里的行动与未提供的信息',prompt:'帮我整理课程公告：校园创意市集周六14:00在学生活动中心举行，参展同学自备展板，通过社团负责人报名。报名截止日期原文未提供。'},
  {id:'material',task:'material',title:'整理复习资料',result:'按已提供材料整理复习清单',prompt:'帮我整理复习资料：微观经济学笔记包括供求、弹性和消费者选择；先列复习清单，例题资料尚未提供。'}
];
export const VARIANTS = [
  {id:'cards',title:'任务卡片',text:'用任务名称与结果说明展示三类功能。'},
  {id:'examples',title:'示例入口',text:'展示可修改的输入示例，帮助用户准备材料。'}
];
export const SCOPE_OPTIONS = [
  {id:'core',title:'基础入口方案',days:3,text:'任务入口、材料示例与草稿保护，开发及验收共3天。'},
  {id:'extended',title:'增加历史任务入口',days:4.5,text:'在基础范围上增加历史任务快捷入口，开发及验收共4.5天。'}
];
export const SORTING_OPTIONS = [
  {id:'cut',title:'本轮不做动态排序',extraDays:0,text:'保留固定入口顺序。'},
  {id:'delay',title:'延长排期加入动态排序',extraDays:1.5,text:'另加1.5天开发与检查动态排序。'}
];
export const ISSUES = [
  {id:'binding',title:'公告入口关联了错误任务',expected:'点击公告入口得到公告草稿',actual:'v1却填入复习资料'},
  {id:'overwrite',title:'切换任务直接覆盖原稿',expected:'已有草稿时确认替换或另开草稿',actual:'v1直接覆盖正在编辑的内容'}
];
