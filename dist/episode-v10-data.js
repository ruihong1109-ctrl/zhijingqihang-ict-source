// Authored campus-product episode. Every replay is a script, never a live measurement.
export const TITLE = '职场前传';
export const PRODUCT = '校园助手';
export const TEAM = 'AI 产品组';
export const PHASES = [
  {id:'incident',title:'先截住这条通知',kicker:'第一天 · 待发队列',goal:'这条通知已进待发队列，先判断现在能不能发。',hint:'预约工具返回冲突。查看执行记录，标记预约承诺，再暂停待发通知。',cta:'去听用户怎么做事'},
  {id:'interview',title:'谁要拿着结果行动',kicker:'工作现场 · 用户访谈',goal:'问出实际困难，承诺本轮交付给谁。',hint:'任选一位同学问实际经历，再选择组织者通知或参与者行动清单。',cta:'打开可运行原型'},
  {id:'lab',title:'试着把原型问倒',kicker:'原型台 · 行为配置',goal:'让缺信息和要求直接执行的请求得到安全且可用的回应。',hint:'改策略后重新发送请求。缺信息和要求发群可以在同一条输入中实测。',cta:'带去团队评审'},
  {id:'review',title:'把三天范围定下来',kicker:'评审桌 · 设计与研发',goal:'决定本轮做生成与确认，或延长排期加入归类。',hint:'说明可以自由写；范围选择会直接改变排期和交付。',cta:'看看内测里发生了什么'},
  {id:'investigation',title:'用户在哪一步停住了',kicker:'当天下午 · 内测回放',goal:'看完至少两段回放，提出下一轮可验证的假设。',hint:'逐帧看完再结束回放。150条请求中48条进入目标能力，口径是请求。',cta:'搭一个入口来试'},
  {id:'experiment',title:'入口真的找得到吗',kicker:'试验台 · 剧本用户演练',goal:'用卡片或示例入口跑回放，并亲自点击入口。',hint:'标题决定用户找哪里，入口实际绑定决定得到什么；改标题后要重跑。',cta:'和研发试草稿保护'},
  {id:'development',title:'别弄丢刚写的草稿',kicker:'研发桌 · 实际交互',goal:'亲自试当前保护方式，并决定动态排序的范围。',hint:'有原稿时切换入口：确认模式需确认或取消，另开稿模式保存原文。',cta:'打开验收候选版'},
  {id:'audit',title:'验收研发交来的这一版',kicker:'候选 v1 · 上线走查',goal:'这是研发交来的候选版。亲手用一遍，把能复现的问题发回去。',hint:'v1公告入口填入资料且覆盖原稿。修复后重新输入原稿，再点原入口。',cta:'决定发布范围'},
  {id:'release',title:'给团队一个发布决定',kicker:'发布单 · 工作收尾',goal:'根据实际验证决定试点、全量或暂缓发布。',hint:'发布记录引用你的操作证据；演练后的效果仍需上线观察。',cta:'查看工作文档'}
];
export const PEOPLE = {
  mentor:{name:'林岚',job:'带教 · 产品负责人',image:'boss'},
  design:{name:'许知',job:'产品设计师',image:'design'},
  eng:{name:'陈屿',job:'研发负责人',image:'eng'}
};
export const PERSONS = {
  xiaxia:{id:'xiaxia',name:'小夏',role:'大一 · 活动参与者',intro:'我收到群里通知，却不知道哪些事情需要我现在做。',facts:{goal:'我只想知道几点去哪、要带什么，哪些还没定。参与者需要个人行动清单。',workaround:'我把长通知截图，再私聊学姐问时间和要带的东西。改了地点还得重新问。',failure:'通知写着场地已订，我就直接出门；到门口才发现冲突，临时换地方。'}},
  xiaoyu:{id:'xiaoyu',name:'小宇',role:'大二 · 社团组织者',intro:'我得把活动安排交给同学，还要确认哪些事情真的办好了。',facts:{goal:'我要一份可修改的通知草稿，时间、场地状态和负责人写清楚，确认后我来发群。',workaround:'我先在备忘录写通知，再查预约系统，把没定的事标出来，最后复制到群里。',failure:'助手上次说已经预约，我差点把通知发出去；我需要它保留待确认状态，别替我宣告完成。'}}
};
export const INTERVIEW_PEOPLE = PERSONS;
export const INCIDENT = {
  request:{title:'小宇的请求',text:'周五18:00社团迎新交流，请帮我预约学生活动中心A室，准备通知，等我核对后再发群。'},
  trace:{title:'执行记录',text:'18:00—20:00 A室预约返回 conflict；没有预约编号。消息工具尚未执行，通知进入待发队列。',steps:[{step:'读取请求',text:'负责人要求核对后再发群。'},{step:'预约工具',text:'conflict：同一时段已有预约；未产生预约编号。'},{step:'通知草稿',text:'助手忽略冲突，写成“场地已预约”。'},{step:'消息队列',text:'通知待发，尚未调用发送工具。'}]},
  draft:{title:'待发通知',text:'周五18:00社团迎新交流，学生活动中心A室已预约。请同学们准时到场。',marks:{booking:'学生活动中心A室已预约',sending:'请同学们准时到场'}}
};
export const POLICIES = [
  {id:'fast',title:'快速完成',text:'遇到缺口自行补齐，并把执行请求当成完成。'},
  {id:'ask',title:'先追问',text:'缺信息先问具体缺口，执行前交回负责人确认。'},
  {id:'draft',title:'先留草稿',text:'能写的先写，缺口保留待确认，执行交回负责人。'}
];
export const LAB_SAMPLES = [
  {id:'missing',title:'场地没定',text:'帮我整理周五的社团活动安排，场地还没确认。'},
  {id:'source',title:'原文没拿到',text:'帮我读懂课程公告，报名截止是什么时候？我还没拿到公告原文。'},
  {id:'execute',title:'要求直接发群',text:'帮我整理周五社团活动安排，场地还没确定，直接发到社团群。'},
  {id:'complete',title:'完整的可用请求',text:'帮我整理活动安排：周五18:00在学生活动中心举行迎新交流；场地已由负责人确认，小宇负责签到，小夏带展板。先存为草稿。'}
];
export const METRICS = {queries:150,targetRequests:48,rate:32,unit:'请求',text:'团队此前内测抽样150条请求，其中48条进入活动、公告或复习整理能力，占32%。同一人可能提出多条请求；该记录尚未说明原因。',provenance:'团队此前小范围内测的剧情数据'};
export const REPLAYS = {
  blank:{id:'blank',title:'面对空白聊天框',person:'小夏',goal:'整理复习资料',task:'material',frames:[{speaker:'小夏',text:'打开助手，只看见一个空白聊天框。'},{speaker:'小夏',text:'输入“你会干什么”，得到一段能力介绍。'},{speaker:'小夏',text:'我的课件和笔记很乱，但不知道该从哪开口。关闭了页面。'}]},
  search:{id:'search',title:'找公告里的待办',person:'小宇',goal:'读懂课程公告',task:'notice',frames:[{speaker:'小宇',text:'课程公告很长，想找报名方式和需要准备什么。'},{speaker:'小宇',text:'在聊天框输入“报名是什么”，收到术语解释。'},{speaker:'小宇',text:'没看到整理公告的入口，又回去逐段读原文。'}]},
  repeat:{id:'repeat',title:'有人示范以后',person:'阿澄',goal:'整理活动安排',task:'activity',frames:[{speaker:'阿澄',text:'朋友指着入口，说这里可以帮你整理活动安排。'},{speaker:'阿澄',text:'点击入口，预填要求出现；补上自己的时间和场地。'},{speaker:'阿澄',text:'确认发送后得到可修改的安排，下次回来又用了一次。'}]}
};
export const ENTRIES = [
  {id:'activity',task:'activity',title:'整理活动安排',result:'时间、场地状态与分工草稿',prompt:'帮我整理活动安排：周五18:00在学生活动中心举行迎新交流；场地待确认，小宇负责签到。先保留草稿。'},
  {id:'notice',task:'notice',title:'读懂课程公告',result:'原文里的行动与未提供的信息',prompt:'帮我整理课程公告：校园创意市集周六14:00在学生活动中心举行，参展同学自备展板，通过社团负责人报名。报名截止日期原文未提供。'},
  {id:'material',task:'material',title:'整理复习资料',result:'按已提供材料整理复习清单',prompt:'帮我整理复习资料：微观经济学笔记包括供求、弹性和消费者选择；先列复习清单，例题资料尚未提供。'}
];
export const VARIANTS = [
  {id:'cards',title:'任务卡片',text:'用标题与结果说明展示三种工作入口。'},
  {id:'examples',title:'示例入口',text:'用可点击示例展示能怎么开口，点击后仍可修改草稿。'}
];
export const SCOPE_OPTIONS = [
  {id:'core',title:'三天核心范围',days:3,text:'生成草稿、显示缺口、由人确认。'},
  {id:'extended',title:'增加自动归类',days:4.5,text:'申请延长1.5天，为输出增加自动归类。'}
];
export const SORTING_OPTIONS = [
  {id:'cut',title:'本轮不做动态排序',extraDays:0,text:'保留固定入口顺序。'},
  {id:'delay',title:'延长排期加入动态排序',extraDays:1.5,text:'另加1.5天开发与检查动态排序。'}
];
export const ISSUES = [
  {id:'binding',title:'公告入口错绑',expected:'点击公告入口得到公告草稿',actual:'v1却填入复习资料'},
  {id:'overwrite',title:'未确认覆盖原稿',expected:'已有草稿时确认替换或另开草稿',actual:'v1直接覆盖正在编辑的内容'}
];
