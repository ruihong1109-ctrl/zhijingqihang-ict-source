// Authored campus-assistant scenario. The host resolves {name} from this run.
// Beats are manual: next, previous, enter the activity, or replay. No timers here.
export const SCENES = {
  incident: {
    location: '校园助手团队 · 你的工位',
    time: '第一天 · 09:00',
    bg: 'assets/narrative/bg-office-morning.webp',
    beats: [
      {
        speaker: '林岚',
        role: '产品负责人 · 你的带教',
        portrait: 'assets/narrative/linlan-serious.webp',
        text: '{name}，我是林岚，校园助手团队的产品负责人。今天你以产品经理的身份接手第一件事：核对一条待发通知。',
      },
      {
        speaker: '陈屿',
        role: '研发工程师',
        portrait: 'assets/narrative/chenyu-questioning.webp',
        text: '这条消息已经排进待发队列，可工具回执和草稿好像对不上。我把原始请求和执行记录都留在这儿了。',
      },
      {
        speaker: '林岚',
        role: '产品负责人 · 你的带教',
        portrait: 'assets/narrative/linlan-listening.webp',
        text: '先把用户请求、执行记录和待发原文放在一起。你判断哪句承诺缺了依据，再决定这条通知现在能不能发。',
      },
    ],
  },
  interview: {
    location: '洽谈区 · 学生访谈',
    time: '第一天 · 09:20',
    bg: 'assets/narrative/bg-lounge-day.webp',
    beats: [
      {
        speaker: '林岚',
        role: '产品负责人 · 你的带教',
        portrait: 'assets/narrative/linlan-listening.webp',
        text: '刚才那条消息是谁要用的？小宇负责组织活动，小夏只想知道自己要带什么。先找一位聊聊，再决定这版先帮谁。',
      },
      {
        speaker: '小宇',
        role: '受访学生 · 社团组织者',
        portrait: 'assets/narrative/student-xiaoyu.webp',
        text: '我先在备忘录写通知，再查预约系统，把没定的事标出来。你问问我平时怎么核对，再决定这版先帮谁。',
      },
    ],
  },
  lab: {
    location: '研发工位 · 规则试验台',
    time: '第一天 · 10:10',
    bg: 'assets/narrative/bg-desk-day.webp',
    beats: [
      {
        speaker: '陈屿',
        role: '研发工程师',
        portrait: 'assets/narrative/chenyu-questioning.webp',
        text: '同一句要求，抢着答、先追问和留草稿会做出不同结果。{name}，换条规则，亲手看看它哪里会越界。',
      },
      {
        speaker: '林岚',
        role: '产品负责人 · 你的带教',
        portrait: 'assets/narrative/linlan-serious.webp',
        text: '故意少给条件，再让它直接发群。规则改过就重测；也试一条条件完整的请求，看看它还能不能把活做完。',
      },
    ],
  },
  review: {
    location: '会议室 · 第一版范围评审',
    time: '第一天 · 11:00',
    bg: 'assets/narrative/bg-meeting-day.webp',
    beats: [
      {
        speaker: '许知',
        role: '产品设计师',
        portrait: 'assets/narrative/xuzhi-thinking.webp',
        text: '我是设计师许知。三天后交到同学手里的到底是什么？先讲清你要交付的东西，我再排他们最需要看的内容。',
      },
      {
        speaker: '陈屿',
        role: '研发工程师',
        portrait: 'assets/narrative/chenyu-questioning.webp',
        text: '生成和人工确认，三天能做。如果还要自动归类，就多留一天半。{name}，你来定范围，我按这个排期。',
      },
    ],
  },
  investigation: {
    location: '你的工位 · 用户会话回放',
    time: '第一天 · 13:30',
    bg: 'assets/narrative/bg-office-morning.webp',
    beats: [
      {
        speaker: '林岚',
        role: '产品负责人 · 你的带教',
        portrait: 'assets/narrative/linlan-serious.webp',
        text: '这份原型之前请一小组同学试过。有不少请求没走到我们做的功能。{name}，看看他们在哪一步停住了。',
      },
      {
        speaker: '许知',
        role: '产品设计师',
        portrait: 'assets/narrative/xuzhi-thinking.webp',
        text: '是没找到想做的事，结果不合用，还是等得不耐烦？先看他们怎么操作；我也想知道，哪种解释更站得住。',
      },
    ],
  },
  experiment: {
    location: '设计工位 · 入口试验台',
    time: '第一天 · 14:10',
    bg: 'assets/narrative/bg-desk-day.webp',
    beats: [
      {
        speaker: '许知',
        role: '产品设计师',
        portrait: 'assets/narrative/xuzhi-explaining.webp',
        text: '卡片和常驻示例都做成能点的版本了。你来改入口文字，看看同学会走到哪件事，是否符合刚才的判断。',
      },
      {
        speaker: '林岚',
        role: '产品负责人 · 你的带教',
        portrait: 'assets/narrative/linlan-listening.webp',
        text: '这轮先用剧本里的同学演练。亲手走一次，再对照回放；如果结果和你的假设对不上，可以换个判断。',
      },
    ],
  },
  development: {
    location: '研发工位 · 草稿与排期',
    time: '第一天 · 15:00',
    bg: 'assets/narrative/bg-desk-day.webp',
    beats: [
      {
        speaker: '陈屿',
        role: '研发工程师',
        portrait: 'assets/narrative/chenyu-questioning.webp',
        text: '同学写了一半，又切到另一个任务。原来的字怎么办？这里能试确认替换，也能试另开草稿，先看实际变化。',
      },
      {
        speaker: '林岚',
        role: '产品负责人 · 你的带教',
        portrait: 'assets/narrative/linlan-serious.webp',
        text: '动态排序还会多花一天半。{name}，原文怎样保留、排序这期做不做，都由你定，交付日期也会跟着变。',
      },
    ],
  },
  audit: {
    location: '测试工位 · 候选版本',
    time: '候选版交付 · 15:00',
    bg: 'assets/narrative/bg-desk-day.webp',
    beats: [
      {
        speaker: '陈屿',
        role: '研发工程师',
        portrait: 'assets/narrative/chenyu-confirming.webp',
        text: '候选版在这里。入口看起来都齐了，你试试它们实际送出什么；再带一段没写完的原文，看看切换后还在不在。',
      },
      {
        speaker: '许知',
        role: '产品设计师',
        portrait: 'assets/narrative/xuzhi-thinking.webp',
        text: '如果画面和约定对不上，把刚才怎么操作、出现了什么留给陈屿。收到修复版以后，用相同路径再走一遍。',
      },
    ],
  },
  release: {
    location: '会议室 · 发布短会',
    time: '发布决定 · 17:00',
    bg: 'assets/narrative/bg-meeting-day.webp',
    beats: [
      {
        speaker: '林岚',
        role: '产品负责人 · 你的带教',
        portrait: 'assets/narrative/linlan-serious.webp',
        text: '{name}，现在决定先给少量同学试、按范围开放，还是再等一等。把复测记录和排期放在一起，看看你能承诺到哪一步。',
      },
      {
        speaker: '陈屿',
        role: '研发工程师',
        portrait: 'assets/narrative/chenyu-confirming.webp',
        text: '这次怎么选，记录就怎么留。还没验证的判断也带上，之后看同学能不能发起任务、拿到可用结果，哪里仍会失败。',
      },
    ],
  },
};

// Optional inspection prompts, shown only after the player asks Linlan for help.
export const MENTOR = {
  incident: '先找消息里已经承诺办成的事，再看执行记录是否支持。留意通知还处在哪个状态，以及怎样避免同学收到未核实的安排。',
  interview: '如果两位同学的诉求听起来差不多，问问谁会用这份东西、现在怎么应付、哪次出了问题。先照顾一类人，看看交付物会怎样变化。',
  lab: '同一条请求换规则再试，对照输入缺什么、输出补了什么、有没有越过授权。改规则后重新检查当前版本；条件完整时也应有可用产出。',
  review: '先想清楚三天后一定要交到用户手上的东西，再看附加功能要多花多少时间。范围的选择要能对应交付和排期；有想法就用自己的话说。',
  investigation: '把至少两段会话看到结束，找出用户在哪一步停下、回头或改了问法。比较几种可能的解释，暂时留一个假设，下一场再找证据检验。',
  experiment: '只看入口文字，猜会拿到什么，再实际试一次，把这个判断与回放对照。决定用哪版前，核对回放和亲手试用是否对应当前入口文字。',
  development: '留一段容易认出来的原文，再切换任务，观察取消、替换或另开草稿后它留在哪里。改过保护方式要再试；也看看排序是否改变了排期。',
  audit: '分别留意入口表示的任务和实际产出，以及切换前后的原文。操作后才有可报告的证据；收到新版本，用相同路径再核对这两处。',
  release: '对照当前版本的复测、已定范围和实际排期，想想谁会先收到这版，还有什么需要观察。记录可以导出，想补充理由时再添附注。',
};
