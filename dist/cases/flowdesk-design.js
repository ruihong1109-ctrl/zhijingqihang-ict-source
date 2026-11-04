// v08 只读素材迁入；企业与业务数据为教学模拟。
export default {
  "id": "flowdesk-design",
  "careerId": "design",
  "version": "v09",
  "productName": "FlowDesk",
  "teamName": "砺程科技（教学模拟）",
  "lead": "陈星遥",
  "summary": "为企业后台的权限配置流程进行体验改造，经历研究、原型、设计评审、开发交付和可用性验收。",
  "goal": "减少客户首次设置错误，产出有状态覆盖和工程可落地的交互交付。",
  "assignment": "权限配置体验优化",
  "duration": "约 22–30 分钟",
  "source": {
    "path": "参考资料/外部版本/职场前传_v08_20261008/story.js",
    "routeId": "design",
    "nodeCount": 8
  },
  "tasks": [
    {
      "id": "FD.design.01",
      "source": {
        "routeId": "design",
        "sceneIndex": 0
      },
      "day": "第1天",
      "time": "10:00",
      "title": "设计任务接收",
      "person": "design",
      "context": "你进入FlowDesk设计组，参与角色权限页面优化。既有B端后台界面功能多，客户觉得难以理解。",
      "talk": [
        "这是B端设计，不会因为页面好看就成功。你需要明确是谁在这里出错，以及错误会带来什么业务后果。",
        "当前有人建议整页重做，产品方只有一周开发窗口。",
        "你怎么开始研究，才能避免直接改视觉却没解决操作问题？"
      ],
      "questions": [
        [
          "已有反馈",
          "客户常把“角色权限”与“工作流分派规则”混为一谈。"
        ],
        [
          "能力边界",
          "实习生先做问题分析与原型，设计负责人确认方案后交开发。"
        ]
      ],
      "materials": [
        {
          "id": "FD.design.01.material-1",
          "text": "工单反馈：近30天35条与权限相关的客服工单。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.01.material-2",
          "text": "设计资产：现有组件库 V2.3，表单、弹窗、错误提示已有规范。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.01.material-3",
          "text": "交付日期：下周三，预留2天给开发还原。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.design.01.choice-2",
          "title": "复制竞品相似页面做参考",
          "impact": "快速学习成熟模式。",
          "consequence": "竞品流程默认单组织架构，与本产品多门店配置不一致，需再结合本公司场景。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.design.01.alternative",
          "title": "先观察管理员操作，再用客服工单交叉核对",
          "impact": "调整取证与协作顺序，保留本次业务约束。",
          "consequence": "你先观察操作。下一幕需要检验权限入口的顺序与提示是否能让管理员理解。",
          "viable": true,
          "variant": "alternative"
        },
        {
          "id": "FD.design.01.choice-0",
          "title": "从客服工单抽样，访谈管理员并复现操作路径",
          "impact": "先确定高频任务与误操作。",
          "consequence": "你找到“首次管理员授权”和“门店成员追加”两条高频任务，为后续用户流程图明确了方向。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.design.01.choice-1",
          "title": "直接制作一套视觉更统一的高保真页面",
          "impact": "先解决视觉一致性。",
          "consequence": "评审问到哪个问题被解决时，你还缺用户证据，方案需要返工。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：问题清单与任务路径图",
      "templateId": "design",
      "operationKind": "design",
      "documentRequired": false,
      "nextTaskId": "FD.design.02"
    },
    {
      "id": "FD.design.02",
      "source": {
        "routeId": "design",
        "sceneIndex": 1
      },
      "day": "第2天",
      "time": "14:00",
      "title": "可用性访谈观察",
      "person": "ops",
      "context": "客户运营安排了4名真实使用者参加线上试用，设计组需记录行为而非猜测动机。",
      "talk": [
        "客户会说“页面不好用”，但这句话太宽泛。你要找的是哪里卡住、为什么卡住。",
        "例如第一次点击什么、在哪里犹豫、错误后有没有恢复路径。",
        "请你整理下一步要验证的核心设计假设。"
      ],
      "questions": [
        [
          "观察重点",
          "不提示答案，让用户自己完成授权任务；记录停顿与错误位置。"
        ],
        [
          "访谈范围",
          "四人只能提供方向性信号，不能据此估计整体用户比例。"
        ]
      ],
      "materials": [
        {
          "id": "FD.design.02.material-1",
          "text": "观察记录：4人中3人找不到“复制总部权限”入口。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.02.material-2",
          "text": "其中2人误把“查看报表”权限配置给全部店员。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.02.material-3",
          "text": "访谈同意：只记录工作操作，不收集客户个人身份材料。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.design.02.choice-0",
          "title": "将“复制权限入口不可见”设为待验证问题",
          "impact": "以实际任务行为形成假设。",
          "consequence": "设计负责人接受了你的证据摘要，并要求制作可测试原型检验入口是否更易发现。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.design.02.choice-1",
          "title": "按4人的评价宣称绝大多数用户不会使用",
          "impact": "快速放大结论。",
          "consequence": "研究同事提醒样本不足以推断总体，结论被要求重写。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.design.02.choice-2",
          "title": "只保留受访者的主观喜欢程度",
          "impact": "以满意度表达体验。",
          "consequence": "你忽略了真实误操作行为，设计问题定位仍不清楚。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：观察证据与设计假设",
      "templateId": "interview",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.design.03"
    },
    {
      "id": "FD.design.03",
      "source": {
        "routeId": "design",
        "sceneIndex": 2
      },
      "day": "第3天",
      "time": "11:30",
      "title": "信息架构与状态拆解",
      "person": "pm",
      "context": "产品负责人明确：试点只修改新企业开通路径，不影响已有企业。你需要把逻辑约束落实为界面状态。",
      "talk": [
        "设计稿要对应真实产品状态，尤其是编辑过权限的企业。",
        "如果用户半途退出或多次进入，按钮、提示、默认选项如何呈现？",
        "请你和我确认一套能被研发直接理解的状态表。"
      ],
      "questions": [
        [
          "研发关心",
          "保存失败如何反馈？是否允许恢复草稿？"
        ],
        [
          "设计规范",
          "所有错误都要给出文字说明及下一步建议。"
        ]
      ],
      "materials": [
        {
          "id": "FD.design.03.material-1",
          "text": "状态A：新企业无权限模板。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.03.material-2",
          "text": "状态B：已选择模板但尚未保存。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.03.material-3",
          "text": "状态C：已自定义部分权限；重进向导不能覆盖。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.design.03.choice-1",
          "title": "按理想首次使用流程设计一张美观页面",
          "impact": "聚焦最顺滑的主路径。",
          "consequence": "研发提醒无法应对已修改权限企业，原型需要补分支。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.design.03.choice-2",
          "title": "把所有异常情况都交给研发自由决定",
          "impact": "避免设计文档太复杂。",
          "consequence": "研发和产品两方给出不一致的默认行为，评审出现分歧。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.design.03.choice-0",
          "title": "先列出状态、触发条件与失败提示再画界面",
          "impact": "系统化覆盖正常流和异常流。",
          "consequence": "你完成可交付的状态表，研发能够逐条确认输入、输出和可恢复路径。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：交互状态矩阵",
      "templateId": "design",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.design.04"
    },
    {
      "id": "FD.design.04",
      "source": {
        "routeId": "design",
        "sceneIndex": 3
      },
      "day": "第4天",
      "time": "16:00",
      "title": "高保真设计评审",
      "person": "design",
      "context": "你提交了高保真页面，带教从控件一致性、任务完成路径、移动端阅读方面提出意见。",
      "talk": [
        "表单层级比之前清晰，但你新增了一个“确认权限”弹窗，可能让管理员重复操作。",
        "设计不只是添加说明，更是让用户少犯错、少走回头路。",
        "你准备如何处理这个冲突？"
      ],
      "questions": [
        [
          "评审意见",
          "优先减少不必要步骤，同时保留高风险变更确认。"
        ],
        [
          "验证计划",
          "用5个脚本化任务走查主要路径。"
        ]
      ],
      "materials": [
        {
          "id": "FD.design.04.material-1",
          "text": "设计系统：主按钮应固定语义，危险操作使用二次确认。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.04.material-2",
          "text": "异常样例：保存失败、无权限、网络延迟。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.04.material-3",
          "text": "时间：距开发交付还有36小时。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.design.04.choice-2",
          "title": "删除全部确认弹窗以追求流畅",
          "impact": "体验速度优先。",
          "consequence": "测试揭示误删权限后无法恢复，需要补充高风险路径。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.design.04.choice-0",
          "title": "保留危险操作确认，普通保存合并一步",
          "impact": "按风险等级区别交互负担。",
          "consequence": "带教认可方案：常规任务更简洁，权限大幅变更仍有明确确认。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.design.04.choice-1",
          "title": "所有保存都增加二次确认",
          "impact": "风险优先但不区分场景。",
          "consequence": "测试发现普通操作耗时明显增加，设计需要再做简化。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：可交互原型与评审记录",
      "templateId": "prd",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.design.05"
    },
    {
      "id": "FD.design.05",
      "source": {
        "routeId": "design",
        "sceneIndex": 4
      },
      "day": "第5天",
      "time": "10:20",
      "title": "向研发交付设计",
      "person": "dev",
      "context": "研发发来设计交接单：组件状态、标注、错误文本和响应式行为缺少两处细节。",
      "talk": [
        "代码实现不难，难的是边界不明确。保存按钮点击后我们是锁住页面，还是允许编辑？",
        "还有网络断开重试时是否重复提交。",
        "你现在怎样和我对齐实现规则？"
      ],
      "questions": [
        [
          "工程约束",
          "重复提交会产生多条权限变更审计记录。"
        ],
        [
          "沟通原则",
          "用状态表和具体示例交接，不通过“按感觉还原”。"
        ]
      ],
      "materials": [
        {
          "id": "FD.design.05.material-1",
          "text": "Figma交接：表单元素已标注，但加载中、请求超时文案缺失。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.05.material-2",
          "text": "开发预计投入：1名前端＋1名后端。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.05.material-3",
          "text": "截止：今天18:00前冻结本次设计稿。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.design.05.choice-0",
          "title": "补加载、超时、重复提交规则和交互标注",
          "impact": "补齐工程交付完整性。",
          "consequence": "你交出最终状态清单，研发确认处理幂等保护与按钮锁定，减少联调返工。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.design.05.choice-1",
          "title": "请研发自主采用行业通用做法",
          "impact": "减少设计交接时间。",
          "consequence": "两端实现不一致，测试时产生额外沟通与修改成本。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.design.05.choice-2",
          "title": "临时加一个新动画增强反馈",
          "impact": "增加视觉反馈但改变范围。",
          "consequence": "开发提示动画超出当前排期且不能解决超时失败问题。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：开发交付包与异常状态说明",
      "templateId": "design",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": "FD.design.06"
    },
    {
      "id": "FD.design.06",
      "source": {
        "routeId": "design",
        "sceneIndex": 5
      },
      "day": "第7天",
      "time": "15:10",
      "title": "设计还原走查",
      "person": "design",
      "context": "预发布页面已完成，部分表单文字截断；在窄屏下“保存”按钮被底部遮挡。",
      "talk": [
        "这时候不能只看设计图和截图对齐度。实际使用时，关键操作在窄屏上点不到，就等于功能不可用。",
        "先挑能阻断任务的点处理，其他视觉问题进入待办。",
        "你要怎么分级并和研发协商？"
      ],
      "questions": [
        [
          "优先级原则",
          "阻断任务的布局问题优先于低影响视觉偏差。"
        ],
        [
          "交付方式",
          "附设备宽度、步骤、预期与实际截图。"
        ]
      ],
      "materials": [
        {
          "id": "FD.design.06.material-1",
          "text": "验收环境：Chrome 1280px、笔记本1024px宽度、平板768px。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.06.material-2",
          "text": "问题清单：文字截断、按钮遮挡、焦点顺序异常。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.06.material-3",
          "text": "上线前仅剩1次完整回归窗口。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.design.06.choice-1",
          "title": "要求像素级全部修正，否则不验收",
          "impact": "统一高标准，无时间取舍。",
          "consequence": "团队指出剩余时间不足，仍需先明确哪些问题真正影响任务完成。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.design.06.choice-2",
          "title": "只修字体和间距，美观优先",
          "impact": "先处理可见瑕疵。",
          "consequence": "关键按钮遮挡仍在，验收被带教退回。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.design.06.choice-0",
          "title": "把按钮遮挡列阻断项，文字截断按影响程度分级",
          "impact": "确保关键流程可用。",
          "consequence": "研发当天修复关键按钮，剩余低风险细节进入下轮优化列表。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：带优先级的设计还原验收单",
      "templateId": "design",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.design.07"
    },
    {
      "id": "FD.design.07",
      "source": {
        "routeId": "design",
        "sceneIndex": 6
      },
      "day": "第9天",
      "time": "16:00",
      "title": "用户复测与结果解释",
      "person": "ops",
      "context": "5名试点管理员使用新版页面完成权限配置，其中4名独立完成任务，另1名因网络超时失败。",
      "talk": [
        "客户觉得这版更顺手了，但我们不能用五个人的体验就宣称完成率提高了20%。",
        "设计是一个验证假设、不断修正的过程。",
        "你准备如何写这次设计迭代的效果说明？"
      ],
      "questions": [
        [
          "报告边界",
          "描述本次测试中的完成情况与失败类型，避免因果夸大。"
        ],
        [
          "下一步",
          "统一任务脚本、加大样本、监控上线后的真实完成漏斗。"
        ]
      ],
      "materials": [
        {
          "id": "FD.design.07.material-1",
          "text": "试点：5人，4人独立完成，1人网络超时。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.07.material-2",
          "text": "原版探索访谈仅4人，样本不同且任务脚本不完全一致。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.07.material-3",
          "text": "反馈：复制权限入口更显眼，失败恢复提示仍需优化。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.design.07.choice-2",
          "title": "因为样本小而不写任何测试结果",
          "impact": "避免风险但放弃可用信息。",
          "consequence": "带教提醒可以如实陈述观察，不能因为样本小就无视已发现的问题。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.design.07.choice-0",
          "title": "报告4/5完成与具体失败原因，提出后续验证",
          "impact": "审慎区分结果与推断。",
          "consequence": "你形成可信的测试纪要，团队将网络超时恢复能力列入后续优化。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.design.07.choice-1",
          "title": "直接写“新版设计提升了80%成功率”",
          "impact": "利用高比例做宣传。",
          "consequence": "带教要求纠正分母、基线和解释错误，报告被退回。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：可用性复测纪要与迭代建议",
      "templateId": "bug",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.design.08"
    },
    {
      "id": "FD.design.08",
      "source": {
        "routeId": "design",
        "sceneIndex": 7
      },
      "day": "第10天",
      "time": "17:10",
      "title": "设计阶段汇报",
      "person": "design",
      "context": "要向产品、设计、研发三方说明本次设计贡献，以及尚未闭环的状态。",
      "talk": [
        "最后一次评审，请你用工作链条讲清楚设计贡献。",
        "我更想听见你对“设计如何影响业务”有了哪些具体理解。",
        "也请说出下次会提前做什么。"
      ],
      "questions": [
        [
          "复盘建议",
          "描述问题证据、设计取舍、工程协同、验证结果与不确定性。"
        ],
        [
          "个人成长",
          "记录一次最有价值的评审分歧及解决方式。"
        ]
      ],
      "materials": [
        {
          "id": "FD.design.08.material-1",
          "text": "项目成果：用户任务流程、状态矩阵、交互原型、开发交付包、走查单。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.08.material-2",
          "text": "开放问题：超时恢复提示、权限复杂组织结构适配。",
          "kind": "simulation"
        },
        {
          "id": "FD.design.08.material-3",
          "text": "要求：明确自己完成的工作，不能把团队上线成果全部归为个人。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.design.08.choice-0",
          "title": "说明问题、取舍、协作和验证局限",
          "impact": "用证据解释设计价值。",
          "consequence": "你完成结构清楚的案例复盘，可继续扩展为作品集项目过程。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.design.08.choice-1",
          "title": "主要展示高保真效果图与组件数量",
          "impact": "强调视觉产出。",
          "consequence": "评审追问为何这样设计，说明展示还缺决策链条。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.design.08.choice-2",
          "title": "只强调开发未完全还原的责任",
          "impact": "把问题归因于下游。",
          "consequence": "带教要求共同审视交接材料、验收机制与沟通改进点。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：设计案例复盘与下一版改进清单",
      "templateId": "summary",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": null
    }
  ]
};
