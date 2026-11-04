// v08 只读素材迁入；企业与业务数据为教学模拟。
export default {
  "id": "flowdesk-ops",
  "careerId": "ops",
  "version": "v09",
  "productName": "FlowDesk",
  "teamName": "砺程科技（教学模拟）",
  "lead": "唐乐怡",
  "summary": "处理企业客户试用与续费预警，围绕数据分群、客户沟通、启用培训和工单升级做交付。",
  "goal": "以客户成功为目标，找到可复用的试用激活机制，并避免作出未授权承诺。",
  "assignment": "企业客户激活与续费风险排查",
  "duration": "约 22–30 分钟",
  "source": {
    "path": "参考资料/外部版本/职场前传_v08_20261008/story.js",
    "routeId": "ops",
    "nodeCount": 8
  },
  "tasks": [
    {
      "id": "FD.ops.01",
      "source": {
        "routeId": "ops",
        "sceneIndex": 0
      },
      "day": "第1天",
      "time": "09:40",
      "title": "客户运营晨会",
      "person": "ops",
      "context": "你入组的是企业SaaS客户成功团队。最近试用企业很多，但实际使用和续约表现不理想。",
      "talk": [
        "销售催着让我们“把客户催起来”，但每类客户的风险不一样。",
        "试用未激活、使用活跃但提出产品缺陷、即将续约却不愿续费，处理策略不可能相同。",
        "今天先看客户分群，告诉我哪些需要优先处理。"
      ],
      "questions": [
        [
          "分群字段",
          "试用期天数、行业、核心功能启用、上次活跃、工单风险、续约时间。"
        ],
        [
          "风险规则",
          "合同30天内到期且连续14天未活跃的付费客户需优先跟进。"
        ]
      ],
      "materials": [
        {
          "id": "FD.ops.01.material-1",
          "text": "本月试用企业：240家；完成首次建单101家。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.01.material-2",
          "text": "本季度付费客户：续约预警名单18家，其中6家近两周无活跃使用。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.01.material-3",
          "text": "约束：运营实习生没有单独修改客户合同价格的权限。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.ops.01.choice-2",
          "title": "先对最活跃客户提供优惠券",
          "impact": "用激励拉动指标。",
          "consequence": "带教提醒优惠需审批，而且活跃客户不是当前主要风险来源。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.ops.01.alternative",
          "title": "先处理高风险客户，再补生命周期分组",
          "impact": "调整取证与协作顺序，保留本次业务约束。",
          "consequence": "你先处理升级风险。需要给活跃客户另留跟进人，避免风险处理挤占全部精力。",
          "viable": true,
          "variant": "alternative"
        },
        {
          "id": "FD.ops.01.choice-0",
          "title": "按客户阶段和风险建立优先级队列",
          "impact": "先处理临期续约和使用阻断，再做常规促活。",
          "consequence": "你建立了可执行的客户队列，带教安排你参与两家高风险客户跟进。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.ops.01.choice-1",
          "title": "给所有客户群发同一封“快来使用”邮件",
          "impact": "希望最快完成覆盖。",
          "consequence": "多位付费客户投诉内容与实际问题不相关，运营计划需要重新分群。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：客户分群及优先级队列",
      "templateId": "operations",
      "operationKind": "ops",
      "documentRequired": false,
      "nextTaskId": "FD.ops.02"
    },
    {
      "id": "FD.ops.02",
      "source": {
        "routeId": "ops",
        "sceneIndex": 1
      },
      "day": "第2天",
      "time": "11:00",
      "title": "客户复盘电话",
      "person": "pm",
      "context": "一家有48家门店的连锁客户反馈“买了系统却没用起来”，合同将在25天后到期。",
      "talk": [
        "客户说：“你们销售承诺很好用，但我们门店根本没法落地。”这通电话情绪可能不会好。",
        "不要急着解释，也别直接答应退费。先让对方把业务影响说清楚。",
        "你会怎样开场？"
      ],
      "questions": [
        [
          "客户核心痛点",
          "总部认为门店落实慢；门店觉得谁有权限不清楚。"
        ],
        [
          "沟通要求",
          "区分倾听事实、确认影响和后续责任人；退款或折扣须审批。"
        ]
      ],
      "materials": [
        {
          "id": "FD.ops.02.material-1",
          "text": "客户信息：48门店，区域经理管理权限分散。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.02.material-2",
          "text": "使用情况：总部有工单记录，门店侧仅7家活跃。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.02.material-3",
          "text": "历史工单：权限配置复杂、门店培训时间不足。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.ops.02.choice-0",
          "title": "先确认业务流程与受影响门店，再复述问题",
          "impact": "让客户感受到问题被准确理解。",
          "consequence": "客户补充了7家活跃门店与未启用门店的差别，同意给团队一周时间提出行动计划。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.ops.02.choice-1",
          "title": "强调系统功能没有问题，是客户培训不足",
          "impact": "先维护产品立场。",
          "consequence": "客户认为团队在推卸责任，沟通变得紧张。带教需要重新介入。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.ops.02.choice-2",
          "title": "直接承诺下月减免50%费用",
          "impact": "用价格迅速安抚。",
          "consequence": "财务与商务负责人要求撤回未经授权的价格承诺，信任受到影响。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：客户问题纪要与行动人",
      "templateId": "metric",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.ops.03"
    },
    {
      "id": "FD.ops.03",
      "source": {
        "routeId": "ops",
        "sceneIndex": 2
      },
      "day": "第3天",
      "time": "14:30",
      "title": "设计客户成功计划",
      "person": "ops",
      "context": "带教让你起草两周的“门店激活”方案，但运营资源仅有1名培训专员和两场线上课。",
      "talk": [
        "不要给客户做一份看起来漂亮却无法执行的计划。",
        "把责任人、培训对象、验证动作和升级路径写进去。",
        "如果你只能先做一个小范围试点，会怎样安排？"
      ],
      "questions": [
        [
          "培训路径",
          "先培训区域管理员，再由其带门店店长操作，减少单点依赖。"
        ],
        [
          "验收方案",
          "训练后由门店自行完成测试工单，记录是否独立操作。"
        ]
      ],
      "materials": [
        {
          "id": "FD.ops.03.material-1",
          "text": "客户约束：48家门店，7家活跃；首周目标覆盖12家试点店。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.03.material-2",
          "text": "资源：每周线上培训2场，每场45分钟。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.03.material-3",
          "text": "成功定义：门店独立完成首次建单并能正确分派处理人。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.ops.03.choice-1",
          "title": "要求两周内48家全部完成系统培训",
          "impact": "扩大覆盖，快速见效。",
          "consequence": "现有人力无法支持，客户认为计划不可信。需要缩小范围。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.ops.03.choice-2",
          "title": "先发手册给全部门店等待自主学习",
          "impact": "减少运营工作量。",
          "consequence": "低活跃门店没有人主动操作，问题仍停留在最初状态。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.ops.03.choice-0",
          "title": "先选12家试点店，明确培训与验收责任人",
          "impact": "以可验证小步试点检验方式。",
          "consequence": "客户接受试点，约好下周验收；培训专员与区域管理员各有清晰责任。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：客户激活计划与培训排班",
      "templateId": "operations",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.ops.04"
    },
    {
      "id": "FD.ops.04",
      "source": {
        "routeId": "ops",
        "sceneIndex": 3
      },
      "day": "第4天",
      "time": "17:00",
      "title": "客服工单升级处理",
      "person": "dev",
      "context": "培训中有门店“保存角色权限后配置未生效”。客服工单已停留36小时，SLA承诺48小时内响应。",
      "talk": [
        "客户刚问“是不是又要等几天”。你的职责是及时协调并沟通状态。",
        "研发今天可能只能确认根因，没法承诺修复具体时间。",
        "你怎么回复客户，既承担责任又不越权？"
      ],
      "questions": [
        [
          "协作路径",
          "工单升级技术负责人→确认临时绕行步骤→约定下次更新时间。"
        ],
        [
          "沟通重点",
          "清楚说明当前已知事实、未知项、后续跟进时间。"
        ]
      ],
      "materials": [
        {
          "id": "FD.ops.04.material-1",
          "text": "工单：CS-2307，受影响3家试点门店。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.04.material-2",
          "text": "复现：部分旧版本门店权限缓存未刷新。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.04.material-3",
          "text": "SLA：48小时响应，并不等于48小时内必然修复。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.ops.04.choice-2",
          "title": "将工单直接转研发，不再回复客户",
          "impact": "认为已完成内部转交。",
          "consequence": "客户因长时间未获进展再次升级投诉。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.ops.04.choice-0",
          "title": "同步已知影响、临时处理步骤和下一次更新时间",
          "impact": "信息透明，并明确工单责任人。",
          "consequence": "客户接受受控临时方案，你也推动技术将问题升级为高优先级。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.ops.04.choice-1",
          "title": "保证今晚一定修复并上线",
          "impact": "以确定时间安抚客户。",
          "consequence": "研发无法保证交付，客户对承诺失信。带教要求纠正沟通口径。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：工单升级记录与客户进度通知",
      "templateId": "operations",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.ops.05"
    },
    {
      "id": "FD.ops.05",
      "source": {
        "routeId": "ops",
        "sceneIndex": 4
      },
      "day": "第6天",
      "time": "10:00",
      "title": "运营漏斗分析",
      "person": "ops",
      "context": "培训后12家试点店中9家完成首次建单，另3家分别因权限、人员变更、未参训停滞。",
      "talk": [
        "你会发现同样没有完成目标，背后的原因不一样。",
        "如果只看“转化率75%”就结束分析，下一次会继续踩坑。",
        "你怎样让复盘真正指导下一轮？"
      ],
      "questions": [
        [
          "分层分析",
          "按阻断原因安排不同动作与责任人。"
        ],
        [
          "数据限制",
          "样本为人为选择的试点店，不能用于推断整体客户效果。"
        ]
      ],
      "materials": [
        {
          "id": "FD.ops.05.material-1",
          "text": "试点数据：12家，9家独立建单。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.05.material-2",
          "text": "阻断原因：权限1、人员变更1、未参训1。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.05.material-3",
          "text": "观察期仅3天，不能代表所有48家门店。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.ops.05.choice-0",
          "title": "按三类原因分别制定跟进动作",
          "impact": "把数据异常转化为下一步执行。",
          "consequence": "你建立问题分类与跟进表，确保下一轮扩展前处理权限与培训缺口。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.ops.05.choice-1",
          "title": "把75%作为全部门店的预计完成率",
          "impact": "迅速预测整体效果。",
          "consequence": "带教提醒样本选择偏差明显，预测需要降级为试点观察。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.ops.05.choice-2",
          "title": "只追加一场统一培训",
          "impact": "用同一种手段解决所有问题。",
          "consequence": "权限缺陷和人员变更未因此解决，行动针对性不足。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：分层复盘与二轮行动表",
      "templateId": "interview",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": "FD.ops.06"
    },
    {
      "id": "FD.ops.06",
      "source": {
        "routeId": "ops",
        "sceneIndex": 5
      },
      "day": "第7天",
      "time": "15:20",
      "title": "续费沟通准备",
      "person": "hr",
      "context": "客户负责人认可试点，但仍担心系统长期投入产出。商务准备续费谈判，你负责整理客户实际价值证据。",
      "talk": [
        "客户很可能问“这次培训到底帮我省了多少人工”。我们没有做时间对照实验。",
        "请不要为了销售而编出一个ROI。你可以说明已经改善了什么，以及还有什么要测。",
        "你会准备怎样的一页纸？"
      ],
      "questions": [
        [
          "可报告内容",
          "试点范围、任务完成情况、剩余问题、后续监测计划。"
        ],
        [
          "禁止承诺",
          "不得代替商务签署价格或服务保障条款。"
        ]
      ],
      "materials": [
        {
          "id": "FD.ops.06.material-1",
          "text": "可核对事实：9家试点门店完成首次建单。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.06.material-2",
          "text": "尚未量化：整体工单处理时长下降多少、客服成本节省多少。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.06.material-3",
          "text": "商务权限：合同折扣及付款条款由商务负责人决定。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.ops.06.choice-1",
          "title": "估计省下30%人工成本并写进材料",
          "impact": "增加谈判吸引力。",
          "consequence": "财务指出没有核算基础，材料被撤回。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.ops.06.choice-2",
          "title": "直接把客户交商务，不准备任何资料",
          "impact": "认为续约只归商务负责。",
          "consequence": "商务缺少实际使用证据，沟通质量下降。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.ops.06.choice-0",
          "title": "列出已核对价值证据与待验证ROI，交商务审核",
          "impact": "事实清楚且权限边界明确。",
          "consequence": "续费会议使用了你的试点事实摘要，商务能更准确地讨论后续服务计划。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：续费会议价值证据简报",
      "templateId": "operations",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.ops.07"
    },
    {
      "id": "FD.ops.07",
      "source": {
        "routeId": "ops",
        "sceneIndex": 6
      },
      "day": "第9天",
      "time": "11:30",
      "title": "风险客户周报",
      "person": "ops",
      "context": "部门负责人要看18家预警客户的总体治理进展，而非单一案例。",
      "talk": [
        "不要做一张只有“已联系多少家”的表格。那只能反映忙不忙，不能说明客户问题有没有改善。",
        "领导关心风险是否下降，哪些问题需要跨部门支持。",
        "请你选一种最能推动团队行动的写法。"
      ],
      "questions": [
        [
          "看板口径",
          "每家客户一个主状态，可挂多个风险标签，避免统计重复。"
        ],
        [
          "升级规则",
          "超过SLA或影响续约的关键问题需注明升级负责人。"
        ]
      ],
      "materials": [
        {
          "id": "FD.ops.07.material-1",
          "text": "风险池：18家，按续费临期/低活跃/缺陷待修复分组。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.07.material-2",
          "text": "部分客户跨多个风险标签，需要按客户ID去重。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.07.material-3",
          "text": "周报要求：风险状态、责任人、阻断原因、下一节点。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.ops.07.choice-2",
          "title": "合并所有标签数量作为风险客户数",
          "impact": "看上去信息丰富。",
          "consequence": "同一客户被重复计算，周报数据失真。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.ops.07.choice-0",
          "title": "按客户风险状态与下一步责任人汇报",
          "impact": "突出可推进的事项和阻断。",
          "consequence": "周报帮助产品、研发和运营对齐了重点客户，会议转为解决具体问题。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.ops.07.choice-1",
          "title": "只报外呼次数与聊天条数",
          "impact": "突出执行工作量。",
          "consequence": "负责人追问风险解决情况，要求重做周报。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：风险客户周报与跨部门行动清单",
      "templateId": "metric",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.ops.08"
    },
    {
      "id": "FD.ops.08",
      "source": {
        "routeId": "ops",
        "sceneIndex": 7
      },
      "day": "第10天",
      "time": "16:50",
      "title": "运营实习复盘",
      "person": "ops",
      "context": "客户成功专项进入阶段复盘。你的带教希望看到真实推进过程与可复用方法。",
      "talk": [
        "客户运营不是“多发消息、多打电话”就算成功。",
        "请讲清楚从客户问题到责任人行动的闭环，同时告诉我哪些价值目前还无法证明。",
        "你的复盘主线会是什么？"
      ],
      "questions": [
        [
          "复盘结构",
          "风险识别→客户沟通→交付行动→数据验证→待完成事项。"
        ],
        [
          "成长方向",
          "将客户成功与续费结果区分，避免把所有业务成果归因于运营动作。"
        ]
      ],
      "materials": [
        {
          "id": "FD.ops.08.material-1",
          "text": "本次交付：客户分群、电话纪要、培训计划、SLA跟进、试点复盘、续费支持。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.08.material-2",
          "text": "开放问题：整体活跃趋势、续费结果仍需要更长时间验证。",
          "kind": "simulation"
        },
        {
          "id": "FD.ops.08.material-3",
          "text": "实习结论不能宣称“挽回全部客户”。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.ops.08.choice-0",
          "title": "围绕客户结果与执行闭环汇报，并说明不确定性",
          "impact": "从业务价值出发复盘工作。",
          "consequence": "带教认为你能把服务行动和业务目标相连接，建议继续提升数据分析与沟通能力。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.ops.08.choice-1",
          "title": "只列外呼次数、工单量和培训场次",
          "impact": "展示繁忙程度。",
          "consequence": "带教要求进一步说明用户是否完成关键任务、风险是否真的下降。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.ops.08.choice-2",
          "title": "宣称试点客户已经完全没有续费风险",
          "impact": "夸大阶段进展。",
          "consequence": "带教指出续费结果尚未验证，结论需要修正。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：客户成功实习复盘",
      "templateId": "summary",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": null
    }
  ]
};
