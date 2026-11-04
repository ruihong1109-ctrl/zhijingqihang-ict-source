// v08 只读素材迁入；企业与业务数据为教学模拟。
export default {
  "id": "flowdesk-hr",
  "careerId": "hr",
  "version": "v09",
  "productName": "FlowDesk",
  "teamName": "砺程科技（教学模拟）",
  "lead": "沈知微",
  "summary": "参与一场真实风格的B2B实施顾问招聘，从岗位需求澄清、人才搜寻到面试排期与入职准备。",
  "goal": "帮助团队建立规范、公平、保护隐私的候选人推进流程，不越权作出录用决定。",
  "assignment": "实施顾问岗位招聘支持项目",
  "duration": "约 22–30 分钟",
  "source": {
    "path": "参考资料/外部版本/职场前传_v08_20261008/story.js",
    "routeId": "hr",
    "nodeCount": 8
  },
  "tasks": [
    {
      "id": "FD.hr.01",
      "source": {
        "routeId": "hr",
        "sceneIndex": 0
      },
      "day": "第1天",
      "time": "10:00",
      "title": "业务招聘需求沟通",
      "person": "hr",
      "context": "企业客户数量增长，实施交付团队申请增加2名实施顾问。你参与招聘需求Kick-off。",
      "talk": [
        "别把招聘当成“发一条JD、等简历进来”。如果需求不清楚，后面所有筛选都可能偏。",
        "你先听业务经理讲场景：顾问需要跑客户现场、做配置培训、处理上线问题。",
        "今天最值得问清楚的是什么？"
      ],
      "questions": [
        [
          "岗位重点",
          "是否需要频繁出差、数据库技能具体深度、实施项目周期。"
        ],
        [
          "约束",
          "实习生协助资料整理，不独立确定薪酬或编制。"
        ]
      ],
      "materials": [
        {
          "id": "FD.hr.01.material-1",
          "text": "岗位：B2B软件实施顾问，要求客户需求梳理、SQL基础、现场培训。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.01.material-2",
          "text": "申请：2人，预计6周内到岗；预算与职级待HRBP确认。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.01.material-3",
          "text": "流程权限：业务负责人确认能力要求，HR负责人审批JD与编制。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.hr.01.choice-1",
          "title": "按网上同类JD原样发布",
          "impact": "节省需求澄清时间。",
          "consequence": "业务经理发现未写现场实施与客户沟通要求，JD需要重改。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.hr.01.choice-2",
          "title": "先和老板谈候选人薪资底线",
          "impact": "希望尽快确定成本。",
          "consequence": "HRBP提醒薪酬职级需审批，当前更应先厘清岗位职责。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.hr.01.alternative",
          "title": "先起草任务证据矩阵，再和业务校准必要条件",
          "impact": "调整取证与协作顺序，保留本次业务约束。",
          "consequence": "你先建立筛选矩阵。业务在下一幕需要确认可培养条件与必须条件，候选人仍按统一标准评估。",
          "viable": true,
          "variant": "alternative"
        },
        {
          "id": "FD.hr.01.choice-0",
          "title": "先确认实际任务、必须能力和可培养能力",
          "impact": "让筛选标准对应工作。",
          "consequence": "你整理出可测量的岗位要求，避免用模糊的“抗压、性格好”作为唯一判断。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：招聘需求确认表",
      "templateId": "hr",
      "operationKind": "hr",
      "documentRequired": false,
      "nextTaskId": "FD.hr.02"
    },
    {
      "id": "FD.hr.02",
      "source": {
        "routeId": "hr",
        "sceneIndex": 1
      },
      "day": "第2天",
      "time": "14:20",
      "title": "筛选标准校准",
      "person": "hr",
      "context": "收到45份简历，业务经理希望你快速筛出10人，但候选人背景差异很大。",
      "talk": [
        "今天最关键的是“用一致标准看不同候选人”。",
        "有的人学历光鲜却没有交付经历，有的人没做过实施但解决过复杂客户问题。",
        "你怎么先和业务经理校准初筛方式？"
      ],
      "questions": [
        [
          "筛选方式",
          "把硬性要求、加分项、待核实项分列；保留简要证据。"
        ],
        [
          "隐私要求",
          "候选人信息仅供获授权招聘人员查看，不导出到无权限群聊。"
        ]
      ],
      "materials": [
        {
          "id": "FD.hr.02.material-1",
          "text": "岗位必要项：能沟通客户需求、能接受出差、掌握基础数据处理。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.02.material-2",
          "text": "加分项：企业软件、实施项目、SQL实践。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.02.material-3",
          "text": "合规要求：只采集岗位相关信息，避免性别、婚育、籍贯等歧视性判断。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.hr.02.choice-2",
          "title": "把简历全部截图发到业务大群",
          "impact": "方便大家快速挑人。",
          "consequence": "HR负责人制止信息扩散，要求按授权范围在ATS中协作。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.hr.02.choice-0",
          "title": "建立结构化筛选表，只看岗位相关证据",
          "impact": "确保一致、可解释。",
          "consequence": "你的初筛记录能说明每名候选人的匹配理由，HR负责人同意进入下一轮。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.hr.02.choice-1",
          "title": "优先筛出名校背景的简历",
          "impact": "以单一标签提高效率。",
          "consequence": "用人经理提醒实际岗位技能不足，筛选漏掉有实施经验的人选。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：初筛标准与候选人待核实清单",
      "templateId": "hr",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.hr.03"
    },
    {
      "id": "FD.hr.03",
      "source": {
        "routeId": "hr",
        "sceneIndex": 2
      },
      "day": "第3天",
      "time": "11:15",
      "title": "电话初筛与信息核实",
      "person": "hr",
      "context": "候选人A有三年客户支持经历，但不熟悉SQL；候选人B SQL扎实，却从未独立培训客户。",
      "talk": [
        "筛选不是给人贴“合适/不合适”的快速标签。",
        "我们需要弄清楚候选人做过什么、能否迁移到岗位上。",
        "你会优先问什么问题，才能拿到行为证据？"
      ],
      "questions": [
        [
          "行为问题",
          "例如“请描述一次客户系统上线受阻，你如何定位、沟通并推进解决”。"
        ],
        [
          "记录原则",
          "按岗位维度记录例子，不填写无关个人生活细节。"
        ]
      ],
      "materials": [
        {
          "id": "FD.hr.03.material-1",
          "text": "岗位门槛：基础数据处理可培训，但必须能理解客户现场流程。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.03.material-2",
          "text": "候选人A：客户沟通经验强，SQL薄弱。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.03.material-3",
          "text": "候选人B：技术能力强，实施现场经验少。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.hr.03.choice-0",
          "title": "用行为事件提问，追问本人动作与结果",
          "impact": "让能力判断基于具体经历。",
          "consequence": "你记录了可比较的行动证据，并标注需用结构化面试继续核实的能力点。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.hr.03.choice-1",
          "title": "询问候选人家庭和私人生活安排",
          "impact": "试图了解“稳定性”。",
          "consequence": "负责人提醒问题超出岗位必要范围，必须回到工作场景与岗位要求。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.hr.03.choice-2",
          "title": "按第一印象直接判断谁更好",
          "impact": "快速给出推荐。",
          "consequence": "面试官缺少可验证的证据，要求补充行为问题。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：电话初筛记录与面试重点",
      "templateId": "hr",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.hr.04"
    },
    {
      "id": "FD.hr.04",
      "source": {
        "routeId": "hr",
        "sceneIndex": 3
      },
      "day": "第4天",
      "time": "15:40",
      "title": "跨部门面试排期",
      "person": "pm",
      "context": "候选人B所在城市不同，两个面试官临时修改时间。候选人已请假准备，时间窗口非常有限。",
      "talk": [
        "候选人体验也是招聘的一部分。我们不能只顾内部方便，把改期通知拖到最后一刻。",
        "协调时要保护候选人信息，并确保面试官知道要考察什么。",
        "你会怎么推进？"
      ],
      "questions": [
        [
          "排期优先",
          "先确认面试官可用窗口，再征询候选人，发送一致日程。"
        ],
        [
          "资料权限",
          "业务面试官只查看岗位相关材料。"
        ]
      ],
      "materials": [
        {
          "id": "FD.hr.04.material-1",
          "text": "面试配置：HR面30分钟、业务面45分钟。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.04.material-2",
          "text": "冲突：业务负责人周四下午临时出差。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.04.material-3",
          "text": "ATS状态：候选人B已收到确认邮件，其他时间需二次确认。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.hr.04.choice-1",
          "title": "先把面试取消，等业务回来再联系",
          "impact": "以内部方便为主。",
          "consequence": "候选人认为流程缺少尊重，降低继续面试的意愿。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.hr.04.choice-2",
          "title": "把候选人私人电话直接发到业务群让大家联系",
          "impact": "省去中间协调。",
          "consequence": "负责人提醒候选人联系方式属于受限信息，需按流程使用。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.hr.04.choice-0",
          "title": "尽快联系候选人说明改期并提供可选时间",
          "impact": "透明协调，减少候选人成本。",
          "consequence": "候选人接受调整并确认安排。你在ATS记录原因与通知时间，团队对齐。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：更新后的面试日程和ATS记录",
      "templateId": "hr",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.hr.05"
    },
    {
      "id": "FD.hr.05",
      "source": {
        "routeId": "hr",
        "sceneIndex": 4
      },
      "day": "第5天",
      "time": "11:00",
      "title": "结构化面试记录整理",
      "person": "hr",
      "context": "面试官评分出现分歧：HR认为沟通清晰，业务认为实操细节不足。你负责准备校准会议材料。",
      "talk": [
        "面试结束后，意见相反很正常。真正的问题是每个判断背后有没有证据。",
        "请不要把“感觉不错”直接换算成一个精确分数。",
        "校准会前你需要怎么整理？"
      ],
      "questions": [
        [
          "材料结构",
          "按能力维度列出支持证据、反证和待核实项。"
        ],
        [
          "会议原则",
          "使用一致标准，避免个人偏好或无关身份信息。"
        ]
      ],
      "materials": [
        {
          "id": "FD.hr.05.material-1",
          "text": "评估维度：客户沟通、问题拆解、基础数据能力、培训表达。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.05.material-2",
          "text": "评分表：有的面试官只写“感觉不错”，缺少实例。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.05.material-3",
          "text": "权限：候选人录用决定由招聘负责人和业务主管共同审批。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.hr.05.choice-2",
          "title": "先发“推荐录用”邮件给候选人",
          "impact": "希望缩短等待时间。",
          "consequence": "负责人要求立即撤回未授权口头/书面承诺，存在严重流程风险。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.hr.05.choice-0",
          "title": "把双方意见归到统一能力维度并附行为例子",
          "impact": "聚焦证据，帮助经理决策。",
          "consequence": "业务决定安排一个简短案例测试，HR继续跟进。你完成客观记录。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.hr.05.choice-1",
          "title": "按照更资深面试官的意见直接改分",
          "impact": "优先权威意见。",
          "consequence": "其他面试官认为记录缺乏独立性，要求回到具体事实。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：面试校准材料与待验证点",
      "templateId": "hr",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": "FD.hr.06"
    },
    {
      "id": "FD.hr.06",
      "source": {
        "routeId": "hr",
        "sceneIndex": 5
      },
      "day": "第7天",
      "time": "14:15",
      "title": "候选人进展沟通",
      "person": "hr",
      "context": "候选人A主动询问进展，但业务团队还没完成审批，最终结论未定。",
      "talk": [
        "候选人等了五天，有焦虑很正常。我们应该回应，而不是沉默。",
        "但现在又不能提前宣布结果。",
        "你打算怎样解释现状？"
      ],
      "questions": [
        [
          "安全沟通",
          "说明当前流程阶段、预计更新时间和可联系渠道。"
        ],
        [
          "禁忌",
          "不要泄露面试官私下讨论、其他候选人或未批准offer。"
        ]
      ],
      "materials": [
        {
          "id": "FD.hr.06.material-1",
          "text": "状态：候选人A在业务复核中；预计后天才有下一步。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.06.material-2",
          "text": "候选人主动发来询问信息。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.06.material-3",
          "text": "公司规则：不得透露其他候选人信息或未审批结论。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.hr.06.choice-0",
          "title": "说明审批仍在进行，并明确下次联系时间",
          "impact": "真实透明、不越权。",
          "consequence": "候选人收到明确时间预期，HR团队减少重复追问。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.hr.06.choice-1",
          "title": "告诉对方基本通过了，让其先辞职准备",
          "impact": "用积极预期安抚。",
          "consequence": "存在重大误导与合规风险，HR负责人立即纠正。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.hr.06.choice-2",
          "title": "等审批完再统一回复",
          "impact": "只在有最终结果时沟通。",
          "consequence": "候选人多次催问，体验明显下降。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：合规的候选人阶段反馈",
      "templateId": "hr",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.hr.07"
    },
    {
      "id": "FD.hr.07",
      "source": {
        "routeId": "hr",
        "sceneIndex": 6
      },
      "day": "第9天",
      "time": "09:30",
      "title": "入职前资料准备",
      "person": "hr",
      "context": "候选人完成批准流程，HR负责人签发Offer。你负责协助入职材料检查和信息安全交接。",
      "talk": [
        "Offer是负责人确认的。你的任务是把入职准备细致地落地。",
        "新人第一天打不开系统、找不到导师，很容易影响体验。",
        "你先建立什么清单？"
      ],
      "questions": [
        [
          "入职清单",
          "文件、账号、设备、导师对接、第一周计划。"
        ],
        [
          "权限边界",
          "不要求候选人提供与入职无关的私人材料。"
        ]
      ],
      "materials": [
        {
          "id": "FD.hr.07.material-1",
          "text": "需确认：Offer已审批、入职日期、合法必要材料、设备与账号开通申请。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.07.material-2",
          "text": "注意：敏感材料通过授权系统上传，禁止私人网盘传播。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.07.material-3",
          "text": "入职账号开通须走IT申请与最小权限原则。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.hr.07.choice-1",
          "title": "把所有材料直接放公共共享盘方便访问",
          "impact": "追求协作便利。",
          "consequence": "被信息安全要求整改，敏感信息必须限制访问。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.hr.07.choice-2",
          "title": "只安排新人培训，不确认设备和账号",
          "impact": "聚焦软性支持。",
          "consequence": "入职当天无法登录业务系统，影响工作开展。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.hr.07.choice-0",
          "title": "以入职日期倒排清单，核对审批与最小权限",
          "impact": "保证准备完整且合规。",
          "consequence": "新人按计划领取设备与账号，HR和IT均有明确交接记录。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：入职准备与权限开通清单",
      "templateId": "hr",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.hr.08"
    },
    {
      "id": "FD.hr.08",
      "source": {
        "routeId": "hr",
        "sceneIndex": 7
      },
      "day": "第10天",
      "time": "16:30",
      "title": "招聘专项复盘",
      "person": "hr",
      "context": "实习期末需要向HR负责人汇报本次招聘支持过程，团队关注效率、候选人体验和合规性。",
      "talk": [
        "好的招聘流程既要帮助业务找到人，也要让候选人被专业地对待。",
        "请你讲清楚每个环节减少了什么不确定性，还存在哪些问题。",
        "你准备如何汇报？"
      ],
      "questions": [
        [
          "汇报结构",
          "需求→筛选标准→流程协调→证据校准→体验反馈→改进建议。"
        ],
        [
          "发展方向",
          "继续学习劳动法规、结构化面试与ATS数据管理。"
        ]
      ],
      "materials": [
        {
          "id": "FD.hr.08.material-1",
          "text": "阶段成果：岗位需求、初筛、面试排期、校准记录、候选人沟通、入职清单。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.08.material-2",
          "text": "跟踪指标：各环节时长、候选人响应、面试官评价、资料合规。",
          "kind": "simulation"
        },
        {
          "id": "FD.hr.08.material-3",
          "text": "边界：实习生协助流程，不独立筛定录用结果。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.hr.08.choice-2",
          "title": "把最终录用说成自己独立决定",
          "impact": "夸大角色权限。",
          "consequence": "主管纠正：实习生没有独立录用决定权，需如实表述贡献。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.hr.08.choice-0",
          "title": "围绕流程证据、候选人体验和合规闭环汇报",
          "impact": "完整呈现实际支持价值。",
          "consequence": "负责人认可了你的流程意识，同时建议积累更多岗位评估经验。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.hr.08.choice-1",
          "title": "只汇报筛过多少份简历、排了多少场面试",
          "impact": "强调工作量。",
          "consequence": "负责人追问流程质量与合规风险，要求补充改进分析。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：招聘支持项目复盘与成长计划",
      "templateId": "summary",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": null
    }
  ]
};
