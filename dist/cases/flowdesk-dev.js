// v08 只读素材迁入；企业与业务数据为教学模拟。
export default {
  "id": "flowdesk-dev",
  "careerId": "dev",
  "version": "v09",
  "productName": "FlowDesk",
  "teamName": "砺程科技（教学模拟）",
  "lead": "周景珩",
  "summary": "进入既有代码仓库，处理工单分派异常，从复现、定位、设计修复、代码评审走到灰度回滚。",
  "goal": "修复关键缺陷，同时保证审计记录、测试覆盖和上线回退安全。",
  "assignment": "企业工单分派稳定性专项",
  "duration": "约 22–30 分钟",
  "source": {
    "path": "参考资料/外部版本/职场前传_v08_20261008/story.js",
    "routeId": "dev",
    "nodeCount": 8
  },
  "tasks": [
    {
      "id": "FD.dev.01",
      "source": {
        "routeId": "dev",
        "sceneIndex": 0
      },
      "day": "第1天",
      "time": "09:45",
      "title": "接触真实代码库",
      "person": "dev",
      "context": "你被分配到 FlowDesk 工单路由服务，第一天要完成开发环境配置与缺陷认领。",
      "talk": [
        "欢迎入组。这个项目已经运行三年，不会为了新人把代码重写一遍。",
        "今天先让环境跑起来，读懂路由规则和测试。你不需要马上修完，但必须能说清问题边界。",
        "出现问题时先复现并记录，不要在生产环境直接试。"
      ],
      "questions": [
        [
          "技术栈",
          "Node.js 服务、PostgreSQL、异步事件消费；示例为教学设定。"
        ],
        [
          "测试环境",
          "staging 有脱敏数据，可用于复现；生产只读且受权限控制。"
        ]
      ],
      "materials": [
        {
          "id": "FD.dev.01.material-1",
          "text": "仓库：route-service；默认分支受保护，提交需PR审查。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.01.material-2",
          "text": "问题单：FD-3182，门店管理员变更后部分工单分派失败。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.01.material-3",
          "text": "规范：不得在日志中输出手机号或客户敏感字段。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.dev.01.choice-1",
          "title": "直接在生产环境加日志排查",
          "impact": "追求最快定位。",
          "consequence": "导师立即制止：生产日志涉及客户敏感信息且需审批。你回到脱敏环境排查。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.dev.01.choice-2",
          "title": "直接改派单条件试试",
          "impact": "先动手验证猜想。",
          "consequence": "测试出现非预期分派，你需要先弄清权限与事件处理顺序。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.dev.01.alternative",
          "title": "先写最小复现用例，再检查本地调用链",
          "impact": "调整取证与协作顺序，保留本次业务约束。",
          "consequence": "你先准备复现用例。下一幕须核对环境版本，避免把环境差异当作修复成功。",
          "viable": true,
          "variant": "alternative"
        },
        {
          "id": "FD.dev.01.choice-0",
          "title": "先配置环境、跑测试并阅读模块调用链",
          "impact": "理解系统再修改。",
          "consequence": "你复现了基础接口，发现分派由事件消费者异步更新，而非前端按钮直接写入。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：环境清单、调用链图与复现准备",
      "templateId": "bug",
      "operationKind": "dev",
      "documentRequired": false,
      "nextTaskId": "FD.dev.02"
    },
    {
      "id": "FD.dev.02",
      "source": {
        "routeId": "dev",
        "sceneIndex": 1
      },
      "day": "第2天",
      "time": "11:20",
      "title": "稳定复现缺陷",
      "person": "ops",
      "context": "客服反馈两个客户存在“工单已提交但未分配处理人”。你需要整理可复现条件。",
      "talk": [
        "客户问为什么工单没人接。今天下午客服就要给答复。",
        "你需要的是能交给其他研发重复运行的复现步骤，而不是一句“我这边也有问题”。",
        "你准备先核对哪个条件？"
      ],
      "questions": [
        [
          "复现线索",
          "缓存TTL 10分钟；组织关系变更事件可能延迟。"
        ],
        [
          "沟通要求",
          "不要向客户承诺具体修复时点，先提供受控临时处置建议。"
        ]
      ],
      "materials": [
        {
          "id": "FD.dev.02.material-1",
          "text": "问题记录：地区门店被停用后重新启用，旧管理员缓存未失效。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.02.material-2",
          "text": "错误发生于组织权限变更之后的10分钟内。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.02.material-3",
          "text": "参考环境：staging，脱敏账号，版本2.8.4。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.dev.02.choice-2",
          "title": "直接清空所有企业缓存",
          "impact": "试图快速消除缓存干扰。",
          "consequence": "导师提醒全量缓存清理可能带来性能波动和跨租户风险，不予执行。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.dev.02.choice-0",
          "title": "构建“停用→启用→提交工单”复现用例",
          "impact": "固定环境、版本、期望与实际值。",
          "consequence": "复现稳定出现，技术负责人确认与缓存失效有关，并为问题单补全证据。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.dev.02.choice-1",
          "title": "告诉客服建议客户反复刷新",
          "impact": "让客户先绕过问题。",
          "consequence": "刷新前端不能更新后端权限缓存，客户问题持续。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：可复现缺陷单与影响范围",
      "templateId": "bug",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.dev.03"
    },
    {
      "id": "FD.dev.03",
      "source": {
        "routeId": "dev",
        "sceneIndex": 2
      },
      "day": "第3天",
      "time": "15:00",
      "title": "定位根因与方案评估",
      "person": "dev",
      "context": "你从日志和事件链路中发现：组织变更事件存在重试，但缓存失效消息仅首次发送。",
      "talk": [
        "别只盯住报错行。要弄清楚为什么数据会在错误时机保持旧状态。",
        "修复可以是加强事件幂等，也可以是加读取兜底。两者会影响时延和代码复杂度。",
        "你怎么向我推荐方案？"
      ],
      "questions": [
        [
          "隐含风险",
          "同一事件可能被重复消费；修复应对重复执行安全。"
        ],
        [
          "实现边界",
          "优先局部修复，不允许绕过租户隔离。"
        ]
      ],
      "materials": [
        {
          "id": "FD.dev.03.material-1",
          "text": "消息链路：组织变更 → 事件消费者 → 路由缓存失效。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.03.material-2",
          "text": "异常：重试时跳过失效通知；旧权限继续被使用。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.03.material-3",
          "text": "风险：补消息可能引发重复更新，需考虑幂等。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.dev.03.choice-0",
          "title": "修复失效通知重试，并补幂等与读取校验",
          "impact": "同时解决根因和异常重复执行。",
          "consequence": "你形成了清晰的设计说明，方案通过技术评审，并要求补并发测试。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.dev.03.choice-1",
          "title": "前端点击分派时每次强制刷新页面",
          "impact": "只绕开表面现象。",
          "consequence": "技术负责人指出后台自动分派仍会受到影响，方案退回。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.dev.03.choice-2",
          "title": "全量取消所有缓存",
          "impact": "彻底避免旧缓存。",
          "consequence": "性能评估显示数据库压力会大幅增加，改造范围过大。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：根因分析与技术方案记录",
      "templateId": "bug",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.dev.04"
    },
    {
      "id": "FD.dev.04",
      "source": {
        "routeId": "dev",
        "sceneIndex": 3
      },
      "day": "第4天",
      "time": "14:30",
      "title": "提交代码与单测",
      "person": "dev",
      "context": "实现完成，单元测试通过，但同事评审指出只覆盖了成功路径，没有模拟消息重复和乱序。",
      "talk": [
        "代码能跑和代码可交付是两回事。这里风险主要在“偶现”和“异步”。",
        "评审不会因为你是实习生就跳过边界条件。",
        "你准备怎样修改PR？"
      ],
      "questions": [
        [
          "测试优先",
          "覆盖重复消费、乱序、无权限及异常重试。"
        ],
        [
          "安全要求",
          "日志不能包含完整客户联系方式、token、原始个人数据。"
        ]
      ],
      "materials": [
        {
          "id": "FD.dev.04.material-1",
          "text": "PR #481：新增缓存失效重试逻辑。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.04.material-2",
          "text": "已覆盖：组织变更一次、正常分派。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.04.material-3",
          "text": "缺失：重复事件、乱序事件、租户隔离、空权限。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.dev.04.choice-1",
          "title": "让评审人先合并，线上再观察",
          "impact": "把质量问题留给生产。",
          "consequence": "评审拒绝合并，指出问题正与低概率异常有关。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.dev.04.choice-2",
          "title": "删除相关日志以避免被追问",
          "impact": "回避问题定位与隐私风险。",
          "consequence": "导师解释需要脱敏结构化日志，不应彻底失去可观测性。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.dev.04.choice-0",
          "title": "补充重复与乱序测试，检查敏感日志后再提交",
          "impact": "对关键异常做可重复验证。",
          "consequence": "PR第二轮通过。你理解了为什么代码评审重点关注系统长期稳定性。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：通过审查的PR及测试用例",
      "templateId": "bug",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.dev.05"
    },
    {
      "id": "FD.dev.05",
      "source": {
        "routeId": "dev",
        "sceneIndex": 4
      },
      "day": "第5天",
      "time": "16:20",
      "title": "联调遇到依赖冲突",
      "person": "pm",
      "context": "产品安排UAT，但测试环境使用旧版路由服务镜像，缺陷仍会复现。",
      "talk": [
        "我们刚在UAT里又碰到同样的问题。是你修复没生效，还是环境根本没更新？",
        "我们要迅速查清，而不是把锅推给测试。",
        "你会先拿什么证据？"
      ],
      "questions": [
        [
          "环境核对",
          "检查镜像tag、部署时间、服务版本接口返回。"
        ],
        [
          "协作原则",
          "同步事实、阻断点、责任人和预计下次更新时间。"
        ]
      ],
      "materials": [
        {
          "id": "FD.dev.05.material-1",
          "text": "部署记录：staging镜像仍为2.8.4；修复分支构建为2.8.5-rc1。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.05.material-2",
          "text": "测试负责人误以为已更新环境。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.05.material-3",
          "text": "距离冻结时间还有一天。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.dev.05.choice-2",
          "title": "临时在staging手动覆盖二进制而不记录",
          "impact": "希望快速消除差异。",
          "consequence": "环境发生不可追溯变更，回归结果失去可信度，被要求恢复标准部署。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.dev.05.choice-0",
          "title": "核对构建版本及部署记录，再与测试同步结论",
          "impact": "用证据定位联调阻断。",
          "consequence": "确认是旧镜像未替换。你协调部署后复测通过，记录了环境变更过程。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.dev.05.choice-1",
          "title": "认为代码没问题，要求测试自己解决",
          "impact": "迅速甩开责任。",
          "consequence": "测试仍无法继续，技术负责人要求你共同核对环境信息。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：联调版本核对与复测记录",
      "templateId": "bug",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": "FD.dev.06"
    },
    {
      "id": "FD.dev.06",
      "source": {
        "routeId": "dev",
        "sceneIndex": 5
      },
      "day": "第7天",
      "time": "10:30",
      "title": "告警与异常处理",
      "person": "ops",
      "context": "灰度上线后，路由错误率下降，但消息消费延迟从0.8秒升至2.6秒。运营担心高峰时段积压。",
      "talk": [
        "我们解决了分派失败，但用户现在觉得处理慢了。",
        "如果只看错误率，可能漏掉体验下降的另一面。",
        "你会给值班负责人什么建议？"
      ],
      "questions": [
        [
          "上线策略",
          "灰度不等于全量，允许受控暂停或回退。"
        ],
        [
          "排查方向",
          "检查新增校验查询是否导致数据库负载与缓存命中下降。"
        ]
      ],
      "materials": [
        {
          "id": "FD.dev.06.material-1",
          "text": "灰度对象：8家试点企业。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.06.material-2",
          "text": "主要指标：错误率下降；P95延迟从0.8s到2.6s。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.06.material-3",
          "text": "告警阈值：P95超过2秒持续10分钟需评估回退。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.dev.06.choice-0",
          "title": "先暂停扩量，追踪延迟来源并给出回退阈值",
          "impact": "兼顾故障修复与性能影响。",
          "consequence": "负责人同意维持小流量，待优化额外查询后再考虑扩量。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.dev.06.choice-1",
          "title": "错误率下降就继续扩量",
          "impact": "只看一个成功指标。",
          "consequence": "值班团队提醒P95已超过阈值，扩量申请被驳回。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.dev.06.choice-2",
          "title": "直接删除新增校验绕过延迟",
          "impact": "用旧实现换回性能。",
          "consequence": "可能恢复原始缺陷，导师要求先分析性能瓶颈再变更。",
          "viable": false,
          "sourceIndex": 2
        }
      ],
      "deliverable": "交付物：灰度监控判断与回退预案",
      "templateId": "bug",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.dev.07"
    },
    {
      "id": "FD.dev.07",
      "source": {
        "routeId": "dev",
        "sceneIndex": 6
      },
      "day": "第9天",
      "time": "15:10",
      "title": "补齐文档与交接",
      "person": "dev",
      "context": "优化后延迟恢复到1.1秒。技术负责人要求把排查过程写进Runbook，交给下一班值班同事。",
      "talk": [
        "代码合并后没人知道怎么维护，这样的交付不算完成。",
        "请把关键判断和回退步骤留下来，尤其是你踩过的坑。",
        "写文档时最不能缺什么？"
      ],
      "questions": [
        [
          "值班视角",
          "别人要在凌晨故障发生时能按步骤排查。"
        ],
        [
          "交付边界",
          "明确哪些数据观察是事实，哪些尚未长期验证。"
        ]
      ],
      "materials": [
        {
          "id": "FD.dev.07.material-1",
          "text": "值班手册需要：症状、影响、复现、排查命令、回退条件、联系人。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.07.material-2",
          "text": "敏感信息规范：截图须脱敏；不暴露真实客户ID。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.07.material-3",
          "text": "上线结果：试点错误率下降，观察窗口较短。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.dev.07.choice-1",
          "title": "只保留代码注释和PR链接",
          "impact": "文档工作最少化。",
          "consequence": "值班同事无法快速找到排障步骤，需要补充运行手册。",
          "viable": false,
          "sourceIndex": 1
        },
        {
          "id": "FD.dev.07.choice-2",
          "title": "记录生产用户信息作为“真实样例”",
          "impact": "希望文档足够完整。",
          "consequence": "安全负责人要求删除敏感数据，改用脱敏样例。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.dev.07.choice-0",
          "title": "整理复现、告警阈值、排查路径与回滚步骤",
          "impact": "留下可操作的维护手册。",
          "consequence": "值班团队成功按文档模拟排障。技术负责人认可交接质量。",
          "viable": true,
          "sourceIndex": 0
        }
      ],
      "deliverable": "交付物：运维手册与事故预案",
      "templateId": "metric",
      "operationKind": null,
      "documentRequired": false,
      "nextTaskId": "FD.dev.08"
    },
    {
      "id": "FD.dev.08",
      "source": {
        "routeId": "dev",
        "sceneIndex": 7
      },
      "day": "第10天",
      "time": "16:40",
      "title": "研发实习复盘",
      "person": "dev",
      "context": "两周的修复专项进入复盘，主管要听你如何从缺陷走到可靠上线。",
      "talk": [
        "我不会只看你写了多少行代码。请说清楚你的假设、验证方法，以及什么时候应该主动升级风险。",
        "尤其是那次消费延迟，你当时怎么决定暂停扩量？",
        "最后一段汇报你会怎样组织？"
      ],
      "questions": [
        [
          "复盘结构",
          "故障影响→根因→修复与测试→灰度指标→风险及改进。"
        ],
        [
          "能力边界",
          "不可把团队审批上线表述成个人独立发布生产系统。"
        ]
      ],
      "materials": [
        {
          "id": "FD.dev.08.material-1",
          "text": "产出：复现脚本、根因说明、PR、自动化测试、联调记录、Runbook。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.08.material-2",
          "text": "关键权衡：正确性、时延、灰度范围与上线风险。",
          "kind": "simulation"
        },
        {
          "id": "FD.dev.08.material-3",
          "text": "流程：实习提交代码，由团队审核与审批后上线。",
          "kind": "simulation"
        }
      ],
      "choices": [
        {
          "id": "FD.dev.08.choice-2",
          "title": "强调自己单独修复并上线所有功能",
          "impact": "夸大个人授权。",
          "consequence": "导师提醒所有上线均经过团队审查，实习汇报应准确归因。",
          "viable": false,
          "sourceIndex": 2
        },
        {
          "id": "FD.dev.08.choice-0",
          "title": "按证据链复盘，并区分个人贡献与团队结果",
          "impact": "反思方法、边界和可靠性交付。",
          "consequence": "你完成可核验的技术实习报告，导师建议继续学习异步系统与可观测性。",
          "viable": true,
          "sourceIndex": 0
        },
        {
          "id": "FD.dev.08.choice-1",
          "title": "只展示修复前后错误率变化",
          "impact": "用成果代替过程。",
          "consequence": "导师要求补充延迟副作用与风险决策，否则复盘不完整。",
          "viable": false,
          "sourceIndex": 1
        }
      ],
      "deliverable": "交付物：研发专项复盘与成长计划",
      "templateId": "summary",
      "operationKind": null,
      "documentRequired": true,
      "nextTaskId": null
    }
  ]
};
