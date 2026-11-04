// v08 只读素材迁入；企业与业务数据为教学模拟。
export default {
  "id": "flowdesk-pm",
  "careerId": "pm",
  "version": "v09",
  "productName": "FlowDesk",
  "teamName": "砺程科技（教学模拟）",
  "lead": "苏婉宁",
  "summary": "负责企业工单工作台的新客户开通流程，从客户反馈、需求评审、研发排期走到试点验收。",
  "goal": "在两周内交付低风险试点，并拿出能被核验的开通转化分析。",
  "assignment": "客户开通完成率提升专项",
  "duration": "约 25–35 分钟",
  "source": {
    "path": "参考资料/外部版本/职场前传_v08_20261008/story.js",
    "routeId": "pm",
    "nodeCount": 9
  },
  "tasks": [
    {
      "id": "FD.pm.01",
      "source": {
        "routeId": "pm",
        "sceneIndex": 0
      },
      "day": "第1天 周一",
      "time": "09:30",
      "title": "入组与业务交接",
      "person": "pm",
      "context": "你加入「砺程科技」（虚构）产品团队，负责 FlowDesk 企业工单平台的试用客户开通体验。商务希望两周后给重点客户试点。",
      "talk": [
        "欢迎入组。你接手的是一个真实业务问题：很多企业申请试用，但没有完成第一次建单。销售说“入口太复杂”，技术觉得是客户培训不到位。",
        "下周二是版本冻结日。今天先做问题定义，别急着给“换界面”的结论。",
        "我会带你参加评审，但你要自己说明：你判断问题需要哪些证据？"
      ],
      "questions": [
        [
          "指标口径",
          "目前“开通”有多个定义：创建企业、邀请成员、首次建单。请先确定本次目标。"
        ],
        [
          "客户分布",
          "新试用客户里约六成来自中小连锁零售，其余为服务企业。"
        ]
      ],
      "materials": [
        {
          "id": "FD.pm.01.material-1",
          "text": "业务周报：近30天新增试用企业 240 家，首次建单企业 101 家。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.01.material-2",
          "text": "业务目标：降低开通门槛；试点期不要影响现有付费客户。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.01.material-3",
          "text": "角色权限：实习生负责调研与文档；正式上线由带教及负责人审批。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.pm.01.choice-1",
          "title": "直接提议把开通页改为三步向导",
          "impact": "快速提出设计方向，但先不做证据核对。",
          "consequence": "设计师提醒：现有问题尚未定位，贸然改造可能把权限问题隐藏起来；需要补数据分析。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.pm.01.choice-2",
          "title": "先向销售索取全部客户投诉",
          "impact": "客户反馈优先，从一线切入。",
          "consequence": "拿到一线反馈很有价值，但没有定义衡量指标；带教要求明天同步补上量化口径。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.pm.01.alternative",
          "title": "先抽查CRM企业记录，再对齐首次建单定义",
          "impact": "调整取证与协作顺序，保留本次业务约束。",
          "consequence": "你先取得CRM企业样本。运营在下一幕等你解释101家与118次为何不同。",
          "viable": true,
          "variant": "alternative"
        },
        {
          "id": "FD.pm.01.choice-0",
          "title": "先确认“成功开通”的定义，再核对漏斗数据",
          "impact": "澄清目标与分母；约分析同事确认事件口径。",
          "consequence": "带教认可了指标定义。你拿到按企业去重的漏斗表，后续评审可以对齐同一口径。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：开通漏斗指标定义与问题清单",
      "templateId": "metric",
      "operationKind": "pm",
      "documentRequired": false,
      "nextTaskId": "FD.pm.02"
    },
    {
      "id": "FD.pm.02",
      "source": {
        "routeId": "pm",
        "sceneIndex": 1
      },
      "day": "第1天 周一",
      "time": "14:20",
      "title": "核对数据与异常",
      "person": "ops",
      "context": "客户运营团队提供试用企业导出表，但销售口径与埋点面板相差17家。需要判断数据能否用于决策。",
      "talk": [
        "我把CRM和看板都导出来了。但一个写101家，一个写118次。老板明天要看转化漏斗。",
        "你会在汇报里写哪个数字？注意销售同事会拿这个结果做周会目标。",
        "如果使用次数口径算出转化率，那我们后续可能错误判断优化有没有效果。"
      ],
      "questions": [
        [
          "差异原因",
          "118是事件触发次数，101是按企业ID去重；少数企业多次建单。"
        ],
        [
          "时间范围",
          "两份表均为同一30天窗口，但实时看板有数小时延迟。"
        ]
      ],
      "materials": [
        {
          "id": "FD.pm.02.material-1",
          "text": "CRM：近30天试用企业 240 家；首次建单 101 家。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.02.material-2",
          "text": "事件表：首次建单事件 118 次，含同企业重复触发。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.02.material-3",
          "text": "风险：不同平台可能按事件次数或企业ID计数。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.pm.02.choice-2",
          "title": "先不汇报，等数据完全一致",
          "impact": "谨慎避免报错，但没有给到替代方案。",
          "consequence": "带教建议给出明确标注的临时口径与待核查项，避免业务决策完全停滞。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.pm.02.choice-0",
          "title": "使用按企业ID去重的101，并写清计算口径",
          "impact": "检查去重规则、窗口和数据延迟。",
          "consequence": "你输出了可核验的“101/240≈42.1%”基线，并注明时间窗口。周会使用统一口径。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.pm.02.choice-1",
          "title": "使用118次，强调系统数据更及时",
          "impact": "依据事件数迅速给结论。",
          "consequence": "技术同事指出这是次数而非企业数。汇报前需要重算，导致数据说明延迟。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：口径一致的业务基线与异常说明",
      "templateId": "metric",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.pm.03"
    },
    {
      "id": "FD.pm.03",
      "source": {
        "routeId": "pm",
        "sceneIndex": 2
      },
      "day": "第2天 周二",
      "time": "10:00",
      "title": "客户成功复盘电话",
      "person": "ops",
      "context": "跟进某连锁维修企业试用失败的原因。客户只有20分钟，已有2名店长参与测试。",
      "talk": [
        "客户对我们说，后台看起来复杂，店长不知道下一步怎么做。工程同事认为权限设置已有帮助文档。",
        "你今天参与通话，必须先问清楚用户真实工作流程。你只有几分钟可以插话。",
        "想想如何区分“培训不足”与“产品设计缺陷”。"
      ],
      "questions": [
        [
          "客户现场",
          "客户习惯由总部创建工单、门店分配处理；默认权限配置与其流程不一致。"
        ],
        [
          "访谈规范",
          "征得同意再记录；不要承诺需求一定排进本次版本。"
        ]
      ],
      "materials": [
        {
          "id": "FD.pm.03.material-1",
          "text": "客户画像：32家门店，6名区域管理员。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.03.material-2",
          "text": "客户工单：首次导入门店后无法分配默认处理人。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.03.material-3",
          "text": "客服备注：多次询问“谁能新建并处理工单”。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.pm.03.choice-0",
          "title": "请客户复现具体卡点，并追问角色与权限配置",
          "impact": "要求描述上一步、下一步、错误提示和真实职责。",
          "consequence": "客户演示总部能建单、门店无法分派。你定位到“权限默认值”这一关键阻断，记录了复现条件。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.pm.03.choice-1",
          "title": "告诉客户新版会彻底简化权限",
          "impact": "安抚情绪，提前承诺改版。",
          "consequence": "客户产生了确定上线的预期。带教会后提醒：未经研发评估不能对外承诺版本。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.pm.03.choice-2",
          "title": "让客户去阅读现有操作手册",
          "impact": "选择最省成本的应对。",
          "consequence": "客户指出手册与实际权限配置不一致，需求未被解决。你需要补做现场复现。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：客户访谈纪要与关键复现步骤",
      "templateId": "interview",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.pm.04"
    },
    {
      "id": "FD.pm.04",
      "source": {
        "routeId": "pm",
        "sceneIndex": 3
      },
      "day": "第3天 周三",
      "time": "11:10",
      "title": "整理PRD与验收条件",
      "person": "pm",
      "context": "已经掌握漏斗和客户复现信息，准备输出需求文档。研发只有两人可投入五个工作日。",
      "talk": [
        "我们需要一份能进入评审的PRD。我希望你把背景、用户流程、边界、验收条件写清楚。",
        "大范围重构权限系统至少三周，不可能在下周二冻结前完成。",
        "这次最难的是“切哪一块先做”，你的建议呢？"
      ],
      "questions": [
        [
          "PRD要求",
          "至少说明目标用户、现有问题、解决方案、范围外、异常流程、验收标准。"
        ],
        [
          "可回滚要求",
          "新模板只能影响新试用企业，不得修改已有付费客户的配置。"
        ]
      ],
      "materials": [
        {
          "id": "FD.pm.04.material-1",
          "text": "可选范围：权限模板、导入向导、提示文案、完整权限重构。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.04.material-2",
          "text": "约束：研发容量约10人日；现有付费企业配置不得被覆盖。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.04.material-3",
          "text": "验收口径：新增试用企业首次建单完成率按企业ID去重。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.pm.04.choice-1",
          "title": "要求一次性重做全部权限管理",
          "impact": "希望彻底解决问题。",
          "consequence": "技术评估至少增加两周，项目将错过冻结窗口。团队要求回到业务价值与交付能力上做取舍。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.pm.04.choice-2",
          "title": "只改页面提示文字以确保按时上线",
          "impact": "降低研发投入。",
          "consequence": "提示成本低，但不能改变店长无法分派的实际阻断；带教要求保留权限方案做最低限度修复。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.pm.04.choice-0",
          "title": "优先默认权限模板＋操作提示，并写清不改存量配置",
          "impact": "把本期范围限定在可控试点。",
          "consequence": "方案进入评审。你明确了适用对象、回滚条件、验收样例，研发评估为可在窗口内完成。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：PRD范围表与验收清单",
      "templateId": "prd",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.pm.05"
    },
    {
      "id": "FD.pm.05",
      "source": {
        "routeId": "pm",
        "sceneIndex": 4
      },
      "day": "第4天 周四",
      "time": "15:30",
      "title": "设计评审与用户路径",
      "person": "design",
      "context": "体验设计师带来两版开通方案：A保留旧布局，B增加角色引导。某些状态下引导会覆盖原配置。",
      "talk": [
        "我做了两版。B的理解成本确实更低，但如果用户已经改过某个角色的权限，再走一遍向导会不会把原设置覆盖？",
        "设计稿看起来不错只是第一步。我们还需要让研发能准确知道每个分支如何表现。",
        "你准备怎么推动评审结论？"
      ],
      "questions": [
        [
          "关键状态",
          "空白企业、已选模板企业、手工编辑过权限的企业要分开处理。"
        ],
        [
          "走查意见",
          "试点客户更关心“能否明确知道下一步”，胜过动画效果。"
        ]
      ],
      "materials": [
        {
          "id": "FD.pm.05.material-1",
          "text": "方案A：现有配置页补提示，实施1人日。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.05.material-2",
          "text": "方案B：增加角色向导，实施3人日；需处理已设置权限的重复进入场景。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.05.material-3",
          "text": "无障碍约束：错误提示需文字可见，不只用颜色表达。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.pm.05.choice-2",
          "title": "坚持A，避免增加任何功能复杂度",
          "impact": "风险最低优先。",
          "consequence": "设计师反馈旧路径仍有理解门槛。方案可执行，但预期转化改善有限，需要说明取舍。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.pm.05.choice-0",
          "title": "定义三种状态及异常提示，要求设计补交互说明",
          "impact": "把路径与边界放在界面精致程度之前。",
          "consequence": "你协同设计补齐状态表，避免覆盖自定义权限。评审确认选择可控的引导方案。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.pm.05.choice-1",
          "title": "直接选B，交互细节边做边定",
          "impact": "优先产品表现效果。",
          "consequence": "研发追问边界状态时没有答案，评审被迫追加会议，工期承压。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：交互状态表与评审结论",
      "templateId": "design",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": "FD.pm.06"
    },
    {
      "id": "FD.pm.06",
      "source": {
        "routeId": "pm",
        "sceneIndex": 5
      },
      "day": "第5天 周五",
      "time": "10:40",
      "title": "技术联调与排期冲突",
      "person": "dev",
      "context": "研发实现发现旧企业权限字段在部分环境缺失，按原方案直接读取会报错。负责人需要你明确优先级。",
      "talk": [
        "我们可以按PRD做，但旧客户有一部分字段为null。直接按新模板渲染会崩。",
        "要么补默认兼容层，要么只限制新试用客户，要么延期。你准备如何处理？",
        "记得你没有权限单独决定上线，重大取舍需要产品负责人确认。"
      ],
      "questions": [
        [
          "兼容风险",
          "旧企业约18%缺少该字段；若灰度范围误配会影响已付费客户。"
        ],
        [
          "排期估算",
          "补兼容层增加1.5人日；仅新企业开关可在0.5人日内完成。"
        ]
      ],
      "materials": [
        {
          "id": "FD.pm.06.material-1",
          "text": "研发看板：权限默认模板开发2人日、单元测试1人日、联调1人日。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.06.material-2",
          "text": "阻塞项：旧版本字段为空，可能导致页面白屏。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.06.material-3",
          "text": "截止：下周二版本冻结，测试窗口仅1.5天。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.pm.06.choice-0",
          "title": "建议限定新试用客户灰度，并提交兼容风险给负责人审批",
          "impact": "控制影响面，留好后续债务记录。",
          "consequence": "负责人批准新客灰度方案，历史企业隔离，联调可以继续。你创建了后续兼容改造工单。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.pm.06.choice-1",
          "title": "先全量上线，监控有问题再回滚",
          "impact": "希望抢时间获取更多数据。",
          "consequence": "技术负责人拒绝对已付费客户承担未经验证的风险。上线策略被退回。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.pm.06.choice-2",
          "title": "全部延期，等兼容层完全实现",
          "impact": "追求一次解决所有问题。",
          "consequence": "可降低部分风险，但失去试点窗口。负责人要求比较“灰度可控”与“全部延期”的业务影响。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：技术阻塞决策记录与灰度方案",
      "templateId": "prd",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.pm.07"
    },
    {
      "id": "FD.pm.07",
      "source": {
        "routeId": "pm",
        "sceneIndex": 6
      },
      "day": "第7天 周二",
      "time": "16:00",
      "title": "UAT验收与缺陷分级",
      "person": "dev",
      "context": "预发布环境中，角色切换后保存按钮偶发无反应。测试记录8次复现2次。产品准备让试点客户参与验收。",
      "talk": [
        "这个问题不是视觉小瑕疵。用户以为保存了，实际上没有，第二天工单可能流错人。",
        "你是需求负责人，今天要决定是否通过验收并向带教说明。",
        "如果暂时无法修完，至少明确阻断条件、回退流程与责任人。"
      ],
      "questions": [
        [
          "复现路径",
          "先切换管理员角色再编辑配置，快速点击保存，概率性丢失提交。"
        ],
        [
          "验收门槛",
          "涉及权限或数据可靠性的问题按阻断缺陷处理；必须有回归测试。"
        ]
      ],
      "materials": [
        {
          "id": "FD.pm.07.material-1",
          "text": "缺陷：切换角色→修改权限→快速保存，偶现未提交。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.07.material-2",
          "text": "预发布环境：版本 build-127；浏览器 Chrome；8次复现2次。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.07.material-3",
          "text": "严重性：可能让管理员误认为配置已保存，导致工作流停滞。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.pm.07.choice-1",
          "title": "认为复现概率较低，先通过验收",
          "impact": "希望不影响版本日期。",
          "consequence": "带教否决了验收结论：关键保存数据不能以发生概率低作为放行理由。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.pm.07.choice-2",
          "title": "只写“保存按钮偶尔失灵”交给研发",
          "impact": "先转交问题，不补证据。",
          "consequence": "研发无法稳定定位，要求补环境、版本、路径和期望结果；处理进度受阻。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.pm.07.choice-0",
          "title": "标记阻断缺陷，提交复现步骤并暂停验收",
          "impact": "保证权限数据正确性并推动复测。",
          "consequence": "缺陷被列为P1阻断，研发增加状态校验，修复后通过相同路径复测。试点延期半天但风险受控。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：缺陷单、严重级别与回归验收记录",
      "templateId": "bug",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.pm.08"
    },
    {
      "id": "FD.pm.08",
      "source": {
        "routeId": "pm",
        "sceneIndex": 7
      },
      "day": "第9天 周四",
      "time": "11:00",
      "title": "灰度反馈与异常解读",
      "person": "ops",
      "context": "灰度试点覆盖20家新企业，其中12家完成首次建单。运营希望立刻对外宣布转化提升。",
      "talk": [
        "老板问是不是从42%涨到60%了。数字好看，但试点只有20家，而且都是销售重点跟进的客户。",
        "如果我们立刻拿它做宣传，就会把试点观察说成验证结论。",
        "你准备怎么向老板表达这组结果？"
      ],
      "questions": [
        [
          "样本偏差",
          "灰度企业有专人培训，历史总体没有同等条件，不能简单因果归因。"
        ],
        [
          "后续计划",
          "扩大到同条件的新客户并做分层比较，至少观察完整一周。"
        ]
      ],
      "materials": [
        {
          "id": "FD.pm.08.material-1",
          "text": "灰度数据：20家新试用企业，12家首次建单。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.08.material-2",
          "text": "历史基线：101/240≈42.1%；灰度样本明显较少。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.08.material-3",
          "text": "灰度仅覆盖来自直销渠道的新客，流量结构有偏差。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.pm.08.choice-2",
          "title": "等数据完全没有不确定性再做任何汇报",
          "impact": "过度规避不确定性。",
          "consequence": "负责人要求至少报告当前事实、风险和下一步实验，不能完全缺席业务决策。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.pm.08.choice-0",
          "title": "报告“20家中12家完成”，强调样本与渠道限制",
          "impact": "描述性汇报，建议持续观察。",
          "consequence": "汇报被采纳为初步信号，管理层批准延长观察，而不是夸大有效性。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.pm.08.choice-1",
          "title": "宣布完成率已显著提升至60%",
          "impact": "将观察直接表述为成功。",
          "consequence": "数据同事提醒没有显著性检验，也没有同条件对照。对外稿被撤回。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：灰度观察简报与下一阶段验证方案",
      "templateId": "metric",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.pm.09"
    },
    {
      "id": "FD.pm.09",
      "source": {
        "routeId": "pm",
        "sceneIndex": 8
      },
      "day": "第10天 周五",
      "time": "17:00",
      "title": "向负责人做实习阶段汇报",
      "person": "pm",
      "context": "你用10个工作日参与了完整的业务闭环。带教希望听到可复用的方法，以及你仍未解决的部分。",
      "talk": [
        "最后一项任务：用三分钟向我汇报。请把事实、动作、结果、不确定性和下一步说明白。",
        "你觉得一个值得信赖的产品经理，最重要的是什么？",
        "这次没有“完美结果”，但可以有可追溯的工作过程。"
      ],
      "questions": [
        [
          "汇报结构",
          "背景→问题证据→本期范围→协作取舍→验证发现→下一步。"
        ],
        [
          "个人反思",
          "区分“我亲自完成的工作”与“团队共同交付的成果”。"
        ]
      ],
      "materials": [
        {
          "id": "FD.pm.09.material-1",
          "text": "阶段成果：问题定义、漏斗核验、客户复现、PRD、状态表、缺陷单、灰度观察。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.09.material-2",
          "text": "未完成：扩大样本、对照验证、旧企业兼容层。",
          "kind": "simulation"
        },
        {
          "id": "FD.pm.09.material-3",
          "text": "注意：实习生参与工作，发布决策由负责人最终审批。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.pm.09.choice-0",
          "title": "按证据链汇报，并说明哪些结论仍需验证",
          "impact": "如实交付、清楚界定贡献与局限。",
          "consequence": "带教评价：汇报完整且能解释取舍。你形成了一份结构清晰的实习项目复盘。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.pm.09.choice-1",
          "title": "强调版本按期完成，弱化风险细节",
          "impact": "突出业务结果。",
          "consequence": "负责人追问灰度样本和存量客户风险，你需要补充证据才能形成可信复盘。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.pm.09.choice-2",
          "title": "只罗列自己做过的每一项工作",
          "impact": "强调工作量。",
          "consequence": "带教建议从“做了什么”升级到“为什么做、带来什么、还有什么没验证”。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：实习专项项目复盘与后续行动清单",
      "templateId": "summary",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": null
    }
  ]
};
