// v08 只读素材迁入；企业与业务数据为教学模拟。
export default {
  "id": "flowdesk-brand",
  "careerId": "brand",
  "version": "v09",
  "productName": "FlowDesk",
  "teamName": "砺程科技（教学模拟）",
  "lead": "唐乐怡",
  "summary": "在企业软件产品发布中负责营销执行支持，从目标受众、Brief、素材审批，到CRM归因和线索质量复盘。",
  "goal": "围绕有效商机建立可测量传播链路，并严格核对对外承诺和数据口径。",
  "assignment": "企业客户线索获取活动",
  "duration": "约 22–30 分钟",
  "source": {
    "path": "参考资料/外部版本/职场前传_v08_20261008/story.js",
    "routeId": "brand",
    "nodeCount": 8
  },
  "tasks": [
    {
      "id": "FD.brand.01",
      "source": {
        "routeId": "brand",
        "sceneIndex": 0
      },
      "day": "第1天",
      "time": "10:30",
      "title": "市场活动Kick-off",
      "person": "ops",
      "context": "FlowDesk准备发布“多门店工单管理”新能力。市场部给出为期两周的小型获客活动预算。",
      "talk": [
        "老板说“希望声量做大点”，但这不是可执行的Brief。",
        "市场不是纯设计文案，我们要明确定义给谁看、看完做什么。",
        "你参加第一次Kick-off会，先确认什么？"
      ],
      "questions": [
        [
          "营销指标",
          "曝光、点击、表单线索、销售接受线索是不同层级。"
        ],
        [
          "预算规范",
          "物料、渠道、活动平台等支出需按审批预算执行。"
        ]
      ],
      "materials": [
        {
          "id": "FD.brand.01.material-1",
          "text": "活动预算：80,000元（教学模拟）。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.01.material-2",
          "text": "目标：获取目标行业企业的有效咨询，避免只追求曝光。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.01.material-3",
          "text": "目标行业：连锁零售、维修服务、区域服务商。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.brand.01.choice-2",
          "title": "把80,000元平均分到所有渠道",
          "impact": "以分配预算取代策略。",
          "consequence": "市场经理要求先看受众与渠道匹配，再做预算分配。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.brand.01.alternative",
          "title": "先做目标行业小样本触达，再确认有效咨询标准",
          "impact": "调整取证与协作顺序，保留本次业务约束。",
          "consequence": "你先准备小样本触达。后续预算会保留验证空间，并检查线索能否进入销售队列。",
          "viable": true,
          "variant": "alternative"
        },
        {
          "id": "FD.brand.01.choice-0",
          "title": "明确目标行业、目标行动和有效线索标准",
          "impact": "让传播目标直接关联商业问题。",
          "consequence": "你完成可执行的Campaign Brief草案，销售与市场同意统一线索定义。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.brand.01.choice-1",
          "title": "先把海报设计得更有冲击力",
          "impact": "从视觉表现启动项目。",
          "consequence": "团队追问受众和转化路径，物料暂时无法定稿。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：Campaign Brief初稿",
      "templateId": "marketing",
      "operationKind": "brand",
      "documentRequired": false,
      "nextTaskId": "FD.brand.02"
    },
    {
      "id": "FD.brand.02",
      "source": {
        "routeId": "brand",
        "sceneIndex": 1
      },
      "day": "第2天",
      "time": "14:10",
      "title": "受众细分与价值主张",
      "person": "pm",
      "context": "产品方强调新能力适合多门店企业，但希望市场避免“人人都需要”的模糊话术。",
      "talk": [
        "卖点不能全部堆在一句话里。",
        "财务负责人看重成本，区域经理看重响应，IT管理员看重权限可控。",
        "如果主KV只能突出一件事，你怎么取舍？"
      ],
      "questions": [
        [
          "价值主张",
          "基于目标用户真实痛点，不给出无法核实的ROI。"
        ],
        [
          "文案要求",
          "避免未经证实的“行业第一”“效率翻倍”等绝对表达。"
        ]
      ],
      "materials": [
        {
          "id": "FD.brand.02.material-1",
          "text": "ICP：20–200家门店的连锁企业，有跨店工单协同需求。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.02.material-2",
          "text": "客户痛点：跨店派单不清、响应时效难追踪、权限配置复杂。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.02.material-3",
          "text": "证据：若干客户内部试点反馈，尚无大规模因果验证。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.brand.02.choice-0",
          "title": "选择“跨门店工单可追踪”，配业务情景说明",
          "impact": "聚焦可解释的目标痛点。",
          "consequence": "产品方认可表达方向，销售可以用具体场景展开讲解。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.brand.02.choice-1",
          "title": "主打“自动节省50%人工成本”",
          "impact": "用强数字吸引关注。",
          "consequence": "法务要求提供证据，否则撤下文案；资料无法支持该承诺。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.brand.02.choice-2",
          "title": "同时展示所有功能点",
          "impact": "希望信息全面。",
          "consequence": "受众不清楚重点，首版物料信息过载。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：受众分层与主信息矩阵",
      "templateId": "marketing",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.brand.03"
    },
    {
      "id": "FD.brand.03",
      "source": {
        "routeId": "brand",
        "sceneIndex": 2
      },
      "day": "第3天",
      "time": "11:40",
      "title": "制作与法务审核",
      "person": "design",
      "context": "设计师交付了三套KV，市场经理要求今天定稿；法务提醒涉及客户案例需取得授权。",
      "talk": [
        "B和C看起来更有说服力，但这类客户信息不是我们想用就能用。",
        "今天能否按时发布，要看审核与素材替代方案。",
        "你怎么协调设计和法务？"
      ],
      "questions": [
        [
          "素材权限",
          "客户标识和案例须按合同或书面授权使用。"
        ],
        [
          "替代策略",
          "可用去标识化的模拟流程图说明产品能力。"
        ]
      ],
      "materials": [
        {
          "id": "FD.brand.03.material-1",
          "text": "素材A：使用示意流程图，无真实客户名称。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.03.material-2",
          "text": "素材B：真实客户后台截图，含企业名称。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.03.material-3",
          "text": "素材C：品牌联名案例，但客户书面授权尚未回收。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.brand.03.choice-1",
          "title": "先发布客户截图，随后再补授权",
          "impact": "抢占时间窗口。",
          "consequence": "法务要求立即撤回，给市场计划造成额外风险。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.brand.03.choice-2",
          "title": "取消全部素材发布",
          "impact": "避免任何风险。",
          "consequence": "市场经理建议采用合规替代素材，不必停止整个活动。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.brand.03.choice-0",
          "title": "先用授权明确的示意图，其他案例待审批",
          "impact": "保证上线合法合规。",
          "consequence": "营销物料如期进入排期，客户联名素材被列为后续补充。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：审核通过的创意清单",
      "templateId": "marketing",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.brand.04"
    },
    {
      "id": "FD.brand.04",
      "source": {
        "routeId": "brand",
        "sceneIndex": 3
      },
      "day": "第4天",
      "time": "15:00",
      "title": "渠道与追踪部署",
      "person": "dev",
      "context": "活动准备在行业公众号、搜索渠道和邮件触达中上线。技术需要市场明确UTM和表单字段。",
      "talk": [
        "你明天要看效果，今天就得保证数据能被正确归因。",
        "如果UTM乱填、表单不进CRM，后面再漂亮的复盘都是猜。",
        "你怎么把需求交给技术？"
      ],
      "questions": [
        [
          "必填追踪",
          "utm_source、utm_medium、utm_campaign、campaign_id。"
        ],
        [
          "CRM校验",
          "测试线索需进入正确队列，并标记为test避免污染报表。"
        ]
      ],
      "materials": [
        {
          "id": "FD.brand.04.material-1",
          "text": "渠道：行业媒体、搜索广告、定向邮件。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.04.material-2",
          "text": "转化事件：有效表单提交 → CRM创建线索 → 销售接受。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.04.material-3",
          "text": "表单合规：收集必要工作联系信息并告知使用目的。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.brand.04.choice-2",
          "title": "只把落地页设计稿发给技术",
          "impact": "忽略数据和流程要求。",
          "consequence": "技术反复追问字段定义与错误行为，开发效率下降。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.brand.04.choice-0",
          "title": "统一UTM命名并联测表单到CRM全链路",
          "impact": "确保可追溯归因。",
          "consequence": "联测找到了字段映射错误并及时修复，活动上线后的线索来源可查。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.brand.04.choice-1",
          "title": "先发布，后面靠点击量估算效果",
          "impact": "依赖粗略数字。",
          "consequence": "CRM无法区分来源，销售无法判断哪个渠道的线索有效。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：渠道追踪规范与表单联测记录",
      "templateId": "marketing",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.brand.05"
    },
    {
      "id": "FD.brand.05",
      "source": {
        "routeId": "brand",
        "sceneIndex": 4
      },
      "day": "第6天",
      "time": "10:00",
      "title": "上线后观察数据",
      "person": "ops",
      "context": "活动上线48小时，浏览量不错但咨询数量有限。需要区分曝光、点击和有效线索。",
      "talk": [
        "媒体部门说“已经12万曝光，效果很好”。销售却认为线索质量一般。",
        "两个说法不冲突，因为他们看的根本不是同一层指标。",
        "你会怎么向经理汇报？"
      ],
      "questions": [
        [
          "漏斗口径",
          "曝光→点击→表单→去重线索→销售接受。"
        ],
        [
          "注意",
          "48小时数据不能证明最终获客成本或收入结果。"
        ]
      ],
      "materials": [
        {
          "id": "FD.brand.05.material-1",
          "text": "48小时曝光 120,000 次，落地页点击 3,600 次。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.05.material-2",
          "text": "提交表单 96 条，其中去重后71条。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.05.material-3",
          "text": "销售接受线索 18 条，尚未形成最终订单。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.brand.05.choice-0",
          "title": "按漏斗分层展示96→71→18并标出待跟进项",
          "impact": "用业务层指标解释效果。",
          "consequence": "经理决定先排查表单线索质量和销售退回原因，而非继续盲目扩量。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.brand.05.choice-1",
          "title": "只汇报120,000曝光和点击率",
          "impact": "突出表面传播成绩。",
          "consequence": "销售质疑有效线索不足，报告需要补充下游漏斗。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.brand.05.choice-2",
          "title": "按96条表单全部算有效商机",
          "impact": "扩大阶段成果。",
          "consequence": "数据团队指出重复与无效线索混入，指标必须重算。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：活动48小时转化漏斗",
      "templateId": "marketing",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": "FD.brand.06"
    },
    {
      "id": "FD.brand.06",
      "source": {
        "routeId": "brand",
        "sceneIndex": 5
      },
      "day": "第7天",
      "time": "14:45",
      "title": "销售反馈与线索诊断",
      "person": "hr",
      "context": "销售反馈不少表单来自个人学习者而非目标企业，成交质量低。需要与销售核实资格标准。",
      "talk": [
        "投放平台能带来流量，但不一定是对的客户。",
        "现在的问题不是一味加预算，而是看渠道带来的企业是否符合ICP。",
        "你怎么提出优化策略？"
      ],
      "questions": [
        [
          "资格标准",
          "企业规模、业务场景、需求明确程度、是否同意销售联系。"
        ],
        [
          "动作空间",
          "调整定向、修改落地页文案、必要时缩减低质渠道投入。"
        ]
      ],
      "materials": [
        {
          "id": "FD.brand.06.material-1",
          "text": "71条去重线索中有28条个人用途咨询。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.06.material-2",
          "text": "18条被销售接受，主要来自连锁维修与零售公司。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.06.material-3",
          "text": "市场需要重新定义MQL与SQL转化边界。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.brand.06.choice-1",
          "title": "提高投放预算继续做曝光",
          "impact": "通过流量规模覆盖问题。",
          "consequence": "低质线索持续占用销售时间，预算效率受质疑。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.brand.06.choice-2",
          "title": "把个人咨询线索全部移交销售强跟进",
          "impact": "将资格判断下推。",
          "consequence": "销售认为资源浪费，要求市场先完成基础筛选。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.brand.06.choice-0",
          "title": "按照ICP检查线索质量并调整定向与表单问题",
          "impact": "减少非目标流量。",
          "consequence": "新版本过滤部分个人咨询，市场与销售约定每周复盘资格标准。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：线索质量诊断与投放调整单",
      "templateId": "metric",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.brand.07"
    },
    {
      "id": "FD.brand.07",
      "source": {
        "routeId": "brand",
        "sceneIndex": 6
      },
      "day": "第9天",
      "time": "11:30",
      "title": "预算结算与渠道对比",
      "person": "ops",
      "context": "渠道A带来最多曝光，渠道B产生更多销售接受线索。财务希望你根据当前数据给出后续预算方向。",
      "talk": [
        "不做归因校验，就无法说哪个渠道更有效。",
        "这只是阶段数据，还不能等同于真实获客成本，因为合同转化尚未发生。",
        "你准备怎么对比？"
      ],
      "questions": [
        [
          "比较口径",
          "用相同时间窗与一致资格标准，计算每条被销售接受线索成本。"
        ],
        [
          "预算审批",
          "下一轮预算仍需市场负责人和财务审核。"
        ]
      ],
      "materials": [
        {
          "id": "FD.brand.07.material-1",
          "text": "渠道A：花费25,000元，销售接受线索4条。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.07.material-2",
          "text": "渠道B：花费18,000元，销售接受线索10条。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.07.material-3",
          "text": "数据窗口短，线索成熟时间可能不同；部分成本尚未结算。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.brand.07.choice-2",
          "title": "把全部剩余预算即时转移到B",
          "impact": "在未审批下大幅调整。",
          "consequence": "财务冻结未经批准的调整，要求重新提交预算申请。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.brand.07.choice-0",
          "title": "计算阶段有效线索成本并说明时间与归因局限",
          "impact": "给出可审议的预算依据。",
          "consequence": "财务认可“当前阶段渠道B更优”的谨慎结论，决定继续观察后再审批扩量。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.brand.07.choice-1",
          "title": "直接宣布渠道B长期ROI更高",
          "impact": "提前给出投资回报结论。",
          "consequence": "财务追问最终签约与回款，当前数据无法回答。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：渠道阶段效率分析与预算建议",
      "templateId": "marketing",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.brand.08"
    },
    {
      "id": "FD.brand.08",
      "source": {
        "routeId": "brand",
        "sceneIndex": 7
      },
      "day": "第10天",
      "time": "16:20",
      "title": "市场项目复盘",
      "person": "ops",
      "context": "营销活动进入阶段复盘，主管希望你说明传播与业务质量的联系。",
      "talk": [
        "好的市场执行不在于“图做得多好看”，更要知道内容把什么人带到了业务里。",
        "请把每一次调整背后的证据说明白。",
        "你会怎样总结这个专项？"
      ],
      "questions": [
        [
          "复盘重点",
          "目标人群→传播主张→渠道触达→线索质量→后续实验。"
        ],
        [
          "能力成长",
          "继续练习数据口径、商业归因和跨团队Brief协作。"
        ]
      ],
      "materials": [
        {
          "id": "FD.brand.08.material-1",
          "text": "交付：Campaign Brief、受众定位、合规物料、追踪方案、转化漏斗、线索质量分析。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.08.material-2",
          "text": "尚需验证：销售成交、回款、长期渠道贡献。",
          "kind": "simulation"
        },
        {
          "id": "FD.brand.08.material-3",
          "text": "规范：不得将教学模拟指标宣传为真实公司成果。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.brand.08.choice-0",
          "title": "用漏斗与业务反馈复盘，并保留未验证结论",
          "impact": "形成完整商业传播分析。",
          "consequence": "主管认可报告的逻辑性和审慎性，建议深化实验设计与数据分析。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.brand.08.choice-1",
          "title": "把总曝光作为唯一成功标准",
          "impact": "只强调传播规模。",
          "consequence": "主管要求补销售接受线索与预算效率，否则难以评估业务价值。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.brand.08.choice-2",
          "title": "写“活动已带来确定收入增长”",
          "impact": "将意向线索等同订单。",
          "consequence": "财务无法核实，报告需要纠正。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：企业营销专项复盘",
      "templateId": "summary",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": null
    }
  ]
};
