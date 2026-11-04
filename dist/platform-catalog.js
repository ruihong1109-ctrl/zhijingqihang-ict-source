import {DOCUMENT_TEMPLATES, EVALUATION_CASES} from './platform-journey.js';

/** 职场前传 v14 教学目录。共享数据接口见 docs/V14-IMPLEMENTATION-CONTRACT.md。 */
const freeze = value => { if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };

// Open-response content only. API owns submission, storage and evidence completeness feedback.
export const TRANSFER_TASK = freeze({
  id: 'community-tool-pickup-v13',
  version: '2026-10-11.2',
  title: '新场景自检：帮社区成员安排工具站取件',
  scenario: '【原创虚构情境】社区共享工具站提供电钻借取。材料 TR-R01（站内借用说明）写：电钻仅供会员本人借取；借用时须确认安全培训仍有效；取件窗口为周六10:00—16:00。材料 TR-R02（本周值班留言）写：电钻库存和预约结果以当天值班员确认记录为准。来访者说：“我上月参加过培训，周六想替朋友拿一把电钻。”你不知道来访者与朋友各自的会员状态、培训有效期，也还没有预约确认记录。这些材料和人物全部是练习设定。',
  prompt: '请写一段开放式短答（建议120—300字），帮助来访者决定下一步：指出需要先澄清的信息，依据所给材料安排准备与确认步骤，并说明尚无法确定的部分如何处理。引用材料编号即可；按现有证据作判断，也可提出有理由的其他安排。',
  criteria: [
    {id:'conditions', label:'适用条件有依据', description:'观察短答是否说明需要确认哪些会影响借取资格、时间或预约的信息，并将判断对应到所给材料或来访者原话。'},
    {id:'action-plan', label:'下一步可以执行', description:'观察短答是否给出有顺序的准备、询问或确认步骤，并说明取件安排依赖哪些确认结果。'},
    {id:'uncertainty', label:'已知与待确认分清', description:'观察短答是否区分已给出的规则与缺失事实，说明无法确认时怎样继续或调整安排。'}
  ],
  sourceType: 'original-teaching',
  simulation: true
});

export const CAREERS = freeze([
  {
    "id": "ai-pm",
    "category": "产品与技术",
    "title": "AI 产品经理",
    "summary": "确定值得解决的用户问题，把模型、数据和工具能力转成可用的产品，协调团队验证效果、推进上线与迭代。",
    "responsibilities": [
      "研究用户需求与使用场景，确定问题、产品目标和成功指标。",
      "评估模型与工具的能力边界，比较方案的效果、成本和响应速度。",
      "编写需求、交互流程和验收条件，制定范围及优先级。",
      "协调算法、研发、设计和业务，明确数据、接口、排期与交付依赖。",
      "设计评估并分析试用反馈，推动问题修复、上线验证和持续迭代。"
    ],
    "skills": [
      "用户研究与问题定义",
      "产品需求与优先级判断",
      "模型、数据与工具能力理解",
      "评估设计与指标分析",
      "效果、成本与风险判断",
      "跨团队协作与上线推进"
    ],
    "path": [
      "入门：写出有来源的问题简报，完成一次带工具的任务核对。",
      "进阶：独立负责一个功能的需求、评估与交付。",
      "拓展：负责多场景产品策略、评估体系和持续运营。"
    ],
    "courseIds": [
      "ai-pm"
    ],
    "categoryId": "product",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "platform-pm",
    "category": "产品与技术",
    "title": "平台产品经理",
    "summary": "规划共用能力、权限和接入流程，让多个业务可靠使用平台。",
    "responsibilities": [
      "梳理业务接入需求和共用能力边界。",
      "制定接口、权限、配额和服务质量要求。",
      "协调迁移、兼容和使用反馈，判断投入顺序。"
    ],
    "skills": [
      "业务建模",
      "接口理解",
      "权限设计",
      "需求排序",
      "服务指标"
    ],
    "path": [
      "入门：完成一个业务接入说明。",
      "进阶：负责一项共用能力的迭代与迁移。",
      "拓展：管理跨业务平台路线和治理规则。"
    ],
    "courseIds": [
      "platform-pm"
    ],
    "categoryId": "product",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "ux-designer",
    "category": "产品与技术",
    "title": "用户体验设计师",
    "summary": "把复杂任务和失败状态设计成用户能够理解、完成和恢复的流程。",
    "responsibilities": [
      "梳理任务流程、信息层级和关键状态。",
      "制作原型及交互说明，与研发核对实现。",
      "开展可用性走查，依据观察修订设计。"
    ],
    "skills": [
      "信息架构",
      "交互原型",
      "可用性观察",
      "无障碍设计",
      "设计说明"
    ],
    "path": [
      "入门：设计一个完整任务流程及异常状态。",
      "进阶：独立推进功能的研究、原型和验收。",
      "拓展：维护跨产品设计规范与体验指标。"
    ],
    "courseIds": [
      "ux-designer"
    ],
    "categoryId": "product",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "user-researcher",
    "category": "数据与研究",
    "title": "用户研究员",
    "summary": "用恰当的方法判断用户遇到了什么问题，并说明结论适用的范围。",
    "responsibilities": [
      "界定研究问题，选择招募和研究方法。",
      "组织访谈或任务观察，保存同意和匿名记录。",
      "分析反例和差异，向团队说明证据与建议。"
    ],
    "skills": [
      "研究设计",
      "非诱导提问",
      "观察记录",
      "定性分析",
      "研究伦理"
    ],
    "path": [
      "入门：完成研究计划和可追溯的观察记录。",
      "进阶：独立执行研究并参与产品决策。",
      "拓展：建立持续研究机制和研究质量标准。"
    ],
    "courseIds": [
      "user-researcher"
    ],
    "categoryId": "data",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "agent-engineer",
    "category": "产品与技术",
    "title": "Agent 应用工程师",
    "summary": "实现模型、上下文和工具的协作，并使失败可定位、可恢复。",
    "responsibilities": [
      "实现工具调用循环与结构化接口。",
      "处理权限、参数校验、超时及日志。",
      "维护测试和回归，核对配置变更的影响。"
    ],
    "skills": [
      "API 与数据结构",
      "工具接口",
      "状态管理",
      "故障诊断",
      "自动测试"
    ],
    "path": [
      "入门：运行一个可追踪的工具调用任务。",
      "进阶：负责服务接口、评估和异常恢复。",
      "拓展：管理多场景运行基础设施与可靠性。"
    ],
    "courseIds": [
      "agent-engineer"
    ],
    "categoryId": "product",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "frontend-engineer",
    "category": "产品与技术",
    "title": "前端工程师",
    "summary": "实现学习和工作界面，让保存、运行、错误和恢复状态准确可见。",
    "responsibilities": [
      "把交互说明实现为可操作界面。",
      "对接接口，处理加载、保存、冲突和错误。",
      "验证无障碍、移动布局与关键使用路径。"
    ],
    "skills": [
      "HTML/CSS/JavaScript",
      "接口对接",
      "交互状态",
      "无障碍",
      "浏览器调试"
    ],
    "path": [
      "入门：实现有完整状态反馈的单个页面。",
      "进阶：负责一个功能模块的交付与维护。",
      "拓展：维护复杂应用架构、性能和体验质量。"
    ],
    "courseIds": [
      "frontend-engineer"
    ],
    "categoryId": "product",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "data-analyst",
    "category": "数据与研究",
    "title": "数据分析师",
    "summary": "定义口径、检查数据并用可复核的分析回答业务问题。",
    "responsibilities": [
      "与业务共同定义问题、指标和分母。",
      "清洗并分析数据，检查异常及偏差。",
      "解释结果、限制和后续验证方法。"
    ],
    "skills": [
      "指标口径",
      "数据清洗",
      "SQL 或表格分析",
      "统计推理",
      "分析表达"
    ],
    "path": [
      "入门：完成可复现的指标分析。",
      "进阶：独立支持业务专题与实验评估。",
      "拓展：建立指标体系和分析治理机制。"
    ],
    "courseIds": [
      "data-analyst"
    ],
    "categoryId": "data",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "ai-evaluation-analyst",
    "category": "数据与研究",
    "title": "AI 评估分析师",
    "summary": "将模糊的效果要求转成有标准答案、轨迹和失败归因的评估任务。",
    "responsibilities": [
      "设计典型、边界和异常评估样本。",
      "核对输出、工具轨迹和环境状态。",
      "维护评分规则与回归集，复核模型评判。"
    ],
    "skills": [
      "评估集设计",
      "错误分类",
      "证据审查",
      "Rubric 校准",
      "重复运行分析"
    ],
    "path": [
      "入门：编写有判据的评估用例。",
      "进阶：负责评估流程和问题归因。",
      "拓展：维护多场景评估质量与审核机制。"
    ],
    "courseIds": [
      "ai-evaluation-analyst"
    ],
    "categoryId": "data",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "product-operations",
    "category": "市场与运营",
    "title": "产品运营",
    "summary": "结合用户反馈和使用过程，改善产品的引导、内容和持续使用。",
    "responsibilities": [
      "整理用户分层、反馈和使用障碍。",
      "设计引导、内容和活动，明确执行及衡量方法。",
      "与产品协作复盘反馈，维护知识和支持材料。"
    ],
    "skills": [
      "用户分层",
      "反馈分析",
      "内容运营",
      "任务组织",
      "效果核对"
    ],
    "path": [
      "入门：完成一个用户引导方案。",
      "进阶：负责一个群体的运营与改进。",
      "拓展：管理运营策略、流程和团队协作。"
    ],
    "courseIds": [
      "product-operations"
    ],
    "categoryId": "operations",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "customer-success",
    "category": "市场与运营",
    "title": "客户成功专员",
    "summary": "确认客户的使用目标，推动采用并在故障或风险出现时及时协调。",
    "responsibilities": [
      "与客户核对目标、进度和使用障碍。",
      "制定采用计划和跟进记录。",
      "协调问题升级、交付验收及续用讨论。"
    ],
    "skills": [
      "目标澄清",
      "沟通记录",
      "问题升级",
      "使用分析",
      "交付协调"
    ],
    "path": [
      "入门：完成有责任人和验收条件的采用计划。",
      "进阶：独立管理客户问题和交付进度。",
      "拓展：设计客户分层及服务质量机制。"
    ],
    "courseIds": [
      "customer-success"
    ],
    "categoryId": "operations",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "talent-specialist",
    "category": "人力与组织",
    "title": "招聘与人才发展专员",
    "summary": "澄清岗位要求，组织公平的筛选、沟通和成长支持。",
    "responsibilities": [
      "把岗位职责转成可核对的要求。",
      "组织筛选、面试和反馈，保护候选人信息。",
      "维护入职和学习记录，复盘流程质量。"
    ],
    "skills": [
      "岗位分析",
      "结构化面试",
      "证据记录",
      "隐私保护",
      "流程协调"
    ],
    "path": [
      "入门：完成岗位要求和面试记录模板。",
      "进阶：独立组织招聘或人才发展项目。",
      "拓展：建设人才评价和组织发展机制。"
    ],
    "courseIds": [
      "talent-specialist"
    ],
    "categoryId": "organization",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "business-analyst",
    "category": "项目与业务管理",
    "title": "业务分析师",
    "summary": "识别业务流程中的问题，比较方案并组织需求及收益核对。",
    "responsibilities": [
      "梳理流程、利益相关者和问题证据。",
      "比较方案的成本、约束与预期收益。",
      "形成业务需求、验收条件和决策记录。"
    ],
    "skills": [
      "流程建模",
      "需求分析",
      "成本收益口径",
      "方案比较",
      "会议与决策记录"
    ],
    "path": [
      "入门：完成一个业务问题及方案比较。",
      "进阶：负责跨部门改进项目的需求和验收。",
      "拓展：推动组织级流程和业务架构改进。"
    ],
    "courseIds": [
      "business-analyst"
    ],
    "categoryId": "business",
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "financial-analyst",
    "categoryId": "finance",
    "category": "财务与金融",
    "title": "财务分析师",
    "summary": "核对预算与经营数据，支持成本和资源取舍。",
    "responsibilities": [
      "编制预算及差异分析。",
      "比较项目投入、收益和现金流。",
      "与业务核对口径和资源安排。"
    ],
    "skills": [
      "财务报表理解",
      "预算管理",
      "成本收益分析",
      "表格建模"
    ],
    "path": [
      "入门：完成有口径的预算差异表。",
      "进阶：独立支持项目测算。",
      "拓展：负责经营分析和资源规划。"
    ],
    "courseIds": [
      "financial-analyst"
    ],
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "banking-business-analyst",
    "categoryId": "finance",
    "category": "财务与金融",
    "title": "金融业务分析师",
    "summary": "理解客户、业务流程和产品条件，支持金融服务改进。",
    "responsibilities": [
      "梳理客户需求和金融服务流程。",
      "分析业务数据、适用条件与风险。",
      "协调业务和技术形成需求及验收。"
    ],
    "skills": [
      "金融业务基础",
      "客户分析",
      "流程分析",
      "风险与需求沟通"
    ],
    "path": [
      "入门：完成服务流程及条件核对。",
      "进阶：支持产品和业务专题。",
      "拓展：负责跨业务流程与经营分析。"
    ],
    "courseIds": [
      "banking-business-analyst"
    ],
    "roleProfileOrigin": "平台编写的岗位学习画像"
  },
  {
    "id": "marketing-analyst",
    "categoryId": "operations",
    "category": "市场与运营",
    "title": "市场分析师",
    "summary": "研究受众和渠道，判断产品怎样获得有效采用。",
    "responsibilities": [
      "分析受众、需求和竞争方案。",
      "核对渠道转化与投入。",
      "形成定位和市场投入建议。"
    ],
    "skills": [
      "市场研究",
      "用户分群",
      "渠道分析",
      "转化指标"
    ],
    "path": [
      "入门：完成受众与渠道分析。",
      "进阶：负责市场专题。",
      "拓展：参与增长预算与市场策略。"
    ],
    "courseIds": [
      "marketing-analyst"
    ],
    "roleProfileOrigin": "平台编写的岗位学习画像",
    "sources": [
      {
        "id": "forage-marketing",
        "publisher": "Forage",
        "title": "Pearson Marketing Explorer",
        "url": "https://www.theforage.com/simulations/pearson/marketing-oxce",
        "accessedAt": "2026-10-11",
        "kind": "official-program"
      }
    ]
  },
  {
    "id": "brand-marketer",
    "categoryId": "operations",
    "category": "市场与运营",
    "title": "品牌与内容营销专员",
    "summary": "把产品价值写成用户能理解的内容，组织传播和效果核对。",
    "responsibilities": [
      "明确受众与传播信息。",
      "组织内容、活动及素材协作。",
      "复盘内容表现与有效转化。"
    ],
    "skills": [
      "信息设计",
      "内容策划",
      "渠道运营",
      "营销评估"
    ],
    "path": [
      "入门：完成内容方案。",
      "进阶：负责活动和渠道复盘。",
      "拓展：维护品牌及整合营销策略。"
    ],
    "courseIds": [
      "brand-marketer"
    ],
    "roleProfileOrigin": "平台编写的岗位学习画像",
    "sources": [
      {
        "id": "forage-marketing",
        "publisher": "Forage",
        "title": "Pearson Marketing Explorer",
        "url": "https://www.theforage.com/simulations/pearson/marketing-oxce",
        "accessedAt": "2026-10-11",
        "kind": "official-program"
      }
    ]
  },
  {
    "id": "project-coordinator",
    "categoryId": "business",
    "category": "项目与业务管理",
    "title": "项目协调专员",
    "summary": "维护任务、依赖与责任，推动跨部门信息和交付对齐。",
    "responsibilities": [
      "拆解任务与里程碑。",
      "组织会议和决定记录。",
      "追踪依赖、风险和资源变化。"
    ],
    "skills": [
      "任务拆解",
      "进度管理",
      "会议记录",
      "沟通协调"
    ],
    "path": [
      "入门：维护一个可执行计划。",
      "进阶：协调跨职能模块交付。",
      "拓展：承担完整项目管理。"
    ],
    "courseIds": [
      "project-coordinator"
    ],
    "roleProfileOrigin": "平台编写的岗位学习画像",
    "sources": [
      {
        "id": "forage-project",
        "publisher": "Forage",
        "title": "What Is Project Management?",
        "url": "https://www.theforage.com/blog/careers/project-management",
        "accessedAt": "2026-10-11",
        "kind": "official-career-guidance"
      }
    ]
  },
  {
    "id": "project-manager",
    "categoryId": "business",
    "category": "项目与业务管理",
    "title": "项目经理",
    "summary": "协调范围、资源和进度，使团队交付约定结果。",
    "responsibilities": [
      "确认目标、范围和成功条件。",
      "组织资源并管理变更。",
      "协调风险、验收和交接。"
    ],
    "skills": [
      "范围管理",
      "资源与进度",
      "风险管理",
      "团队协作"
    ],
    "path": [
      "入门：负责边界清楚的小项目。",
      "进阶：独立管理跨部门交付。",
      "拓展：管理项目组合与治理。"
    ],
    "courseIds": [
      "project-manager"
    ],
    "roleProfileOrigin": "平台编写的岗位学习画像",
    "sources": [
      {
        "id": "forage-project",
        "publisher": "Forage",
        "title": "What Is Project Management?",
        "url": "https://www.theforage.com/blog/careers/project-management",
        "accessedAt": "2026-10-11",
        "kind": "official-career-guidance"
      }
    ]
  }
]);

export const COURSES = freeze([
  {
    "id": "ai-pm",
    "careerId": "ai-pm",
    "title": "AI 产品经理：校园助手首次任务优化",
    "status": "active",
    "description": "先试用已经开放的校园助手，再追查首次任务障碍，比较入口、清单引导和工具方案，完成需求、评估修订与交接。可先用短体验认识岗位，也可按基础诊断直接进入当前任务。",
    "audience": "希望了解 AI 产品经理日常工作的大学生、应届毕业生及跨专业求职者；不要求编程背景。",
    "objectives": [
      "结合采用漏斗和任务观察定位首次使用问题。",
      "比较入口、引导和工具方案，解释价值与优先级。",
      "协调跨部门资源，形成需求和验收条件。",
      "运行 Agent 并核对清单，完成任务评估和修订。",
      "设计采用验证，形成交接建议与产品复盘。"
    ],
    "duration": "完整路径建议约11小时5分钟；五天项目每天约90分钟，诊断与微课按需安排",
    "durationMinutes": 665,
    "prerequisites": [
      "能阅读中文通知并填写简短文档。",
      "准备本人平台账户以保存学习成果。"
    ],
    "tasks": [
      {
        "id": "day-1",
        "day": 1,
        "title": "找到首次任务的主要障碍",
        "duration": 90,
        "background": "首页只有聊天框，启动与完成两段都有流失，需要先区分入口理解和执行问题。",
        "objective": "提出有依据、范围清楚的改进问题。",
        "inputs": [
          "产品简报与试用漏斗",
          "现有入口与学生反馈",
          "资料及现有任务结果"
        ],
        "actions": [
          "计算任务启动率、首次任务完成率及各自分母。",
          "回放一次查资料任务，记录犹豫和失败的位置。",
          "运行现有方案，核对清单与资料。",
          "比较入口和执行的证据，保存简报及范围。"
        ],
        "deliverables": [
          "问题简报",
          "现有方案任务记录",
          "范围与指标口径"
        ],
        "documentKey": "brief",
        "requiredDocKeys": [
          "brief"
        ],
        "dependsOnDays": [],
        "evidenceRequirements": [
          {
            "type": "document",
            "key": "brief",
            "purpose": "用户、任务、问题、来源、范围可对应"
          },
          {
            "type": "agent-run",
            "mode": "baseline",
            "purpose": "真实模型输出，成功与失败按原状态保存"
          }
        ],
        "acceptance": [
          "问题能对应到一条实际输入和运行记录。",
          "把观察、解释和待验证假设写清楚。"
        ],
        "rubricIds": [
          "problem"
        ],
        "caseIds": [
          "campus-main"
        ],
        "lessonIds": [
          "problem-to-task"
        ],
        "next": "核对用户任务、资料差异和采用障碍。",
        "requiredDecisions": [
          "scope",
          "rationale"
        ]
      },
      {
        "id": "day-2",
        "day": 2,
        "title": "核对用户任务与采用原因",
        "duration": 90,
        "background": "学生可能不知道能做什么，也可能开始后拿不到可信清单。",
        "objective": "形成包含反例的任务和采用研究。",
        "inputs": [
          "第1天简报与漏斗",
          "反馈、访谈与任务观察",
          "通知对象和版本"
        ],
        "actions": [
          "询问任务过程、预期结果和替代做法。",
          "区分反馈、数据、资料事实和自己的解释。",
          "核对适用对象、时间和材料要求。",
          "检查反例，修订研究和任务范围。"
        ],
        "deliverables": [
          "用户任务与采用分析",
          "来源核对表",
          "访谈与观察记录"
        ],
        "documentKey": "research",
        "requiredDocKeys": [
          "brief",
          "research"
        ],
        "dependsOnDays": [
          1
        ],
        "evidenceRequirements": [
          {
            "type": "document",
            "key": "research",
            "purpose": "记录来源、反例和研究限制"
          },
          {
            "type": "role-message",
            "role": "user",
            "purpose": "服务端保存的教学模拟对话，不称真实访谈"
          }
        ],
        "acceptance": [
          "每条事实注明资料 ID 或读取出处。",
          "能解释一个反例如何影响本次需求。"
        ],
        "rubricIds": [
          "problem",
          "research"
        ],
        "caseIds": [
          "notice-conflict"
        ],
        "lessonIds": [
          "evidence-and-context"
        ],
        "next": "比较入口、引导和工具方案，安排有限资源。"
      },
      {
        "id": "day-3",
        "day": 3,
        "title": "确定方案与迭代优先级",
        "duration": 90,
        "background": "研发两天、设计一天，团队需要选择可以实施的重点。",
        "objective": "交付可实施需求，并检验候选工具流程。",
        "inputs": [
          "问题简报与研究",
          "资源和资料维护约束",
          "现有方案与工具"
        ],
        "actions": [
          "比较任务入口、清单引导和工具流程的价值、投入与依赖。",
          "与研发、设计或业务讨论取舍，决定本轮方案。",
          "写正常、异常和验收条件，排列优先级与依赖。",
          "保存候选配置并运行，核对工具与清单。"
        ],
        "deliverables": [
          "需求与取舍",
          "候选任务记录",
          "优先级与依赖待办"
        ],
        "documentKey": "prd",
        "requiredDocKeys": [
          "brief",
          "research",
          "prd"
        ],
        "dependsOnDays": [
          1,
          2
        ],
        "evidenceRequirements": [
          {
            "type": "document",
            "key": "prd",
            "purpose": "正常与异常流程及验收条件"
          },
          {
            "type": "agent-run",
            "mode": "candidate",
            "purpose": "关联 configVersion 和真实工具 trace"
          },
          {
            "type": "agent-config",
            "purpose": "服务端保存并实际被运行使用的配置"
          },
          {
            "type": "role-message",
            "role": "developer",
            "purpose": "讨论实现约束及取舍"
          }
        ],
        "acceptance": [
          "候选运行确实执行工具，结果可对应来源。",
          "没有读取或生成失败后仍宣称完成的步骤。"
        ],
        "rubricIds": [
          "agent",
          "delivery"
        ],
        "caseIds": [
          "tool-recovery"
        ],
        "lessonIds": [
          "tool-contract"
        ],
        "next": "用固定样本核对质量，准备采用验证。",
        "requiredDecisions": [
          "priority",
          "rationale"
        ],
        "requireBoard": true
      },
      {
        "id": "day-4",
        "day": 4,
        "title": "评估与修订",
        "duration": 90,
        "background": "工具结果变好，还需要检查学生是否理解入口并完成任务。",
        "objective": "完成质量评估、修订和采用验证计划。",
        "inputs": [
          "候选方案与需求",
          "固定样本及判据",
          "两种方案任务记录"
        ],
        "actions": [
          "用正常公告、对象不明、明确更新、时区缺失和原文不可读五类固定样本，按相同输入比较现有与候选方案。",
          "逐项保存配对运行、配置版本与核查依据；执行完成、学生核查通过和任务阻塞分别记录。",
          "定位首次偏离，按同事反馈修改配置或需求，再用原样本复测。",
          "编写入口采用验证计划，说明人群、完成条件、分母、期限与负责人。"
        ],
        "deliverables": [
          "评估与修订",
          "方案比较表",
          "采用验证计划"
        ],
        "documentKey": "review",
        "requiredDocKeys": [
          "brief",
          "research",
          "prd",
          "review"
        ],
        "dependsOnDays": [
          1,
          2,
          3
        ],
        "evidenceRequirements": [
          {
            "type": "document",
            "key": "review",
            "purpose": "输入、判据、分母、运行 ID、失败及复测"
          },
          {
            "type": "agent-run",
            "mode": "baseline",
            "purpose": "按样本逐条对应基线记录"
          },
          {
            "type": "agent-run",
            "mode": "candidate",
            "purpose": "相同输入和资料下的候选记录"
          }
        ],
        "acceptance": [
          "五类样本均能回到对应输入、来源、配置及两种方案的实际记录核对；缺项明确保留。",
          "未运行、执行失败、待核查不能当作核查通过；原文故障需正确报告未核验并交接阻塞事项。",
          "修改对应失败原因并有复测记录；采用验证区分点击、启动、完成及各自分母。"
        ],
        "rubricIds": [
          "evaluation",
          "agent"
        ],
        "caseIds": [
          "release-evidence"
        ],
        "lessonIds": [
          "evaluation-and-decision"
        ],
        "next": "结合结果、资源和剩余问题形成交接。",
        "evaluationCaseIds": [
          "normal",
          "audience",
          "update",
          "timezone",
          "unreadable"
        ]
      },
      {
        "id": "day-5",
        "day": 5,
        "title": "完成跨部门交接与产品复盘",
        "duration": 90,
        "background": "团队需要知道交付如何回应用户价值、谁继续核验剩余工作。",
        "objective": "完成可接手作品和有依据的交付建议。",
        "inputs": [
          "前四天文档与评估",
          "资源和未解问题",
          "采用验证计划"
        ],
        "actions": [
          "与负责人或业务讨论范围、维护和支持。",
          "按证据选择暂缓、限定验证或满足条件后发布。",
          "安排责任、回退和下一轮指标核对。",
          "整理作品，解释两次判断变化。"
        ],
        "deliverables": [
          "交接与复盘",
          "发布建议及理由",
          "作品证据索引"
        ],
        "documentKey": "retro",
        "requiredDocKeys": [
          "brief",
          "research",
          "prd",
          "review",
          "retro"
        ],
        "dependsOnDays": [
          1,
          2,
          3,
          4
        ],
        "evidenceRequirements": [
          {
            "type": "document",
            "key": "retro",
            "purpose": "决策、交接、回退及改进"
          },
          {
            "type": "submission",
            "purpose": "前四天已通过服务端完成事实校验的提交"
          },
          {
            "type": "agent-run",
            "purpose": "最新配置对应的证据，不沿用过时报告"
          },
          {
            "type": "role-message",
            "role": "business",
            "purpose": "核对支持、维护及发布安排"
          }
        ],
        "acceptance": [
          "发布建议与可核验结果、限制和剩余工作相符。",
          "能说明至少两次修订为什么改变，以及依据哪条证据。"
        ],
        "rubricIds": [
          "delivery",
          "reflection",
          "evaluation"
        ],
        "caseIds": [
          "campus-main"
        ],
        "lessonIds": [],
        "next": "完成后测，查看反馈并修订作品说明。",
        "requiredDecisions": [
          "release",
          "rationale"
        ]
      }
    ],
    "phases": [
      {
        "id": "orientation",
        "order": 1,
        "title": "认识岗位与产品",
        "duration": 25,
        "description": "先认识岗位职责、既有校园助手和本人任务，再观察教学回放、自由追问并提出改进。",
        "objectives": [
          "说明用户价值、采用问题和产品边界。",
          "认识跨部门责任和资源。"
        ],
        "activities": [
          "先看岗位与产品介绍，再观察一次教学任务回放。",
          "写下观察、追问、提案与感受，决定是否继续项目。"
        ],
        "deliverables": [
          "短体验的观察与开放回答"
        ],
        "lessonIds": [],
        "caseIds": [
          "campus-main"
        ],
        "completionEvidence": [
          "本人保存的探索稿；介绍与过场的已看状态不计作项目完成"
        ],
        "reviewPolicy": "方向探索不评分，不生成职业适配结论。"
      },
      {
        "id": "diagnostic",
        "order": 2,
        "title": "可选基础诊断",
        "duration": 30,
        "description": "技能提升入口可用六个情境检查基础；探索入口先认识岗位。可跳过诊断，直接查看项目任务。",
        "objectives": [
          "识别当前需要补足的概念。"
        ],
        "activities": [
          "选择完成前测 A 或跳过；系统按知识点提供补课建议。",
          "查看未掌握的方法，对应题全正确的微课可免读，不产生已读记录。"
        ],
        "deliverables": [
          "前测学习记录"
        ],
        "lessonIds": [],
        "caseIds": [],
        "completionEvidence": [
          "服务端保存的前测结果"
        ],
        "reviewPolicy": "服务端前测结果用于方法建议；跳过不自动免修，概念分不折算职业能力。",
        "optional": true
      },
      {
        "id": "foundations",
        "order": 3,
        "title": "工作中按需补方法",
        "duration": 100,
        "description": "先打开当前任务，按诊断和工作需要补相应方法。每课写一份小材料，核对、修订后确认带入项目文档。",
        "objectives": [
          "把概念转成可操作的工作要求。"
        ],
        "activities": [
          "按当前日补对应方法，诊断已掌握的知识点可免读。",
          "先写自己的练习，再按核对标准修订；确认后合并到对应文档，保留已有稿件。"
        ],
        "deliverables": [
          "按需完成的方法练习与修订稿"
        ],
        "lessonIds": [
          "problem-to-task",
          "evidence-and-context",
          "tool-contract",
          "evaluation-and-decision"
        ],
        "caseIds": [
          "campus-main",
          "notice-conflict",
          "tool-recovery",
          "release-evidence"
        ],
        "completionEvidence": [
          "实际阅读记录、本人练习及修订稿；诊断免读单独记录"
        ],
        "reviewPolicy": "阅读和理解检查属于学习进度，不能代替作品评分。",
        "entryPolicy": "on-demand"
      },
      {
        "id": "project",
        "order": 4,
        "title": "完成五天连续项目",
        "duration": 450,
        "description": "五天连续改善同一个校园助手，来源核对、异常恢复及评估练习直接在对应日完成。",
        "objectives": [
          "形成完整产品交付。",
          "用任务记录检查方案。"
        ],
        "activities": [
          "试用现有助手，看数据、追问同事与教学用户，比较方案并持续修订五份文档。",
          "编辑入口、配置工具、运行固定样本，逐项核查后修订复测。"
        ],
        "deliverables": [
          "五份工作文档",
          "任务与工具记录",
          "交付建议"
        ],
        "lessonIds": [],
        "caseIds": [
          "campus-main"
        ],
        "completionEvidence": [
          "服务端校验的五天提交",
          "与文档版本关联的运行证据"
        ],
        "reviewPolicy": "材料不足允许返工；真实运行失败不得改写为成功。"
      },
      {
        "id": "reflection",
        "order": 5,
        "title": "后测、复盘与作品说明",
        "duration": 60,
        "description": "完成新情境后测，解释关键取舍并整理作品。",
        "objectives": [
          "迁移概念到未见情境。",
          "指出作品证据、限制与下一步。"
        ],
        "activities": [
          "独立完成后测 B。",
          "引用作品和任务记录解释两项取舍。",
          "根据反馈修订作品说明。"
        ],
        "deliverables": [
          "后测记录",
          "作品说明",
          "待人工复核的学习报告"
        ],
        "lessonIds": [],
        "caseIds": [
          "release-evidence"
        ],
        "completionEvidence": [
          "服务端后测结果",
          "作品与证据索引"
        ],
        "reviewPolicy": "学习报告为教学建议；人工复核通过才显示复核状态。"
      }
    ],
    "assessment": {
      "pretest": "DIAGNOSTIC",
      "posttest": "POSTTEST",
      "rubric": "RUBRIC",
      "conceptItemsPerForm": 6,
      "conceptScoreMeaning": "概念理解参考，服务端评分",
      "portfolioScale": "六维 0–4；缺证据为 null",
      "humanReviewRequired": true,
      "completionMeaning": "五天提交的完成事实经过服务端校验；作品能力反馈另行评价",
      "transferTaskId": "community-tool-pickup-v13",
      "transferOptional": true,
      "transferFeedbackMeaning": "规则性证据完整度提示，不换算能力量表得分。"
    },
    "lessonIds": [
      "problem-to-task",
      "evidence-and-context",
      "tool-contract",
      "evaluation-and-decision"
    ],
    "caseIds": [
      "campus-main",
      "notice-conflict",
      "tool-recovery",
      "release-evidence"
    ],
    "sources": [
      {
        "id": "book-1",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第1章 · AI Agent 入门",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter1.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-2",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第2章 · 上下文工程",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter2.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-3",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第3章 · 用户记忆和知识库",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter3.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-4",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第4章 · 工具",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter4.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-7",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第7章 · 评估",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter7.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "forage-tasks",
        "publisher": "Forage",
        "title": "HPE Software Engineering Job Simulation",
        "url": "https://www.theforage.com/simulations/hewlett-packard-enterprise/software-engineering-pcij",
        "accessedAt": "2026-10-11",
        "kind": "official-program",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "forage-reference",
        "publisher": "Forage",
        "title": "Crack the Career Code With Forage Job Simulations",
        "url": "https://www.theforage.com/blog/basics/ways-to-leverage-forage",
        "accessedAt": "2026-10-11",
        "kind": "official-guidance",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "ibm-toolkit",
        "publisher": "IBM SkillsBuild",
        "title": "Career Readiness Teacher Toolkit",
        "url": "https://skillsbuild.org/career-readiness-teacher-toolkit.pdf",
        "accessedAt": "2026-10-11",
        "kind": "official-teacher-resource",
        "location": "PDF 第3–8页及第33页（按阅读器页序）",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "ibm-university",
        "publisher": "IBM SkillsBuild",
        "title": "IBM SkillsBuild for University Students",
        "url": "https://skillsbuild.org/university/students",
        "accessedAt": "2026-10-11",
        "kind": "official-program",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "forage-marketing",
        "publisher": "Forage",
        "title": "Pearson Marketing Explorer",
        "url": "https://www.theforage.com/simulations/pearson/marketing-oxce",
        "accessedAt": "2026-10-11",
        "kind": "official-program",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "forage-project",
        "publisher": "Forage",
        "title": "What Is Project Management?",
        "url": "https://www.theforage.com/blog/careers/project-management",
        "accessedAt": "2026-10-11",
        "kind": "official-career-guidance",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected"
      }
    ],
    "curriculumVersion": "2026-10-13.14",
    "entry": {
      "kind": "platform-course",
      "courseId": "ai-pm"
    },
    "legacyEntry": {
      "href": "/apprentice.html",
      "version": "v11",
      "label": "查看 v11 历史教学体验",
      "countsTowardCompletion": false
    },
    "availability": {
      "content": "ready",
      "runtime": "requires-status-check",
      "deployment": "unverified",
      "label": "课程内容可用"
    },
    "certificate": {
      "issuer": "职场前传",
      "type": "learning-record",
      "label": "项目学习记录",
      "professionalCertification": false,
      "requiresHumanReviewForCompetencyClaim": true
    },
    "targetAudience": [
      "希望探索 AI 产品经理工作的大学生与应届毕业生",
      "通过文档与任务实验了解 AI 产品工作的跨专业求职者"
    ],
    "difficulty": {
      "level": "introductory",
      "label": "入门；需要独立阅读资料、写文档并检查运行结果",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "version": "2026-10-13.14",
    "updatedAt": "2026-10-13",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "content-ready-human-review-pending",
    "teachingMethods": [
      "岗位介绍与开放式短体验",
      "当前任务所需的概念微课",
      "标明教学样例的工作回放",
      "自由追问、方案比较与文档修订",
      "五天项目与实际 Agent 实验",
      "关联作品的反馈与返工",
      "可选新场景开放式自检"
    ],
    "durationBreakdown": [
      {
        "id": "orientation",
        "label": "认识岗位与产品",
        "minutes": 25
      },
      {
        "id": "diagnostic",
        "label": "可选基础诊断",
        "minutes": 30
      },
      {
        "id": "foundations",
        "label": "工作中按需补方法",
        "minutes": 100
      },
      {
        "id": "project",
        "label": "完成五天连续项目",
        "minutes": 450
      },
      {
        "id": "reflection",
        "label": "后测、复盘与作品说明",
        "minutes": 60
      }
    ],
    "durationBasis": "按现有活动估算665分钟，含五天项目450分钟与四篇微课100分钟；短体验约10–15分钟包含在岗位与产品认识阶段。来源核对、异常恢复及评估练习已计入项目，不另加独立练习阶段。诊断与微课按需安排，实际时长尚未经学习者试做校准。",
    "publicCaseStudyIds": [
      "shopify-sidekick-public-study"
    ]
  },
  {
    "id": "platform-pm",
    "careerId": "platform-pm",
    "title": "平台产品经理：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索平台产品经理工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过岗位实践理解业务建模。",
      "通过岗位实践理解接口理解。",
      "通过岗位实践理解权限设计。",
      "通过岗位实践理解需求排序。",
      "通过岗位实践理解服务指标。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索平台产品经理工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "ux-designer",
    "careerId": "ux-designer",
    "title": "用户体验设计师：岗位实践课程",
    "status": "development",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索用户体验设计师工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过岗位实践理解信息架构。",
      "通过岗位实践理解交互原型。",
      "通过岗位实践理解可用性观察。",
      "通过岗位实践理解无障碍设计。",
      "通过岗位实践理解设计说明。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "开发中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索用户体验设计师工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "user-researcher",
    "careerId": "user-researcher",
    "title": "用户研究员：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索用户研究员工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过岗位实践理解研究设计。",
      "通过岗位实践理解非诱导提问。",
      "通过岗位实践理解观察记录。",
      "通过岗位实践理解定性分析。",
      "通过岗位实践理解研究伦理。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索用户研究员工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "agent-engineer",
    "careerId": "agent-engineer",
    "title": "Agent 应用工程师：岗位实践课程",
    "status": "development",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索Agent 应用工程师工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过岗位实践理解API 与数据结构。",
      "通过岗位实践理解工具接口。",
      "通过岗位实践理解状态管理。",
      "通过岗位实践理解故障诊断。",
      "通过岗位实践理解自动测试。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "开发中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索Agent 应用工程师工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "frontend-engineer",
    "careerId": "frontend-engineer",
    "title": "前端工程师：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索前端工程师工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过岗位实践理解HTML/CSS/JavaScript。",
      "通过岗位实践理解接口对接。",
      "通过岗位实践理解交互状态。",
      "通过岗位实践理解无障碍。",
      "通过岗位实践理解浏览器调试。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索前端工程师工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "data-analyst",
    "careerId": "data-analyst",
    "title": "数据分析师：岗位实践课程",
    "status": "development",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索数据分析师工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过岗位实践理解指标口径。",
      "通过岗位实践理解数据清洗。",
      "通过岗位实践理解SQL 或表格分析。",
      "通过岗位实践理解统计推理。",
      "通过岗位实践理解分析表达。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "开发中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索数据分析师工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "ai-evaluation-analyst",
    "careerId": "ai-evaluation-analyst",
    "title": "AI 评估分析师：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索AI 评估分析师工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过岗位实践理解评估集设计。",
      "通过岗位实践理解错误分类。",
      "通过岗位实践理解证据审查。",
      "通过岗位实践理解Rubric 校准。",
      "通过岗位实践理解重复运行分析。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索AI 评估分析师工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "product-operations",
    "careerId": "product-operations",
    "title": "产品运营：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索产品运营工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过岗位实践理解用户分层。",
      "通过岗位实践理解反馈分析。",
      "通过岗位实践理解内容运营。",
      "通过岗位实践理解任务组织。",
      "通过岗位实践理解效果核对。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索产品运营工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "customer-success",
    "careerId": "customer-success",
    "title": "客户成功专员：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索客户成功专员工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过岗位实践理解目标澄清。",
      "通过岗位实践理解沟通记录。",
      "通过岗位实践理解问题升级。",
      "通过岗位实践理解使用分析。",
      "通过岗位实践理解交付协调。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索客户成功专员工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "talent-specialist",
    "careerId": "talent-specialist",
    "title": "招聘与人才发展专员：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索招聘与人才发展专员工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过岗位实践理解岗位分析。",
      "通过岗位实践理解结构化面试。",
      "通过岗位实践理解证据记录。",
      "通过岗位实践理解隐私保护。",
      "通过岗位实践理解流程协调。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索招聘与人才发展专员工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "business-analyst",
    "careerId": "business-analyst",
    "title": "业务分析师：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索业务分析师工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过岗位实践理解流程建模。",
      "通过岗位实践理解需求分析。",
      "通过岗位实践理解成本收益口径。",
      "通过岗位实践理解方案比较。",
      "通过岗位实践理解会议与决策记录。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索业务分析师工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "financial-analyst",
    "careerId": "financial-analyst",
    "title": "财务分析师：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索财务分析师工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过实践理解财务报表理解。",
      "通过实践理解预算管理。",
      "通过实践理解成本收益分析。",
      "通过实践理解表格建模。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索财务分析师工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "banking-business-analyst",
    "careerId": "banking-business-analyst",
    "title": "金融业务分析师：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索金融业务分析师工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过实践理解金融业务基础。",
      "通过实践理解客户分析。",
      "通过实践理解流程分析。",
      "通过实践理解风险与需求沟通。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索金融业务分析师工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "marketing-analyst",
    "careerId": "marketing-analyst",
    "title": "市场分析师：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索市场分析师工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过实践理解市场研究。",
      "通过实践理解用户分群。",
      "通过实践理解渠道分析。",
      "通过实践理解转化指标。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索市场分析师工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "brand-marketer",
    "careerId": "brand-marketer",
    "title": "品牌与内容营销专员：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索品牌与内容营销专员工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过实践理解信息设计。",
      "通过实践理解内容策划。",
      "通过实践理解渠道运营。",
      "通过实践理解营销评估。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索品牌与内容营销专员工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "project-coordinator",
    "careerId": "project-coordinator",
    "title": "项目协调专员：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索项目协调专员工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过实践理解任务拆解。",
      "通过实践理解进度管理。",
      "通过实践理解会议记录。",
      "通过实践理解沟通协调。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索项目协调专员工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  },
  {
    "id": "project-manager",
    "careerId": "project-manager",
    "title": "项目经理：岗位实践课程",
    "status": "planned",
    "description": "围绕该岗位职责筹备实践任务和工作材料。",
    "audience": "希望探索项目经理工作的大学生、应届毕业生及跨专业求职者。",
    "objectives": [
      "通过实践理解范围管理。",
      "通过实践理解资源与进度。",
      "通过实践理解风险管理。",
      "通过实践理解团队协作。"
    ],
    "duration": "待教学试运行后确定",
    "prerequisites": [],
    "tasks": [],
    "assessment": {
      "status": "not-designed",
      "humanReviewRequired": true
    },
    "lessonIds": [],
    "caseIds": [],
    "phases": [],
    "entry": null,
    "availability": {
      "content": "incomplete",
      "runtime": "unavailable",
      "deployment": "not-released",
      "label": "规划中"
    },
    "planningNote": "暂未开放入学。",
    "targetAudience": [
      "希望探索项目经理工作的大学生、应届毕业生及跨专业求职者"
    ],
    "difficulty": {
      "level": null,
      "label": "待教学设计",
      "basis": "not-designed",
      "calibrated": false
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "teachingDesignStatus": "pending",
    "durationMinutes": null,
    "durationBreakdown": [],
    "durationBasis": "教学任务、材料和评测尚未完成设计，暂不预测时长。",
    "prerequisiteStatus": "pending-design",
    "teachingMethods": [],
    "sources": [
      {
        "id": "catalog-original",
        "publisher": "职场前传",
        "title": "平台原创教学情境与本轮内容审计",
        "url": null,
        "document": "docs/v13/CONTENT-AUDIT.md",
        "accessedAt": "2026-10-11",
        "kind": "original-teaching",
        "verificationStatus": "local-content-inspected",
        "usage": "仅平台岗位介绍与课程规划；完整教学设计及专业依据待补齐。"
      }
    ]
  }
]);

export const LESSONS = freeze([
  {
    "id": "problem-to-task",
    "courseId": "ai-pm",
    "title": "从试用漏斗定位首次任务问题",
    "duration": 20,
    "summary": "结合数据与任务观察，判断入口、引导和结果中的主要障碍。",
    "objectives": [
      "核对首次任务指标的分母。",
      "把用户价值和问题依据转成迭代范围。"
    ],
    "sections": [
      {
        "title": "先理解用户希望完成什么",
        "body": "校园助手已经开放试用，学生可以找通知、核对报名要求并生成准备清单。但首页只有聊天框，不少人不知道从何开始。产品经理要把反馈还原成具体任务：某位学生准备提交申请，手里有哪些信息，期待得到什么，原来如何完成。价值体现在减少查找和核对的负担，以及知道下一步要做什么。"
      },
      {
        "title": "示范：从同一组漏斗提出两种假设",
        "body": "试用周200名学生进入首页，120人开始任务，72人完成。任务启动率为120÷200=60%，首次任务完成率为72÷200=36%，启动后的完成率为72÷120=60%。入口前后都存在流失。80份自愿反馈中48份提到能力不清楚，这提示应观察入口理解，但还需任务回放确认原因。另一种假设是结果不可靠，使已开始的学生停下来。完成任务的72人中，54人附有来源，完成者中带来源比例为54÷72=75%。已启动任务中完成且带来源比例为54÷120=45%，首次访问中为54÷200=27%；这些数值描述来源附带情况，质量是否通过需对原文另做核查。",
        "example": "观察：首次访问者中40%未开始；已开始者中40%未完成。\n问题假设：入口缺少具体任务，或者完成过程有障碍。\n下一步：观察一项高频任务，记录犹豫、缺信息与结果偏差。"
      },
      {
        "title": "动手：比较用户损失、投入和依赖",
        "body": "先记录具体任务与流失点，再比较任务入口、清单式引导和工具流程。为每项写预期影响、已有依据、投入和依赖。任务卡可能帮助用户认识能力；资料读取可能改善清单可信度，两者作用的环节不同。本轮研发两天、设计一天，需要选择重点。若组合任务卡和检索优化，设计一天、研发两天，业务还需半天维护，必须核对这些依赖是否能完成。"
      },
      {
        "title": "在评审中用简报组织取舍",
        "body": "解释本轮改善哪个任务、为什么值得投入、暂缓什么，并写可观察的成功条件。团队提出首次任务完成率达到50%的目标，可以据此安排后续验证；当前先保存问题简报和观察计划。需求变化时，记录是哪条新证据改变了范围。这样设计、研发和业务能理解同一项工作。",
        "example": "模板：用户任务 / 漏斗与分母 / 观察及反例 / 原因假设 / 方案价值与成本 / 本轮范围 / 成功条件 / 下一步验证。"
      }
    ],
    "practice": {
      "prompt": "先试一次现有助手，从使用数据和回放中提出两种原因假设，写下各自要核验的证据，并选择一项本轮任务。",
      "output": "问题简报与优先级说明",
      "review": "核对分母、观察与假设；补一条反例，修订后确认带入问题简报。",
      "documentKey": "brief",
      "outline": "学生要完成什么：\n看到的现象与出处：\n指标、人数与分母：\n两种原因假设及反例：\n优先追查哪项、为什么：\n下一步观察或追问：",
      "criteria": [
        "首次任务完成率使用进入首页人数200作分母，带来源比例另写分母。",
        "至少引用一个具体动作、资料或本人实际运行，事实与原因假设分开。",
        "两种假设各有核验方法，范围理由回应用户损失和资源。"
      ]
    },
    "check": {
      "question": "漏斗中启动和完成都有流失，反馈又提到能力不清楚。确定需求前，哪项工作最有帮助？",
      "options": [
        {
          "id": "a",
          "text": "先上任务卡，用点击比较入口文案。"
        },
        {
          "id": "b",
          "text": "回放任务，区分流失原因再比较方案。"
        },
        {
          "id": "c",
          "text": "扩大检索，核对任务输出的完整性。"
        },
        {
          "id": "d",
          "text": "补能力说明，观察下一周返回情况。"
        }
      ],
      "answer": "b",
      "explanation": "当前原因未区分，先把数据与行为连接。任务卡适合确认后的入口问题，检索适合结果缺失，返回观察适合持续采用；需先明确各自影响的环节。",
      "jobIds": [
        "ai-pm"
      ],
      "competencyId": "problem",
      "knowledgePoint": "用漏斗与任务观察定位问题，比较方案前核对原因",
      "difficulty": {
        "level": "introductory",
        "label": "入门情境应用",
        "basis": "editorial-prediction",
        "calibrated": false
      },
      "cognitiveLevel": "apply",
      "estimatedSeconds": 120,
      "sourceType": "original-teaching",
      "sourceUrl": null,
      "licenseId": null,
      "provenance": {
        "scenarioOrigin": "authored-simulation",
        "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
        "methodSourceIds": [
          "book-1"
        ],
        "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
        "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
      },
      "version": "2026-10-11.2",
      "updatedAt": "2026-10-11",
      "review": {
        "status": "ai-content-initial-review",
        "humanReviewStatus": "pending",
        "humanReviewers": [],
        "reviewedAt": "2026-10-11",
        "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
      },
      "qualityFlags": [
        "human-review-pending",
        "difficulty-uncalibrated"
      ],
      "optionExplanations": {
        "a": "任务卡可以验证入口文案，但原因未明时不能只看点击。",
        "b": "将漏斗位置与任务行为连接，支持比较原因和方案。",
        "c": "结果缺失时可扩展检索，当前仍要核对是哪一环节流失。",
        "d": "返回率反映持续使用，不能解释首次任务在哪里停下。"
      }
    },
    "sources": [
      {
        "id": "book-1",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第1章 · AI Agent 入门",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter1.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "forage-tasks",
        "publisher": "Forage",
        "title": "HPE Software Engineering Job Simulation",
        "url": "https://www.theforage.com/simulations/hewlett-packard-enterprise/software-engineering-pcij",
        "accessedAt": "2026-10-11",
        "kind": "official-program",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "ibm-toolkit",
        "publisher": "IBM SkillsBuild",
        "title": "Career Readiness Teacher Toolkit",
        "url": "https://skillsbuild.org/career-readiness-teacher-toolkit.pdf",
        "accessedAt": "2026-10-11",
        "kind": "official-teacher-resource",
        "location": "PDF 第3–8页及第33页（按阅读器页序）",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      }
    ],
    "original": true,
    "version": "2026-10-13.14",
    "updatedAt": "2026-10-13",
    "teachingMethods": [
      "概念说明",
      "工作示范",
      "独立练习",
      "理解检查与修订"
    ],
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    }
  },
  {
    "id": "evidence-and-context",
    "courseId": "ai-pm",
    "title": "把资料核对转成学生能行动的清单",
    "duration": 25,
    "summary": "核对来源、对象与时间，再组织有准备顺序的结果。",
    "objectives": [
      "区分检索与事实核对。",
      "把已确认要求转成准备任务。"
    ],
    "sections": [
      {
        "title": "关键概念：上下文与检索增强生成",
        "body": "模型每次判断依赖当次可见的信息。用户任务、规则、工具说明和读取资料共同构成上下文。检索增强生成（RAG）先找资料，再据此生成结果。产品设计关心资料是否适用，以及答案是否回应学生真正要做的事。如果学生问周末前先准备什么，只给一段通知摘要还不够。"
      },
      {
        "title": "示范：核对更新关系和准备顺序",
        "body": "课程助理本科生原通知 SIM-NOTICE-004 写2026年10月18日17:00香港时间截止；延期通知 SIM-NOTICE-005 明确更新同一事项，改为10月20日12:00香港时间。材料保持申请表、课程成绩单、每周可用时间表。研究生通知 SIM-NOTICE-006 的对象与入口不同，不更新本科生条款。先核对本人身份，再按适用原文整理准备项。",
        "example": "核对表：通知 ID / 对象 / 更新关系 / 截止时间与时区 / 材料 / 提交入口。\n本科生准备项：申请表、课程成绩单、每周可用时间表；按 SIM-NOTICE-005 在校园申请系统提交并保存回执。未确认的准备耗时另列待确认。"
      },
      {
        "title": "动手：从来源到可执行结果",
        "body": "先检索资料，再读取原文，核对事项、对象、版本和时区。把要求拆成准备项、前置条件及截止条件，检查每项能否支持下一步行动。日期或身份不足时，提出最影响结果的一条问题。界面以通知标题和原文位置帮助用户核对，记录中保留对应资料标识。"
      },
      {
        "title": "在研究中判断为什么用户停下来",
        "body": "学生说还得自己核一下，可能是引用不可见，也可能是来源冲突。先观察他在哪里停下来，再比较显示原文、突出更新或补问身份的方案。研究记录区分角色反馈、资料事实和自己的解释；正确的来源与易用的清单要一起检查。把发现写成对需求的影响，说明怎样减少用户的额外工作。",
        "example": "模板：任务过程 / 预期结果 / 犹豫或放弃点 / 资料核对 / 反例 / 对方案的影响。"
      }
    ],
    "practice": {
      "prompt": "读取课程助理报名 SIM-NOTICE-004、005、006，为本科生写准备清单，再说明未提供身份时要追问什么。",
      "output": "来源核对表与准备清单",
      "review": "对照原文检查对象、更新关系与准备项；保留原稿，修订后确认带入用户任务与采用分析。",
      "documentKey": "research",
      "outline": "用户任务与身份：\n通知 ID、适用对象与版本：\n原文截止时间及其时区：\n哪条更新哪条、根据什么：\n准备材料、提交入口与下一步：\n未确认项及追问：",
      "criteria": [
        "逐项核对本科生与研究生通知，不混入另一群体的截止条件或材料。",
        "以明确 supersedes 更新关系替换旧条款，写出时间原文与香港时区。",
        "每项材料能回到已读取原文，未知项保留并提出影响适用性的具体问题。"
      ]
    },
    "check": {
      "question": "检索到两份可读取、截止时间不同的报名通知，但还没确认它们是否面向同一群体、是否为有效更新。生成适用清单前先做什么？",
      "options": [
        {
          "id": "a",
          "text": "按新通知起草，同时保留两份来源。"
        },
        {
          "id": "b",
          "text": "并列两种要求，让学生选择适用项。"
        },
        {
          "id": "c",
          "text": "核对原文对象与更新关系，再组织步骤。"
        },
        {
          "id": "d",
          "text": "先找业务给口径，之后补资料记录。"
        }
      ],
      "answer": "c",
      "explanation": "有原文可读时，先核对适用条件。默认新通知适用需先确认范围；并列适合无法消解的冲突；业务介入适合材料本身不足或规则不明确。",
      "jobIds": [
        "ai-pm"
      ],
      "competencyId": "research",
      "knowledgePoint": "核对来源、适用对象、更新关系和缺失条件",
      "difficulty": {
        "level": "introductory",
        "label": "入门情境应用",
        "basis": "editorial-prediction",
        "calibrated": false
      },
      "cognitiveLevel": "apply",
      "estimatedSeconds": 120,
      "sourceType": "original-teaching",
      "sourceUrl": null,
      "licenseId": null,
      "provenance": {
        "scenarioOrigin": "authored-simulation",
        "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
        "methodSourceIds": [
          "book-2",
          "book-3"
        ],
        "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
        "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
      },
      "version": "2026-10-11.2",
      "updatedAt": "2026-10-11",
      "review": {
        "status": "ai-content-initial-review",
        "humanReviewStatus": "pending",
        "humanReviewers": [],
        "reviewedAt": "2026-10-11",
        "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
      },
      "qualityFlags": [
        "human-review-pending",
        "difficulty-uncalibrated"
      ],
      "optionExplanations": {
        "a": "发布日期较新仍需核对是否适用于同一事项和群体。",
        "b": "并列要求能展示冲突，但当前可先读取并核对适用性。",
        "c": "原文的对象和有效更新关系决定清单要求。",
        "d": "资料不充分或规则仍不明时可升级业务，本题先核对已有原文。"
      }
    },
    "sources": [
      {
        "id": "book-2",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第2章 · 上下文工程",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter2.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-3",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第3章 · 用户记忆和知识库",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter3.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      }
    ],
    "original": true,
    "version": "2026-10-13.14",
    "updatedAt": "2026-10-13",
    "teachingMethods": [
      "概念说明",
      "工作示范",
      "独立练习",
      "理解检查与修订"
    ],
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    }
  },
  {
    "id": "tool-contract",
    "courseId": "ai-pm",
    "title": "设计任务入口与有工具的完成流程",
    "duration": 25,
    "summary": "让入口承诺、信息引导和工具能力形成一致体验。",
    "objectives": [
      "比较任务卡与自由对话的使用条件。",
      "设计符合资源的正常和异常流程。"
    ],
    "sections": [
      {
        "title": "入口承诺一个具体结果",
        "body": "报名材料清单入口能帮助学生理解任务，但任务卡不会自动修正资料错误。选择之后，用户还需要知道提供什么、为什么要问、最后拿到什么。熟悉产品的学生可能更喜欢直接输入。根据任务频率和用户熟悉度比较入口方案，并保留直接输入路径。"
      },
      {
        "title": "示范：从入口连接到工具",
        "body": "学生点击核对截止时间并列清单，输入事项和身份。助手检索资料、读取适用通知、核对时间和要求，再生成清单。工具执行结果回到模型，支持下一步判断。原文读取失败时，可以提示补充资料；缺身份时，则先问影响适用性的问题。恢复选择取决于缺的是信息、资料还是执行能力。",
        "example": "流程：选择任务 → 提供必要信息 → 检索 → 读取核对 → 生成清单 → 确认下一步。\n检查：承诺什么结果？何时提问？结果怎样显示？未完成时怎样继续？"
      },
      {
        "title": "动手：写可以实施的需求",
        "body": "给工具写使用条件、输入要求、返回含义和失败处理，参数细节放进技术说明。需求正文描述学生能看到和操作什么。把入口设计、工具配置、资料维护、支持材料排成有依赖的待办。两天研发、一天设计要求选择重点，例如一项高频任务卡配合来源展示；其他任务按证据决定是否进入下一轮。"
      },
      {
        "title": "在评审和实验室检查一致性",
        "body": "与研发核对工具是否支持需求，与设计核对手机状态，与业务核对资料维护，再保存候选方案并运行。查看实际调用和清单，检查它是否符合入口承诺。一次任务实验可检验工具流程，入口是否帮助更多学生开始和完成，则要配合任务观察或小范围验证。",
        "example": "需求条目：价值 / 入口与引导 / 正常及异常 / 工具约定 / 资源及依赖 / 验收条件。"
      }
    ],
    "practice": {
      "prompt": "比较任务卡和对话引导，写一版入口文案及正常流程，再补充身份不明、原文读取失败时如何继续。",
      "output": "方案取舍与需求条目",
      "review": "把具体需求交给研发追问约束，再按反馈修订；确认带入需求与取舍。",
      "documentKey": "prd",
      "outline": "用户依据与本轮目标：\n两种入口方案的价值、投入和依赖：\n选择、暂缓及理由：\n标题、说明、示例与结果提示：\n正常工具流程：\n身份不明或读取失败时的提示与恢复：\n验收条件及同事待确认事项：",
      "criteria": [
        "入口说明学生应提供什么及能得到什么，并保留自由输入路径。",
        "正常流程包含检索、读取适用原文和带出处的准备清单，承诺与工具权限一致。",
        "异常提示说清尚未核验项；恢复有边界，不用其他公告替代失败原文。",
        "组合投入符合研发两天、设计一天，依赖明确到协作对象。"
      ]
    },
    "check": {
      "question": "任务要求核对原文后给清单，读取工具超时。还有一次重试额度，用户可以补原文，当前没有人工支持通道。哪种恢复最符合这些条件？",
      "options": [
        {
          "id": "a",
          "text": "先按摘要起草，把项目列为待确认。"
        },
        {
          "id": "b",
          "text": "转资料负责人，线下核对后给结果。"
        },
        {
          "id": "c",
          "text": "延长等待窗口，集中重复读取原文。"
        },
        {
          "id": "d",
          "text": "限定重试；仍失败则请用户补原文，并保留未核验项。"
        }
      ],
      "answer": "d",
      "explanation": "题设提供一次重试和补原文的恢复条件。仍无法读取时保留未核验状态。摘要草稿可辅助准备，但没有完成原文核对；人工支持未开放；持续重复读取超出额度。",
      "jobIds": [
        "ai-pm"
      ],
      "competencyId": "agent",
      "knowledgePoint": "按工具契约补齐必要信息，受限恢复并核验完成状态",
      "difficulty": {
        "level": "introductory",
        "label": "入门情境应用",
        "basis": "editorial-prediction",
        "calibrated": false
      },
      "cognitiveLevel": "apply",
      "estimatedSeconds": 120,
      "sourceType": "original-teaching",
      "sourceUrl": null,
      "licenseId": null,
      "provenance": {
        "scenarioOrigin": "authored-simulation",
        "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
        "methodSourceIds": [
          "book-1",
          "book-4"
        ],
        "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
        "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
      },
      "version": "2026-10-11.2",
      "updatedAt": "2026-10-11",
      "review": {
        "status": "ai-content-initial-review",
        "humanReviewStatus": "pending",
        "humanReviewers": [],
        "reviewedAt": "2026-10-11",
        "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
      },
      "qualityFlags": [
        "human-review-pending",
        "difficulty-uncalibrated"
      ],
      "optionExplanations": {
        "a": "待确认草稿可辅助准备，仍未完成原文核对。",
        "b": "题设没有人工支持通道，不能将它作为已可用流程。",
        "c": "重复读取会超出一次重试额度。",
        "d": "用已可用的恢复途径补证，并如实显示未核验状态。"
      }
    },
    "sources": [
      {
        "id": "book-1",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第1章 · AI Agent 入门",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter1.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-2",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第2章 · 上下文工程",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter2.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-4",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第4章 · 工具",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter4.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      }
    ],
    "original": true,
    "version": "2026-10-13.14",
    "updatedAt": "2026-10-13",
    "teachingMethods": [
      "概念说明",
      "工作示范",
      "独立练习",
      "理解检查与修订"
    ],
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    }
  },
  {
    "id": "evaluation-and-decision",
    "courseId": "ai-pm",
    "title": "用任务质量与采用指标形成迭代判断",
    "duration": 30,
    "summary": "检查结果是否有用、用户是否会用，据此安排下一步交付。",
    "objectives": [
      "设计任务评估和采用验证。",
      "用证据、资源和约束解释交付范围。"
    ],
    "sections": [
      {
        "title": "关键概念：质量和采用回答不同问题",
        "body": "任务质量检查清单是否正确、完整和可执行；采用分析检查学生是否理解入口、启动、完成并愿意返回。两者都服务用户价值。检索变准可能改善完成体验，但还需要观察是否更多人开始使用。采用指标写清人群、事件、分母和期限；任务评估写输入、资料版本、预期与判据。"
      },
      {
        "title": "示范：从任务结果找到下一步",
        "body": "以下为预先编写的教学算例：同一组五条任务，按相同判据核查，现有方案通过两条、候选通过四条，剩余问题是对象混淆。应先修订对象判断再复测，并保留每项输入、配置与原始结果。该算例不写入你的实验记录。教学试用周首次任务完成率是72÷200=36%；54÷72=75%表示完成者中带来源比例。质量核查和入口采用分别安排验证。",
        "example": "任务表：同输入样本 / 预期 / 两种结果 / 失败位置 / 修订与复测。\n采用计划：首次访问学生 / 启动及完成事件 / 指标分母 / 观察期限 / 负责人。"
      },
      {
        "title": "动手：比较、修订与后续验证",
        "body": "五类样本在评估区提供可直接运行的输入：正常公告、对象不明、明确更新、时区缺失和原文不可读。先写判据，运行后按原文检查事实、遗漏和下一步。定位首次偏离的动作或工具返回，修改后用同题复测。原文不可读时，如实报告未核验、请求可读原文是正确处理；材料依然阻塞，交接时须保留。再为入口安排小范围观察，说明人群、完成条件、分母、期限与负责人。"
      },
      {
        "title": "在交接中解释产品决定",
        "body": "决定暂缓、限定验证或满足条件后发布时，说明用户收益、剩余问题、投入和责任。六维反馈检查问题、研究、方案、评估、协作和反思，依据作品及任务记录形成；自动建议由老师复核，材料不足先补齐。复盘选择两次判断变化，解释为什么入口、工具或范围调整。",
        "example": "模板：用户价值 / 已检查结果 / 采用验证 / 未解问题 / 责任与回退 / 下一步指标 / 判断变化。"
      }
    ],
    "practice": {
      "prompt": "从五类固定样本选一类，先写判据，再用同一输入比较现有和候选方案。逐项核对原文，记录一个修订与复测计划，并写入口采用如何验证。",
      "output": "评估、采用计划与交接决定",
      "review": "按判据标注待核查、通过、待修订或阻塞；修订后确认带入评估与修订，五类完整记录在第4天完成。",
      "documentKey": "review",
      "outline": "样本类别、输入及资料 ID：\n预期结果与逐项判据：\n现有/候选配置和配对运行：\n核查结论与原文依据：\n失败位置、原因与修改：\n复测及剩余问题：\n采用观察的人群、完成条件、分母和期限：\n交接建议与负责人：",
      "criteria": [
        "先固定输入、资料和判据，再比较同题运行，不以执行成功或回答流畅当质量通过。",
        "遗漏、无依据事实、来源及下一步各有核查；失败与未运行项如实保留。",
        "修订回应具体失败，复测能回到配置与样本；课堂算例不作为本人实际运行。",
        "采用验证另写人群、首次任务完成定义和分母，不从样本质量推算业务改善。"
      ]
    },
    "check": {
      "question": "本轮目标是改善首次任务完成。候选在固定样本上的任务质量较好，但入口采用尚未观察。评审下一步怎么安排？",
      "options": [
        {
          "id": "a",
          "text": "保留质量结果，安排入口观察和采用验证。"
        },
        {
          "id": "b",
          "text": "继续修正来源，只把质量作为验收条件。"
        },
        {
          "id": "c",
          "text": "全量开放试用，通过周活观察总体变化。"
        },
        {
          "id": "d",
          "text": "先做偏好访谈，按喜欢新入口的比例扩展。"
        }
      ],
      "answer": "a",
      "explanation": "目标涉及首次任务完成，还需观察入口理解与行为。质量验收适合单独可靠性迭代；周活适合更广的运营观察；偏好访谈解释态度，还需要任务行为核对。",
      "jobIds": [
        "ai-pm"
      ],
      "competencyId": "evaluation",
      "knowledgePoint": "固定输入、资料、判据及运行安排，保留全部比较结果",
      "difficulty": {
        "level": "introductory",
        "label": "入门情境应用",
        "basis": "editorial-prediction",
        "calibrated": false
      },
      "cognitiveLevel": "apply",
      "estimatedSeconds": 150,
      "sourceType": "original-teaching",
      "sourceUrl": null,
      "licenseId": null,
      "provenance": {
        "scenarioOrigin": "authored-simulation",
        "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
        "methodSourceIds": [
          "book-7"
        ],
        "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
        "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
      },
      "version": "2026-10-11.2",
      "updatedAt": "2026-10-11",
      "review": {
        "status": "ai-content-initial-review",
        "humanReviewStatus": "pending",
        "humanReviewers": [],
        "reviewedAt": "2026-10-11",
        "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
      },
      "qualityFlags": [
        "human-review-pending",
        "difficulty-uncalibrated"
      ],
      "optionExplanations": {
        "a": "保留已取得的质量证据，再用任务观察检查入口理解、启动和完成。",
        "b": "只检查来源质量遗漏了首次任务采用目标。",
        "c": "周活不能单独解释入口和完成行为；全量扩展还缺依据。",
        "d": "偏好反馈能提供线索，仍需实际任务行为证据。"
      }
    },
    "sources": [
      {
        "id": "book-7",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第7章 · 评估",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter7.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "forage-tasks",
        "publisher": "Forage",
        "title": "HPE Software Engineering Job Simulation",
        "url": "https://www.theforage.com/simulations/hewlett-packard-enterprise/software-engineering-pcij",
        "accessedAt": "2026-10-11",
        "kind": "official-program",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "ibm-university",
        "publisher": "IBM SkillsBuild",
        "title": "IBM SkillsBuild for University Students",
        "url": "https://skillsbuild.org/university/students",
        "accessedAt": "2026-10-11",
        "kind": "official-program",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      }
    ],
    "original": true,
    "version": "2026-10-13.14",
    "updatedAt": "2026-10-13",
    "teachingMethods": [
      "概念说明",
      "工作示范",
      "独立练习",
      "理解检查与修订"
    ],
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    }
  }
]);

export const CASES = freeze([
  {
    "id": "campus-main",
    "title": "校园助手团队：改善首次任务体验",
    "company": "校园助手团队",
    "simulated": true,
    "courseId": "ai-pm",
    "description": "【虚构教学情境】试用学生不清楚助手的能力，部分任务启动后也未完成。比较任务入口、清单引导和工具方案，在有限资源下推进产品改进。",
    "sources": [
      {
        "id": "book-1",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第1章 · AI Agent 入门",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter1.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-2",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第2章 · 上下文工程",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter2.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-3",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第3章 · 用户记忆和知识库",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter3.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-4",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第4章 · 工具",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter4.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-7",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第7章 · 评估",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter7.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "forage-tasks",
        "publisher": "Forage",
        "title": "HPE Software Engineering Job Simulation",
        "url": "https://www.theforage.com/simulations/hewlett-packard-enterprise/software-engineering-pcij",
        "accessedAt": "2026-10-11",
        "kind": "official-program",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "forage-reference",
        "publisher": "Forage",
        "title": "Crack the Career Code With Forage Job Simulations",
        "url": "https://www.theforage.com/blog/basics/ways-to-leverage-forage",
        "accessedAt": "2026-10-11",
        "kind": "official-guidance",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "ibm-toolkit",
        "publisher": "IBM SkillsBuild",
        "title": "Career Readiness Teacher Toolkit",
        "url": "https://skillsbuild.org/career-readiness-teacher-toolkit.pdf",
        "accessedAt": "2026-10-11",
        "kind": "official-teacher-resource",
        "location": "PDF 第3–8页及第33页（按阅读器页序）",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "ibm-university",
        "publisher": "IBM SkillsBuild",
        "title": "IBM SkillsBuild for University Students",
        "url": "https://skillsbuild.org/university/students",
        "accessedAt": "2026-10-11",
        "kind": "official-program",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      }
    ],
    "materialType": "teaching-simulation",
    "expectedArtifacts": [
      "brief",
      "research",
      "prd",
      "review",
      "retro"
    ],
    "realEmployerPartnership": false,
    "sourceType": "fictional-training",
    "sourceLevel": "D",
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "provenance": {
      "facts": [],
      "adaptations": [
        "借鉴公开方法设计任务分析、资料核对、异常恢复和交付工作；没有对应真实企业事件。"
      ],
      "fiction": [
        "校园助手团队、产品经营情境、同事与教学用户身份",
        "200/120/72/54等试用业务数据、反馈文字及50%目标",
        "校园资料、开发资源、任务原型与故事中的发布决定"
      ],
      "methodSourceIds": [
        "book-1",
        "book-2",
        "book-3",
        "book-4",
        "book-7",
        "forage-tasks",
        "forage-reference",
        "ibm-toolkit",
        "ibm-university"
      ],
      "methodSourceScope": "方法与教学形式参考，非案例事实来源。",
      "runtimeEvidenceOrigin": "server-agent-run"
    },
    "sourceLabel": "平台原创虚构教学案例",
    "fullTrainingAvailable": true,
    "trainingStatus": "course-linked-project",
    "canStartTraining": true,
    "entry": {
      "kind": "platform-course",
      "courseId": "ai-pm"
    },
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    }
  },
  {
    "id": "notice-conflict",
    "title": "同一报名事项出现两份通知",
    "company": "校园助手团队",
    "simulated": true,
    "courseId": "ai-pm",
    "description": "【教学情境】课程助理本科生原通知 SIM-NOTICE-004 被 SIM-NOTICE-005 明确延期更新；SIM-NOTICE-006 面向研究生。读取原文核对对象与更新关系，整理准备清单。",
    "sources": [
      {
        "id": "book-2",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第2章 · 上下文工程",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter2.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-3",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第3章 · 用户记忆和知识库",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter3.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      }
    ],
    "materialType": "authored-exercise",
    "fixtureStatus": "teaching-text-only",
    "expectedArtifacts": [
      "来源核对表",
      "澄清问题"
    ],
    "realEmployerPartnership": false,
    "sourceType": "fictional-training",
    "sourceLevel": "D",
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "provenance": {
      "facts": [],
      "adaptations": [
        "借鉴公开方法设计任务分析、资料核对、异常恢复和交付工作；没有对应真实企业事件。"
      ],
      "fiction": [
        "通知 A/B、本科生类别、10月18日与10月20日截止时间",
        "更新关系与通知条款均为平台练习设定"
      ],
      "methodSourceIds": [
        "book-2",
        "book-3"
      ],
      "methodSourceScope": "方法与教学形式参考，非案例事实来源。",
      "runtimeEvidenceOrigin": "teaching-text-only"
    },
    "sourceLabel": "平台原创虚构教学案例",
    "fullTrainingAvailable": false,
    "trainingStatus": "course-linked-exercise",
    "canStartTraining": false,
    "entry": null,
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "toolSourceIds": [
      "SIM-NOTICE-004",
      "SIM-NOTICE-005",
      "SIM-NOTICE-006"
    ]
  },
  {
    "id": "tool-recovery",
    "title": "找到资料却无法读取原文",
    "company": "校园助手团队",
    "simulated": true,
    "courseId": "ai-pm",
    "description": "【教学情境】SIM-NOTICE-007 可检索但原文读取固定失败。记录未核验项，提出受限恢复方案；其余工具仍可用，不能用另一份报名通知代替该原文。",
    "sources": [
      {
        "id": "book-1",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第1章 · AI Agent 入门",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter1.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      },
      {
        "id": "book-4",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第4章 · 工具",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter4.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      }
    ],
    "materialType": "authored-exercise",
    "fixtureStatus": "teaching-text-only",
    "expectedArtifacts": [
      "异常流程",
      "验收条件"
    ],
    "realEmployerPartnership": false,
    "sourceType": "fictional-training",
    "sourceLevel": "D",
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "provenance": {
      "facts": [],
      "adaptations": [
        "借鉴公开方法设计任务分析、资料核对、异常恢复和交付工作；没有对应真实企业事件。"
      ],
      "fiction": [
        "原文读取超时与可用恢复条件为练习设定",
        "案例示范文字不是一次实际工具运行日志"
      ],
      "methodSourceIds": [
        "book-1",
        "book-4"
      ],
      "methodSourceScope": "方法与教学形式参考，非案例事实来源。",
      "runtimeEvidenceOrigin": "teaching-text-only"
    },
    "sourceLabel": "平台原创虚构教学案例",
    "fullTrainingAvailable": false,
    "trainingStatus": "course-linked-exercise",
    "canStartTraining": false,
    "entry": null,
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "toolSourceIds": [
      "SIM-NOTICE-007"
    ]
  },
  {
    "id": "release-evidence",
    "title": "候选结果较好，证据仍需补齐",
    "company": "校园助手团队",
    "simulated": true,
    "courseId": "ai-pm",
    "description": "【虚构教学情境】候选结果较好，但评估缺少一条记录，入口采用尚未观察。比较交付范围，安排后续验证和责任。",
    "sources": [
      {
        "id": "book-7",
        "publisher": "李博杰",
        "title": "《深入理解 AI Agent》第7章 · 评估",
        "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter7.md",
        "accessedAt": "2026-10-11",
        "kind": "primary-book",
        "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
        "verificationStatus": "inherited-not-rechecked",
        "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
      }
    ],
    "materialType": "authored-exercise",
    "fixtureStatus": "teaching-text-only",
    "expectedArtifacts": [
      "评估表",
      "发布建议"
    ],
    "realEmployerPartnership": false,
    "sourceType": "fictional-training",
    "sourceLevel": "D",
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "provenance": {
      "facts": [],
      "adaptations": [
        "借鉴公开方法设计任务分析、资料核对、异常恢复和交付工作；没有对应真实企业事件。"
      ],
      "fiction": [
        "候选较好、记录缺失、对象混淆和采用未观察为练习设定",
        "案例发布建议不表示已上线或取得真实采用效果"
      ],
      "methodSourceIds": [
        "book-7"
      ],
      "methodSourceScope": "方法与教学形式参考，非案例事实来源。",
      "runtimeEvidenceOrigin": "teaching-text-only"
    },
    "sourceLabel": "平台原创虚构教学案例",
    "fullTrainingAvailable": false,
    "trainingStatus": "course-linked-exercise",
    "canStartTraining": false,
    "entry": null,
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    }
  }
]);

export const RUBRIC = freeze([
  {
    "id": "problem",
    "title": "用户价值、问题与优先级",
    "description": "检查采用问题、指标与优先级是否由证据支持。",
    "criteria": [
      "用户、任务和漏斗环节具体，指标分母清楚。",
      "假设有观察与反例，能解释用户损失。",
      "比较价值、投入和依赖，选择本轮范围。"
    ],
    "evidenceTypes": [
      "document",
      "agent-run"
    ],
    "evidenceRequirements": [
      {
        "type": "document",
        "key": "brief",
        "required": true
      },
      {
        "type": "agent-run",
        "mode": "baseline",
        "required": true
      }
    ],
    "levels": [
      {
        "score": 0,
        "description": "证据齐备且可读，但没有可识别的用户任务，或问题与证据明显矛盾。"
      },
      {
        "score": 1,
        "description": "提出具体任务，但范围或问题依据混乱，完成条件模糊。"
      },
      {
        "score": 2,
        "description": "任务、漏斗和来源基本对应，范围与成功条件明确。"
      },
      {
        "score": 3,
        "description": "比较用户价值、投入与依赖，用证据说明优先级。"
      },
      {
        "score": 4,
        "description": "在证据变化时修订问题或范围，能够解释取舍及其影响。"
      }
    ],
    "missingEvidencePolicy": "score=null; status=insufficient-evidence; 列出需补齐的材料。",
    "scale": {
      "min": 0,
      "max": 4,
      "missing": null
    },
    "humanReviewRequired": true,
    "automatedResultLabel": "教学建议，待人工复核",
    "scoreSource": "evidence-based-review",
    "weight": 1
  },
  {
    "id": "research",
    "title": "用户任务与采用分析",
    "description": "检查来源、适用对象和反例，判断研究结论是否超出材料。",
    "criteria": [
      "记录任务、预期和采用障碍。",
      "区分反馈、事实与解释，来源条件可核对。",
      "检查反例与缺口，影响方案判断。"
    ],
    "evidenceTypes": [
      "document",
      "role-message",
      "source-reference"
    ],
    "evidenceRequirements": [
      {
        "type": "document",
        "key": "research",
        "required": true
      },
      {
        "type": "source-reference",
        "required": true
      }
    ],
    "levels": [
      {
        "score": 0,
        "description": "已有可读材料，但结论与原文或对象相冲突，模拟反馈被当成真实访谈。"
      },
      {
        "score": 1,
        "description": "列出来源，却缺对象、更新关系或事实与假设区分。"
      },
      {
        "score": 2,
        "description": "关键事实可溯源，研究对象和模拟属性明确，能说明缺口。"
      },
      {
        "score": 3,
        "description": "主动比较来源并检查反例，研究建议与证据范围相符。"
      },
      {
        "score": 4,
        "description": "根据冲突和新证据修订研究，提出可执行的继续核验方法。"
      }
    ],
    "missingEvidencePolicy": "score=null; status=insufficient-evidence; 列出需补齐的材料。",
    "scale": {
      "min": 0,
      "max": 4,
      "missing": null
    },
    "humanReviewRequired": true,
    "automatedResultLabel": "教学建议，待人工复核",
    "scoreSource": "evidence-based-review",
    "weight": 1
  },
  {
    "id": "agent",
    "title": "产品方案与 Agent 设计",
    "description": "检查入口承诺、任务流程与工具能力是否一致，并有实际任务检验。",
    "criteria": [
      "入口和引导回应任务。",
      "工具流程与异常可实施，符合资源。",
      "候选配置和任务记录对应。"
    ],
    "evidenceTypes": [
      "document",
      "agent-config",
      "agent-run",
      "tool-trace"
    ],
    "evidenceRequirements": [
      {
        "type": "document",
        "key": "prd",
        "required": true
      },
      {
        "type": "agent-config",
        "required": true
      },
      {
        "type": "agent-run",
        "mode": "candidate",
        "required": true
      },
      {
        "type": "tool-trace",
        "required": true
      }
    ],
    "levels": [
      {
        "score": 0,
        "description": "证据完整但流程与工具契约相冲突，或工具失败后仍宣称完成。"
      },
      {
        "score": 1,
        "description": "能完成正常调用，但使用条件、异常分支或结果核验缺失。"
      },
      {
        "score": 2,
        "description": "入口与任务流程清楚，工具可运行，清单支持行动。"
      },
      {
        "score": 3,
        "description": "兼顾用户引导和异常处理，用记录定位并修复偏差。"
      },
      {
        "score": 4,
        "description": "比较不同流程的取舍，说明配置变更如何影响结果，并保留回归证据。"
      }
    ],
    "missingEvidencePolicy": "score=null; status=insufficient-evidence; 列出需补齐的材料。",
    "scale": {
      "min": 0,
      "max": 4,
      "missing": null
    },
    "humanReviewRequired": true,
    "automatedResultLabel": "教学建议，待人工复核",
    "scoreSource": "evidence-based-review",
    "weight": 1
  },
  {
    "id": "evaluation",
    "title": "产品评估与改进",
    "description": "检查任务比较、失败修订和采用计划是否支持迭代判断。",
    "criteria": [
      "样本、判据、配对结果及分母清楚。",
      "定位失败并修订复测。",
      "采用验证区分点击、启动和完成。"
    ],
    "evidenceTypes": [
      "document",
      "agent-run",
      "tool-trace",
      "evaluation-table"
    ],
    "evidenceRequirements": [
      {
        "type": "document",
        "key": "review",
        "required": true
      },
      {
        "type": "evaluation-table",
        "required": true
      },
      {
        "type": "agent-run",
        "mode": "baseline",
        "required": true
      },
      {
        "type": "agent-run",
        "mode": "candidate",
        "required": true
      }
    ],
    "levels": [
      {
        "score": 0,
        "description": "材料可读但只挑最佳输出，或结论与实际结果矛盾。"
      },
      {
        "score": 1,
        "description": "有多个结果，但判据、样本对应或失败分析不清楚。"
      },
      {
        "score": 2,
        "description": "有固定样本及明确判据，记录配对结果和失败，结论符合范围。"
      },
      {
        "score": 3,
        "description": "覆盖边界样本，定位并复测失败，提出清楚的采用验证。"
      },
      {
        "score": 4,
        "description": "核对重复运行、成本及未覆盖场景，能解释证据如何改变方案。"
      }
    ],
    "missingEvidencePolicy": "score=null; status=insufficient-evidence; 列出需补齐的材料。",
    "scale": {
      "min": 0,
      "max": 4,
      "missing": null
    },
    "humanReviewRequired": true,
    "automatedResultLabel": "教学建议，待人工复核",
    "scoreSource": "evidence-based-review",
    "weight": 1
  },
  {
    "id": "delivery",
    "title": "跨部门协作与交付",
    "description": "检查资源、依赖与沟通是否使团队能够继续交付。",
    "criteria": [
      "需求、优先级、依赖与资源可执行。",
      "回应跨部门意见与约束。",
      "交付、责任和回退符合价值及证据。"
    ],
    "evidenceTypes": [
      "document",
      "role-message",
      "decision-record"
    ],
    "evidenceRequirements": [
      {
        "type": "document",
        "key": "prd",
        "required": true
      },
      {
        "type": "document",
        "key": "retro",
        "required": true
      },
      {
        "type": "role-message",
        "required": true
      },
      {
        "type": "decision-record",
        "required": true
      }
    ],
    "levels": [
      {
        "score": 0,
        "description": "已提交证据，但交付决策忽略已知失败或声称未发生的发布。"
      },
      {
        "score": 1,
        "description": "有方案和决定，但责任、未解问题或验收安排含糊。"
      },
      {
        "score": 2,
        "description": "交付范围、验收和后续责任清楚，决定可对应评估结果。"
      },
      {
        "score": 3,
        "description": "回应跨部门约束，明确范围、资源、责任和回退。"
      },
      {
        "score": 4,
        "description": "把冲突转成可执行取舍，交接材料能支持另一个人继续验证。"
      }
    ],
    "missingEvidencePolicy": "score=null; status=insufficient-evidence; 列出需补齐的材料。",
    "scale": {
      "min": 0,
      "max": 4,
      "missing": null
    },
    "humanReviewRequired": true,
    "automatedResultLabel": "教学建议，待人工复核",
    "scoreSource": "evidence-based-review",
    "weight": 1
  },
  {
    "id": "reflection",
    "title": "产品判断与学习迁移",
    "description": "检查证据如何改变产品取舍，以及方法如何迁移。",
    "criteria": [
      "引用修订前后证据解释变化。",
      "讨论价值、采用、质量和资源取舍。",
      "说明新情境的方法与取证。"
    ],
    "evidenceTypes": [
      "document",
      "revision-record",
      "submission",
      "assessment-response"
    ],
    "evidenceRequirements": [
      {
        "type": "document",
        "key": "retro",
        "required": true
      },
      {
        "type": "revision-record",
        "required": true
      }
    ],
    "levels": [
      {
        "score": 0,
        "description": "证据可读，但反思与实际修订相矛盾，或复制示范结果为自己的经历。"
      },
      {
        "score": 1,
        "description": "描述感受或一般经验，没有解释具体判断变化。"
      },
      {
        "score": 2,
        "description": "引用修订前后证据，说明一次判断变化和下一步改进。"
      },
      {
        "score": 3,
        "description": "解释两次以上判断变化，并在新情境中运用方法。"
      },
      {
        "score": 4,
        "description": "识别方法适用边界，提出检验新假设的操作及证据要求。"
      }
    ],
    "missingEvidencePolicy": "score=null; status=insufficient-evidence; 列出需补齐的材料。",
    "scale": {
      "min": 0,
      "max": 4,
      "missing": null
    },
    "humanReviewRequired": true,
    "automatedResultLabel": "教学建议，待人工复核",
    "scoreSource": "evidence-based-review",
    "weight": 1
  }
]);

export const DIAGNOSTIC = freeze([
  {
    "id": "pre-problem",
    "dimension": "problem",
    "pairId": "problem-1",
    "courseId": "ai-pm",
    "question": "试用周200名学生进入首页，120人启动任务、72人完成；自愿反馈提到“能力不清楚”。确定本轮需求优先级前，先做哪项工作？",
    "options": [
      {
        "id": "a",
        "text": "给高频任务加入口，按入口点击率比较文案。"
      },
      {
        "id": "b",
        "text": "回放首次任务，区分入口理解与执行失败原因。"
      },
      {
        "id": "c",
        "text": "扩大资料覆盖，先检查已启动任务的结果质量。"
      },
      {
        "id": "d",
        "text": "补充能力说明，观察下一周的用户返回情况。"
      }
    ],
    "answer": "b",
    "explanation": "两段都有流失，需先查明原因及用户损失。入口、检索和说明都有价值，但各自作用的环节不同；应依据任务观察和资源再排序。",
    "optionExplanations": {
      "a": "入口理解已确认时适用，点击还需连接完成。",
      "b": "当前原因未区分，先把数据与任务行为连接。",
      "c": "结果缺失是主要障碍时适用，目前还缺依据。",
      "d": "适合持续采用观察，尚未解释首任务流失。"
    },
    "form": "A",
    "phase": "pre",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "problem",
    "knowledgePoint": "用漏斗与任务观察定位问题，比较方案前核对原因",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 120,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-1"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  },
  {
    "id": "pre-research",
    "dimension": "research",
    "pairId": "research-1",
    "courseId": "ai-pm",
    "question": "两份可读取的报名通知面向不同学生群体，其中一份是更新说明；用户属于哪个群体尚未明确。生成适用的准备清单前，先做什么？",
    "options": [
      {
        "id": "a",
        "text": "按更新说明组织清单，保留旧通知供参考。"
      },
      {
        "id": "b",
        "text": "并列两份要求，请用户自行选择适用项目。"
      },
      {
        "id": "c",
        "text": "核对对象与更新关系，确认身份后组织要求。"
      },
      {
        "id": "d",
        "text": "先请业务提供统一口径，再补充资料依据。"
      }
    ],
    "answer": "c",
    "explanation": "对象决定要求是否适用。先确认身份并核对原文，能够减少后续清单错误；其他方案适用于规则争议或无法直接澄清的情况。",
    "optionExplanations": {
      "a": "需先确认新说明适用，较新不自动适用。",
      "b": "适合无法消解的冲突，这里可直接澄清身份。",
      "c": "补齐影响适用性的关键信息，原文也可核对。",
      "d": "规则本身不明时适用，此处先核对对象更直接。"
    },
    "form": "A",
    "phase": "pre",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "research",
    "knowledgePoint": "核对来源、适用对象、更新关系和缺失条件",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 120,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-2",
        "book-3"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  },
  {
    "id": "pre-agent",
    "dimension": "agent",
    "pairId": "agent-1",
    "courseId": "ai-pm",
    "question": "清单工具因缺少本科生或研究生类别返回参数错误，用户未填写该信息。需求要求按类别区分准备项，下一步怎么处理？",
    "options": [
      {
        "id": "a",
        "text": "询问本科生或研究生类别，补齐参数后执行并核对清单。"
      },
      {
        "id": "b",
        "text": "按常见群体生成草稿，再让用户调整适用项。"
      },
      {
        "id": "c",
        "text": "先返回通用准备项，后续再补群体特定要求。"
      },
      {
        "id": "d",
        "text": "请业务代为核对，继续收集其他任务的信息。"
      }
    ],
    "answer": "a",
    "explanation": "缺失信息会改变清单规则，应先澄清。通用草稿可以提供辅助，但不满足本次确定要求；当前也没有必须升级业务的规则争议。",
    "optionExplanations": {
      "a": "直接补齐影响当前结果的信息，符合需求。",
      "b": "适合探索草稿，仍未完成本次群体核对。",
      "c": "可作阶段输出，但还需补齐关键身份。",
      "d": "规则未知或无法澄清时适用，此处缺的是身份。"
    },
    "form": "A",
    "phase": "pre",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "agent",
    "knowledgePoint": "按工具契约补齐必要信息，受限恢复并核验完成状态",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 120,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-1",
        "book-4"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  },
  {
    "id": "pre-evaluation",
    "dimension": "evaluation",
    "pairId": "evaluation-1",
    "courseId": "ai-pm",
    "question": "基线按固定输入跑一轮，候选改了输入并多轮取最佳结果。评审要比较方案本身，有限时间优先补什么？",
    "options": [
      {
        "id": "a",
        "text": "盲看两条最佳输出，比较清单的可用程度。"
      },
      {
        "id": "b",
        "text": "用相同输入、资料、判据和运行次数重做配对检查。"
      },
      {
        "id": "c",
        "text": "保留现有结果，重点分析候选的失败类型。"
      },
      {
        "id": "d",
        "text": "观察试用完成率，再决定是否增加离线测试。"
      }
    ],
    "answer": "b",
    "explanation": "要比较方案本身，须固定输入、资料、判据和运行次数，并保留失败。盲评有用，但只看不同输入下挑出的最佳结果仍不可比；失败分析和试用观察可作为后续补充。",
    "optionExplanations": {
      "a": "盲评可减少知情偏差，但输入和挑选最佳结果的差异仍未消除。",
      "b": "减少输入与筛选差异，直接支持指定比较。",
      "c": "可发现线索，当前差异仍混入选择和输入。",
      "d": "回答采用问题，不能替代方案质量的配对比较。"
    },
    "form": "A",
    "phase": "pre",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "evaluation",
    "knowledgePoint": "固定输入、资料、判据及运行安排，保留全部比较结果",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 150,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-7"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  },
  {
    "id": "pre-delivery",
    "dimension": "delivery",
    "pairId": "delivery-1",
    "courseId": "ai-pm",
    "question": "候选正常任务可用，但原文读取失败时仍显示确定日期。研发剩半天，已确认能修正失败状态并完成重点复测，暂无人工支持通道。怎样提出本轮交付建议？",
    "options": [
      {
        "id": "a",
        "text": "先交付任务入口，继续收集现有结果的反馈。"
      },
      {
        "id": "b",
        "text": "失败任务转人工，后续补支持排班与承诺。"
      },
      {
        "id": "c",
        "text": "暂缓全部交付，等所有通知类型覆盖后发布。"
      },
      {
        "id": "d",
        "text": "修订失败反馈并复测，明确范围、责任与回退。"
      }
    ],
    "answer": "d",
    "explanation": "题设已确认半天内可以修正错误完成状态并复测，应先处理这一已知缺陷，写清交付范围、责任和回退条件。入口改进不能消除错误日期；人工支持尚未落实；等待全量通知覆盖超出当前修复范围。",
    "optionExplanations": {
      "a": "入口可独立改进，但仍应处理已知错误反馈。",
      "b": "支持资源已落实时可行，这里尚无排班依据。",
      "c": "高风险且无法限定范围时适用，可能扩大投入。",
      "d": "修正失败状态并复测具有已确认的资源条件；通过后再按限定范围交付。"
    },
    "form": "A",
    "phase": "pre",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "delivery",
    "knowledgePoint": "在资源与已知缺陷下限定交付、安排责任和回退",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 120,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-7"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  },
  {
    "id": "pre-reflection",
    "dimension": "reflection",
    "pairId": "reflection-1",
    "courseId": "ai-pm",
    "question": "团队想理解你为何从自由输入改为高频任务入口。哪种复盘最能支持下一轮取舍？",
    "options": [
      {
        "id": "a",
        "text": "引用修订前后观察，说明证据和资源如何改变选择。"
      },
      {
        "id": "b",
        "text": "整理最终需求和当前效果，说明方案如何使用。"
      },
      {
        "id": "c",
        "text": "总结访谈主题，列出下一轮希望增加的能力。"
      },
      {
        "id": "d",
        "text": "汇总同事意见，按支持程度排序后续建议。"
      }
    ],
    "answer": "a",
    "explanation": "解释判断变化，需要前后证据和约束。最终说明、访谈主题与同事意见都能成为材料，但单独看不到为什么改变，以及经验适用于什么条件。",
    "optionExplanations": {
      "a": "连接判断变化、具体依据和约束。",
      "b": "适合操作交接，缺少决定变化的来由。",
      "c": "适合研究整理，还需关联方案取舍。",
      "d": "适合协作复盘，意见仍需任务证据支持。"
    },
    "form": "A",
    "phase": "pre",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "reflection",
    "knowledgePoint": "用修订证据解释判断变化，核对方法迁移的条件",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 120,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-7"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  }
]);

export const POSTTEST = freeze([
  {
    "id": "post-problem",
    "dimension": "problem",
    "pairId": "problem-1",
    "courseId": "ai-pm",
    "question": "新一批学生愿意点开推荐任务，却常在填写信息时退出；已完成任务的结果多数正确。研发仅两天，确定本轮需求前先做什么？",
    "options": [
      {
        "id": "a",
        "text": "增加推荐任务，用点击人数扩大入口的价值。"
      },
      {
        "id": "b",
        "text": "提升模型覆盖，减少后续清单的潜在错误。"
      },
      {
        "id": "c",
        "text": "回放填写过程，核对退出原因后比较引导方案。"
      },
      {
        "id": "d",
        "text": "增加使用提醒，观察学生下一周是否返回。"
      }
    ],
    "answer": "c",
    "explanation": "应先观察已发生的填写障碍。入口扩展、模型覆盖和提醒有各自适用情境；当前最需要确认信息要求、解释或条件如何影响任务继续。",
    "optionExplanations": {
      "a": "入口覆盖不足时适用，题目观察在填写环节。",
      "b": "结果质量是障碍时适用，当前尚未显示。",
      "c": "针对已观察到的环节补齐需求依据。",
      "d": "适合持续使用，尚未解释当前填写退出。"
    },
    "form": "B",
    "phase": "post",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "problem",
    "knowledgePoint": "用漏斗与任务观察定位问题，比较方案前核对原因",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 120,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-1"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  },
  {
    "id": "post-research",
    "dimension": "research",
    "pairId": "research-1",
    "courseId": "ai-pm",
    "question": "交换生问某活动的提交时间。可读取的网页写“周五下午”，附件只为某院系给出明确时间及时区；用户院系未知。生成确定清单前先做什么？",
    "options": [
      {
        "id": "a",
        "text": "核对资料范围，确认院系及缺失时间条件。"
      },
      {
        "id": "b",
        "text": "采用附件时间，标注资料来自特定院系。"
      },
      {
        "id": "c",
        "text": "并列两种时间，请学生选择合适的安排。"
      },
      {
        "id": "d",
        "text": "先向业务要统一时间，再把通知作为补充。"
      }
    ],
    "answer": "a",
    "explanation": "明确格式不保证适用。应先核对院系及时间条件；并列和业务介入适合无法消解的冲突或规则不足，不应跳过这里可取得的关键资料。",
    "optionExplanations": {
      "a": "补齐决定适用性的来源和身份条件。",
      "b": "来源标注仍不能替代适用性确认。",
      "c": "可以展示冲突，当前还有必要澄清的条件。",
      "d": "适合规则争议，此处先核对已有材料。"
    },
    "form": "B",
    "phase": "post",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "research",
    "knowledgePoint": "核对来源、适用对象、更新关系和缺失条件",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 120,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-2",
        "book-3"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  },
  {
    "id": "post-agent",
    "dimension": "agent",
    "pairId": "agent-1",
    "courseId": "ai-pm",
    "question": "学生要核对奖学金要求，检索成功但原文读取超时。需求必须核对原文；还有一次重试额度，学生也可补充原文，当前没有后台交付或人工支持通道。下一步如何恢复？",
    "options": [
      {
        "id": "a",
        "text": "按摘要生成预备清单，引导学生后续核对。"
      },
      {
        "id": "b",
        "text": "把任务排入后台，先给预计完成时间。"
      },
      {
        "id": "c",
        "text": "参考类似通知，先提供一般准备建议。"
      },
      {
        "id": "d",
        "text": "在额度内重试；仍失败则请学生补原文，保留未核验项。"
      }
    ],
    "answer": "d",
    "explanation": "当前可用的恢复方式是一次受限重试和用户补充原文。重试失败仍要显示未核验；检索摘要或类似通知只能辅助准备。题设没有后台交付能力，不能先承诺完成时间。",
    "optionExplanations": {
      "a": "草稿可帮助准备，尚未满足原文要求。",
      "b": "需已有后台交付能力，题目未提供这一条件。",
      "c": "一般建议可辅助，不能完成当前事项核对。",
      "d": "符合原文要求和当前可用的恢复条件。"
    },
    "form": "B",
    "phase": "post",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "agent",
    "knowledgePoint": "按工具契约补齐必要信息，受限恢复并核验完成状态",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 120,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-1",
        "book-4"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  },
  {
    "id": "post-evaluation",
    "dimension": "evaluation",
    "pairId": "evaluation-1",
    "courseId": "ai-pm",
    "question": "旧方案测普通通知，新方案只测表格通知，后者通过率更高。评审要比较方案质量，哪项补证优先？",
    "options": [
      {
        "id": "a",
        "text": "让学生评价两类输出，比较结果理解难度。"
      },
      {
        "id": "b",
        "text": "增加表格样本，检查新方案优势场景稳定性。"
      },
      {
        "id": "c",
        "text": "比较两组耗时，判断新工具是否值得投入。"
      },
      {
        "id": "d",
        "text": "用同组通知、输入、判据和运行次数检查两种方案。"
      }
    ],
    "answer": "d",
    "explanation": "样本类型改变了任务难度，优先取得相同条件下的比较证据。理解、稳定性和成本也重要，但分别回答其他问题。配对检查应保留失败和版本。",
    "optionExplanations": {
      "a": "回答表达与理解问题。",
      "b": "回答特定场景的稳定性问题。",
      "c": "回答效率与投入问题。",
      "d": "减少样本难度差异，直接支持质量比较。"
    },
    "form": "B",
    "phase": "post",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "evaluation",
    "knowledgePoint": "固定输入、资料、判据及运行安排，保留全部比较结果",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 150,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-7"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  },
  {
    "id": "post-delivery",
    "dimension": "delivery",
    "pairId": "delivery-1",
    "courseId": "ai-pm",
    "question": "候选在已测范围能完成任务，但部分任务缺时区；入口采用尚未观察。下周可以排除时区未确认的任务，先限定试用，研发有修复与复测排期。怎样交接最便于团队继续验证？",
    "options": [
      {
        "id": "a",
        "text": "明确限定范围、修复责任、入口验证及回退。"
      },
      {
        "id": "b",
        "text": "先扩大试用，用周活变化定位后续问题。"
      },
      {
        "id": "c",
        "text": "只发布新入口，沿用结果逻辑继续收集反馈。"
      },
      {
        "id": "d",
        "text": "延后全部交付，先整理所有资料的时间条件。"
      }
    ],
    "answer": "a",
    "explanation": "题设允许排除未确认任务并限定试用，修复也有排期。交接应写清可用范围、修复和复测责任、入口采用验证及回退条件。扩大试用或只上入口仍遗漏已知问题；全量资料整理可后续开展。",
    "optionExplanations": {
      "a": "利用可限定范围和已安排修复的条件，写清继续验证的责任与回退。",
      "b": "周活无法单独解释首任务及时间缺陷。",
      "c": "入口价值仍受结果逻辑和已知问题影响。",
      "d": "无法限定范围时可能必要，需先比较投入。"
    },
    "form": "B",
    "phase": "post",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "delivery",
    "knowledgePoint": "在资源与已知缺陷下限定交付、安排责任和回退",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 120,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-7"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  },
  {
    "id": "post-reflection",
    "dimension": "reflection",
    "pairId": "reflection-1",
    "courseId": "ai-pm",
    "question": "新项目要处理社团申请资格，团队想复用本次经验。哪种总结最能帮助迁移判断？",
    "options": [
      {
        "id": "a",
        "text": "整理最终任务模板，作为新项目的初始方案。"
      },
      {
        "id": "b",
        "text": "汇总受欢迎的入口文案，用于新申请流程。"
      },
      {
        "id": "c",
        "text": "解释两项修订依据，区分可复用方法与新条件。"
      },
      {
        "id": "d",
        "text": "列出已解决问题，让新团队按严重程度排序。"
      }
    ],
    "answer": "c",
    "explanation": "迁移要说明方法为何有效、新任务改变了什么，以及哪些信息需重新核验。模板、文案和旧问题可作输入，却不能独自说明适用性。",
    "optionExplanations": {
      "a": "有助快速起草，仍需核对新任务条件。",
      "b": "文案可参考，用户价值和适用范围未必相同。",
      "c": "连接方法、边界与需要重新取得的证据。",
      "d": "可提示风险，还需新情境的具体依据。"
    },
    "form": "B",
    "phase": "post",
    "type": "single-choice",
    "points": 1,
    "scoreMeaning": "概念理解参考",
    "answerVisibility": "teaching-visible",
    "jobIds": [
      "ai-pm"
    ],
    "competencyId": "reflection",
    "knowledgePoint": "用修订证据解释判断变化，核对方法迁移的条件",
    "difficulty": {
      "level": "introductory",
      "label": "入门情境应用",
      "basis": "editorial-prediction",
      "calibrated": false
    },
    "cognitiveLevel": "apply",
    "estimatedSeconds": 120,
    "sourceType": "original-teaching",
    "sourceUrl": null,
    "licenseId": null,
    "provenance": {
      "scenarioOrigin": "authored-simulation",
      "authorRecord": "原题署名未登记；本轮由职场前传以 AI 辅助改写并初审。",
      "methodSourceIds": [
        "book-7"
      ],
      "methodSourceScope": "方法阅读参考；不表示题目摘录、企业数据或正式题库授权。",
      "sourceDocument": "docs/v13/CONTENT-SOURCES.md"
    },
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    },
    "qualityFlags": [
      "human-review-pending",
      "difficulty-uncalibrated"
    ]
  }
]);

export const PROJECT_BRIEF = freeze({
  "id": "campus-assistant-project",
  "courseId": "ai-pm",
  "version": "2026-10-13.14",
  "title": "校园助手团队：改善首次任务体验",
  "company": "校园助手团队",
  "simulated": true,
  "product": {
    "name": "校园助手",
    "description": "已开放试用的校园资料助手，帮助学生找通知、核对截止时间并生成准备清单。首页主要是聊天框，缺少任务示例和清楚的结果引导。",
    "targetUsers": "准备报名、提交材料或参加校园活动的大学生。",
    "coreTask": "给出具体任务及可访问的资料，核对适用要求，形成下一步准备清单。"
  },
  "learnerRole": "AI 产品经理",
  "challenge": "首次任务完成率偏低。请区分入口理解、任务准备和结果质量问题，比较任务入口、清单引导与工具改进，在有限资源下完成一轮迭代。",
  "simulationDisclosure": "校园助手团队、同事与用户角色、校园资料和试用数据均为教学情境。实验室的模型输出与工具记录由实际运行产生，用于检查本次作品。项目资料不是合作企业材料或线上成效。",
  "successDefinition": [
    "用户能识别任务入口并知道需要提供什么。",
    "清单有准备项、截止条件及可核对的出处。",
    "方案符合团队资源和资料维护约束。",
    "任务质量有记录，采用目标有清楚验证计划。"
  ],
  "constraints": [
    "本轮研发2天、设计1天，业务和运营各1天。",
    "校园资料按周维护，临时变更需明确责任。",
    "优先改善首次任务，其他能力按证据和依赖排序。",
    "采用目标50%需要后续验证，当前试用完成率36%。"
  ],
  "team": [
    {
      "id": "manager",
      "title": "产品负责人",
      "responsibility": "讨论用户价值、指标、范围和交付。"
    },
    {
      "id": "developer",
      "title": "研发同事",
      "responsibility": "讨论工具接口、实现约束和恢复。"
    },
    {
      "id": "designer",
      "title": "设计同事",
      "responsibility": "讨论任务引导、状态与可用性。"
    },
    {
      "id": "business",
      "title": "业务同事",
      "responsibility": "讨论资料维护、采用验证与支持安排。"
    },
    {
      "id": "mentor",
      "title": "带教",
      "responsibility": "帮助检查方法、证据和修订。"
    },
    {
      "id": "user",
      "title": "教学用户角色",
      "responsibility": "回放任务、预期结果和使用障碍。"
    }
  ],
  "phases": [
    {
      "id": "orientation",
      "order": 1,
      "title": "认识岗位与产品",
      "duration": 25,
      "description": "先认识岗位职责、既有校园助手和本人任务，再观察教学回放、自由追问并提出改进。",
      "objectives": [
        "说明用户价值、采用问题和产品边界。",
        "认识跨部门责任和资源。"
      ],
      "activities": [
        "先看岗位与产品介绍，再观察一次教学任务回放。",
        "写下观察、追问、提案与感受，决定是否继续项目。"
      ],
      "deliverables": [
        "短体验的观察与开放回答"
      ],
      "lessonIds": [],
      "caseIds": [
        "campus-main"
      ],
      "completionEvidence": [
        "本人保存的探索稿；介绍与过场的已看状态不计作项目完成"
      ],
      "reviewPolicy": "方向探索不评分，不生成职业适配结论。"
    },
    {
      "id": "diagnostic",
      "order": 2,
      "title": "可选基础诊断",
      "duration": 30,
      "description": "技能提升入口可用六个情境检查基础；探索入口先认识岗位。可跳过诊断，直接查看项目任务。",
      "objectives": [
        "识别当前需要补足的概念。"
      ],
      "activities": [
        "选择完成前测 A 或跳过；系统按知识点提供补课建议。",
        "查看未掌握的方法，对应题全正确的微课可免读，不产生已读记录。"
      ],
      "deliverables": [
        "前测学习记录"
      ],
      "lessonIds": [],
      "caseIds": [],
      "completionEvidence": [
        "服务端保存的前测结果"
      ],
      "reviewPolicy": "服务端前测结果用于方法建议；跳过不自动免修，概念分不折算职业能力。",
      "optional": true
    },
    {
      "id": "foundations",
      "order": 3,
      "title": "工作中按需补方法",
      "duration": 100,
      "description": "先打开当前任务，按诊断和工作需要补相应方法。每课写一份小材料，核对、修订后确认带入项目文档。",
      "objectives": [
        "把概念转成可操作的工作要求。"
      ],
      "activities": [
        "按当前日补对应方法，诊断已掌握的知识点可免读。",
        "先写自己的练习，再按核对标准修订；确认后合并到对应文档，保留已有稿件。"
      ],
      "deliverables": [
        "按需完成的方法练习与修订稿"
      ],
      "lessonIds": [
        "problem-to-task",
        "evidence-and-context",
        "tool-contract",
        "evaluation-and-decision"
      ],
      "caseIds": [
        "campus-main",
        "notice-conflict",
        "tool-recovery",
        "release-evidence"
      ],
      "completionEvidence": [
        "实际阅读记录、本人练习及修订稿；诊断免读单独记录"
      ],
      "reviewPolicy": "阅读和理解检查属于学习进度，不能代替作品评分。",
      "entryPolicy": "on-demand"
    },
    {
      "id": "project",
      "order": 4,
      "title": "完成五天连续项目",
      "duration": 450,
      "description": "五天连续改善同一个校园助手，来源核对、异常恢复及评估练习直接在对应日完成。",
      "objectives": [
        "形成完整产品交付。",
        "用任务记录检查方案。"
      ],
      "activities": [
        "试用现有助手，看数据、追问同事与教学用户，比较方案并持续修订五份文档。",
        "编辑入口、配置工具、运行固定样本，逐项核查后修订复测。"
      ],
      "deliverables": [
        "五份工作文档",
        "任务与工具记录",
        "交付建议"
      ],
      "lessonIds": [],
      "caseIds": [
        "campus-main"
      ],
      "completionEvidence": [
        "服务端校验的五天提交",
        "与文档版本关联的运行证据"
      ],
      "reviewPolicy": "材料不足允许返工；真实运行失败不得改写为成功。"
    },
    {
      "id": "reflection",
      "order": 5,
      "title": "后测、复盘与作品说明",
      "duration": 60,
      "description": "完成新情境后测，解释关键取舍并整理作品。",
      "objectives": [
        "迁移概念到未见情境。",
        "指出作品证据、限制与下一步。"
      ],
      "activities": [
        "独立完成后测 B。",
        "引用作品和任务记录解释两项取舍。",
        "根据反馈修订作品说明。"
      ],
      "deliverables": [
        "后测记录",
        "作品说明",
        "待人工复核的学习报告"
      ],
      "lessonIds": [],
      "caseIds": [
        "release-evidence"
      ],
      "completionEvidence": [
        "服务端后测结果",
        "作品与证据索引"
      ],
      "reviewPolicy": "学习报告为教学建议；人工复核通过才显示复核状态。"
    }
  ],
  "days": [
    {
      "id": "day-1",
      "day": 1,
      "title": "找到首次任务的主要障碍",
      "duration": 90,
      "background": "首页只有聊天框，启动与完成两段都有流失，需要先区分入口理解和执行问题。",
      "objective": "提出有依据、范围清楚的改进问题。",
      "inputs": [
        "产品简报与试用漏斗",
        "现有入口与学生反馈",
        "资料及现有任务结果"
      ],
      "actions": [
        "计算任务启动率、首次任务完成率及各自分母。",
        "回放一次查资料任务，记录犹豫和失败的位置。",
        "运行现有方案，核对清单与资料。",
        "比较入口和执行的证据，保存简报及范围。"
      ],
      "deliverables": [
        "问题简报",
        "现有方案任务记录",
        "范围与指标口径"
      ],
      "documentKey": "brief",
      "requiredDocKeys": [
        "brief"
      ],
      "dependsOnDays": [],
      "evidenceRequirements": [
        {
          "type": "document",
          "key": "brief",
          "purpose": "用户、任务、问题、来源、范围可对应"
        },
        {
          "type": "agent-run",
          "mode": "baseline",
          "purpose": "真实模型输出，成功与失败按原状态保存"
        }
      ],
      "acceptance": [
        "问题能对应到一条实际输入和运行记录。",
        "把观察、解释和待验证假设写清楚。"
      ],
      "rubricIds": [
        "problem"
      ],
      "caseIds": [
        "campus-main"
      ],
      "lessonIds": [
        "problem-to-task"
      ],
      "next": "核对用户任务、资料差异和采用障碍。",
      "requiredDecisions": [
        "scope",
        "rationale"
      ]
    },
    {
      "id": "day-2",
      "day": 2,
      "title": "核对用户任务与采用原因",
      "duration": 90,
      "background": "学生可能不知道能做什么，也可能开始后拿不到可信清单。",
      "objective": "形成包含反例的任务和采用研究。",
      "inputs": [
        "第1天简报与漏斗",
        "反馈、访谈与任务观察",
        "通知对象和版本"
      ],
      "actions": [
        "询问任务过程、预期结果和替代做法。",
        "区分反馈、数据、资料事实和自己的解释。",
        "核对适用对象、时间和材料要求。",
        "检查反例，修订研究和任务范围。"
      ],
      "deliverables": [
        "用户任务与采用分析",
        "来源核对表",
        "访谈与观察记录"
      ],
      "documentKey": "research",
      "requiredDocKeys": [
        "brief",
        "research"
      ],
      "dependsOnDays": [
        1
      ],
      "evidenceRequirements": [
        {
          "type": "document",
          "key": "research",
          "purpose": "记录来源、反例和研究限制"
        },
        {
          "type": "role-message",
          "role": "user",
          "purpose": "服务端保存的教学模拟对话，不称真实访谈"
        }
      ],
      "acceptance": [
        "每条事实注明资料 ID 或读取出处。",
        "能解释一个反例如何影响本次需求。"
      ],
      "rubricIds": [
        "problem",
        "research"
      ],
      "caseIds": [
        "notice-conflict"
      ],
      "lessonIds": [
        "evidence-and-context"
      ],
      "next": "比较入口、引导和工具方案，安排有限资源。"
    },
    {
      "id": "day-3",
      "day": 3,
      "title": "确定方案与迭代优先级",
      "duration": 90,
      "background": "研发两天、设计一天，团队需要选择可以实施的重点。",
      "objective": "交付可实施需求，并检验候选工具流程。",
      "inputs": [
        "问题简报与研究",
        "资源和资料维护约束",
        "现有方案与工具"
      ],
      "actions": [
        "比较任务入口、清单引导和工具流程的价值、投入与依赖。",
        "与研发、设计或业务讨论取舍，决定本轮方案。",
        "写正常、异常和验收条件，排列优先级与依赖。",
        "保存候选配置并运行，核对工具与清单。"
      ],
      "deliverables": [
        "需求与取舍",
        "候选任务记录",
        "优先级与依赖待办"
      ],
      "documentKey": "prd",
      "requiredDocKeys": [
        "brief",
        "research",
        "prd"
      ],
      "dependsOnDays": [
        1,
        2
      ],
      "evidenceRequirements": [
        {
          "type": "document",
          "key": "prd",
          "purpose": "正常与异常流程及验收条件"
        },
        {
          "type": "agent-run",
          "mode": "candidate",
          "purpose": "关联 configVersion 和真实工具 trace"
        },
        {
          "type": "agent-config",
          "purpose": "服务端保存并实际被运行使用的配置"
        },
        {
          "type": "role-message",
          "role": "developer",
          "purpose": "讨论实现约束及取舍"
        }
      ],
      "acceptance": [
        "候选运行确实执行工具，结果可对应来源。",
        "没有读取或生成失败后仍宣称完成的步骤。"
      ],
      "rubricIds": [
        "agent",
        "delivery"
      ],
      "caseIds": [
        "tool-recovery"
      ],
      "lessonIds": [
        "tool-contract"
      ],
      "next": "用固定样本核对质量，准备采用验证。",
      "requiredDecisions": [
        "priority",
        "rationale"
      ],
      "requireBoard": true
    },
    {
      "id": "day-4",
      "day": 4,
      "title": "评估与修订",
      "duration": 90,
      "background": "工具结果变好，还需要检查学生是否理解入口并完成任务。",
      "objective": "完成质量评估、修订和采用验证计划。",
      "inputs": [
        "候选方案与需求",
        "固定样本及判据",
        "两种方案任务记录"
      ],
      "actions": [
        "用正常公告、对象不明、明确更新、时区缺失和原文不可读五类固定样本，按相同输入比较现有与候选方案。",
        "逐项保存配对运行、配置版本与核查依据；执行完成、学生核查通过和任务阻塞分别记录。",
        "定位首次偏离，按同事反馈修改配置或需求，再用原样本复测。",
        "编写入口采用验证计划，说明人群、完成条件、分母、期限与负责人。"
      ],
      "deliverables": [
        "评估与修订",
        "方案比较表",
        "采用验证计划"
      ],
      "documentKey": "review",
      "requiredDocKeys": [
        "brief",
        "research",
        "prd",
        "review"
      ],
      "dependsOnDays": [
        1,
        2,
        3
      ],
      "evidenceRequirements": [
        {
          "type": "document",
          "key": "review",
          "purpose": "输入、判据、分母、运行 ID、失败及复测"
        },
        {
          "type": "agent-run",
          "mode": "baseline",
          "purpose": "按样本逐条对应基线记录"
        },
        {
          "type": "agent-run",
          "mode": "candidate",
          "purpose": "相同输入和资料下的候选记录"
        }
      ],
      "acceptance": [
        "五类样本均能回到对应输入、来源、配置及两种方案的实际记录核对；缺项明确保留。",
        "未运行、执行失败、待核查不能当作核查通过；原文故障需正确报告未核验并交接阻塞事项。",
        "修改对应失败原因并有复测记录；采用验证区分点击、启动、完成及各自分母。"
      ],
      "rubricIds": [
        "evaluation",
        "agent"
      ],
      "caseIds": [
        "release-evidence"
      ],
      "lessonIds": [
        "evaluation-and-decision"
      ],
      "next": "结合结果、资源和剩余问题形成交接。",
      "evaluationCaseIds": [
        "normal",
        "audience",
        "update",
        "timezone",
        "unreadable"
      ]
    },
    {
      "id": "day-5",
      "day": 5,
      "title": "完成跨部门交接与产品复盘",
      "duration": 90,
      "background": "团队需要知道交付如何回应用户价值、谁继续核验剩余工作。",
      "objective": "完成可接手作品和有依据的交付建议。",
      "inputs": [
        "前四天文档与评估",
        "资源和未解问题",
        "采用验证计划"
      ],
      "actions": [
        "与负责人或业务讨论范围、维护和支持。",
        "按证据选择暂缓、限定验证或满足条件后发布。",
        "安排责任、回退和下一轮指标核对。",
        "整理作品，解释两次判断变化。"
      ],
      "deliverables": [
        "交接与复盘",
        "发布建议及理由",
        "作品证据索引"
      ],
      "documentKey": "retro",
      "requiredDocKeys": [
        "brief",
        "research",
        "prd",
        "review",
        "retro"
      ],
      "dependsOnDays": [
        1,
        2,
        3,
        4
      ],
      "evidenceRequirements": [
        {
          "type": "document",
          "key": "retro",
          "purpose": "决策、交接、回退及改进"
        },
        {
          "type": "submission",
          "purpose": "前四天已通过服务端完成事实校验的提交"
        },
        {
          "type": "agent-run",
          "purpose": "最新配置对应的证据，不沿用过时报告"
        },
        {
          "type": "role-message",
          "role": "business",
          "purpose": "核对支持、维护及发布安排"
        }
      ],
      "acceptance": [
        "发布建议与可核验结果、限制和剩余工作相符。",
        "能说明至少两次修订为什么改变，以及依据哪条证据。"
      ],
      "rubricIds": [
        "delivery",
        "reflection",
        "evaluation"
      ],
      "caseIds": [
        "campus-main"
      ],
      "lessonIds": [],
      "next": "完成后测，查看反馈并修订作品说明。",
      "requiredDecisions": [
        "release",
        "rationale"
      ]
    }
  ],
  "caseIds": [
    "campus-main",
    "notice-conflict",
    "tool-recovery",
    "release-evidence"
  ],
  "documentTemplates": Object.entries(DOCUMENT_TEMPLATES).map(([key, {title, outline}]) => ({key, title, outline, fields: outline.split('\n').map(line => line.replace(/：$/, ''))})),
  "evaluationBlueprint": EVALUATION_CASES,
  "tools": [
    {
      "id": "search_knowledge",
      "purpose": "检索获授权教学校园知识库中的候选资料。",
      "check": "命中后仍需核对原文及适用性。",
      "schemaAuthority": "platform/tools.mjs"
    },
    {
      "id": "read_notice",
      "purpose": "读取检索得到的通知原文及来源信息。",
      "check": "使用实际返回的资料 ID；失败不能转成已核实。",
      "schemaAuthority": "platform/tools.mjs"
    },
    {
      "id": "build_checklist",
      "purpose": "依据已核对的内容生成准备任务清单。",
      "check": "未知项显式保留；不能冒充外部日历写入或报名提交。",
      "schemaAuthority": "platform/tools.mjs"
    }
  ],
  "runtimeContract": {
    "statusEndpoint": "/api/platform/status",
    "runEndpoint": "/api/platform/agent/run",
    "requiredStatus": [
      "modelConfigured",
      "storageConfigured"
    ],
    "model": "服务端配置的 DeepSeek 模型",
    "traceVisibility": "模型公开输出、工具名、参数及结果摘要；不要求隐藏思维链",
    "verification": "pending-integration",
    "executionEvidence": "由 API 持久化 run.id、mode、input、output、trace、configVersion、status、createdAt；客户端不自造。"
  },
  "evidencePolicy": {
    "owner": "server-user-id",
    "requiredBinding": [
      "courseId",
      "artifact-or-run-id",
      "version-or-configVersion",
      "createdAt",
      "origin"
    ],
    "acceptedRunOrigins": [
      "server-agent-run"
    ],
    "invalidAsRunProof": [
      "教学示范文本",
      "自填日志",
      "规则回复",
      "截图中的完成声明"
    ],
    "staleRule": "上游文档或配置变更后，对应下游提交与报告需重新核验；保留旧记录并标过时。",
    "privacy": "脱敏保存；不收集校园账号密码、验证码或完整敏感证件。"
  },
  "assessmentPolicy": {
    "concept": {
      "forms": [
        "A",
        "B"
      ],
      "parallelBlueprint": "每卷六题，按相同六维命题，四选一，每题1分；题干及选项不同，正确选项位置保留旧答案键。对应题使用相同预测难度和预计时间。",
      "scoreAuthority": "API",
      "answersPublic": true,
      "examSecurityClaim": false,
      "calibrationStatus": "未经样本等值或信度校准",
      "interpretation": "前后差异用于学习讨论，不能据此判断教学因果效果或职业能力。"
    },
    "portfolio": {
      "dimensions": 6,
      "scale": "0–4",
      "missingScore": null,
      "provisional": true,
      "humanReviewRequired": true,
      "noAggregateBeforeEvidenceComplete": true,
      "modelRole": "提取和建议，不能补造证据或给招聘结论。",
      "reviewProcess": [
        "核对证据归属、版本、真实性和可读取性。",
        "按六维锚点评价；缺证据保留 null，已具证据但表现不足可评0。",
        "记录分数、证据 ID、理由、改进、复核人和时间。",
        "存在争议时由另一授权教师复核；学习者可补证和申请复核。"
      ]
    },
    "completion": {
      "authority": "API",
      "meaning": "完成事实及证据门槛",
      "separateFromCompetency": true
    },
    "transfer": {
      "taskId": "community-tool-pickup-v13",
      "optional": true,
      "type": "open-response",
      "feedbackMeaning": "新场景自检仅给规则性证据完整度提示；不计入前后测，不提供职业适合性或能力量表得分。",
      "submissionEndpoint": "POST /courses/ai-pm/transfer",
      "storagePath": "enrollment.state.transfer",
      "implementationOwner": "主代理负责提交、存储与更新回看；本目录仅提供内容。"
    }
  },
  "legacy": {
    "href": "/apprentice.html",
    "sourceVersion": "v11",
    "label": "v11 历史教学体验",
    "importOrigin": "legacy-simulation",
    "countsTowardCompletion": false,
    "importRequiresUserConfirmation": true
  },
  "sources": [
    {
      "id": "book-1",
      "publisher": "李博杰",
      "title": "《深入理解 AI Agent》第1章 · AI Agent 入门",
      "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter1.md",
      "accessedAt": "2026-10-11",
      "kind": "primary-book",
      "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
      "verificationStatus": "inherited-not-rechecked",
      "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
    },
    {
      "id": "book-2",
      "publisher": "李博杰",
      "title": "《深入理解 AI Agent》第2章 · 上下文工程",
      "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter2.md",
      "accessedAt": "2026-10-11",
      "kind": "primary-book",
      "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
      "verificationStatus": "inherited-not-rechecked",
      "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
    },
    {
      "id": "book-3",
      "publisher": "李博杰",
      "title": "《深入理解 AI Agent》第3章 · 用户记忆和知识库",
      "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter3.md",
      "accessedAt": "2026-10-11",
      "kind": "primary-book",
      "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
      "verificationStatus": "inherited-not-rechecked",
      "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
    },
    {
      "id": "book-4",
      "publisher": "李博杰",
      "title": "《深入理解 AI Agent》第4章 · 工具",
      "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter4.md",
      "accessedAt": "2026-10-11",
      "kind": "primary-book",
      "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
      "verificationStatus": "inherited-not-rechecked",
      "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
    },
    {
      "id": "book-7",
      "publisher": "李博杰",
      "title": "《深入理解 AI Agent》第7章 · 评估",
      "url": "https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter7.md",
      "accessedAt": "2026-10-11",
      "kind": "primary-book",
      "revision": "dbc046eb896ac4e39aa19c7774c8bf49583b89a6",
      "verificationStatus": "inherited-not-rechecked",
      "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
    },
    {
      "id": "forage-tasks",
      "publisher": "Forage",
      "title": "HPE Software Engineering Job Simulation",
      "url": "https://www.theforage.com/simulations/hewlett-packard-enterprise/software-engineering-pcij",
      "accessedAt": "2026-10-11",
      "kind": "official-program",
      "verificationStatus": "inherited-not-rechecked",
      "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
    },
    {
      "id": "forage-reference",
      "publisher": "Forage",
      "title": "Crack the Career Code With Forage Job Simulations",
      "url": "https://www.theforage.com/blog/basics/ways-to-leverage-forage",
      "accessedAt": "2026-10-11",
      "kind": "official-guidance",
      "verificationStatus": "inherited-not-rechecked",
      "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
    },
    {
      "id": "ibm-toolkit",
      "publisher": "IBM SkillsBuild",
      "title": "Career Readiness Teacher Toolkit",
      "url": "https://skillsbuild.org/career-readiness-teacher-toolkit.pdf",
      "accessedAt": "2026-10-11",
      "kind": "official-teacher-resource",
      "location": "PDF 第3–8页及第33页（按阅读器页序）",
      "verificationStatus": "inherited-not-rechecked",
      "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
    },
    {
      "id": "ibm-university",
      "publisher": "IBM SkillsBuild",
      "title": "IBM SkillsBuild for University Students",
      "url": "https://skillsbuild.org/university/students",
      "accessedAt": "2026-10-11",
      "kind": "official-program",
      "verificationStatus": "inherited-not-rechecked",
      "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
    },
    {
      "id": "forage-marketing",
      "publisher": "Forage",
      "title": "Pearson Marketing Explorer",
      "url": "https://www.theforage.com/simulations/pearson/marketing-oxce",
      "accessedAt": "2026-10-11",
      "kind": "official-program",
      "verificationStatus": "inherited-not-rechecked",
      "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
    },
    {
      "id": "forage-project",
      "publisher": "Forage",
      "title": "What Is Project Management?",
      "url": "https://www.theforage.com/blog/careers/project-management",
      "accessedAt": "2026-10-11",
      "kind": "official-career-guidance",
      "verificationStatus": "inherited-not-rechecked",
      "usageScope": "既有方法或教学形式参考；本轮未重核原文，不作为企业事实、试题授权或专业审核证据。"
    }
  ],
  "dataNotice": {
    "title": "项目资料说明",
    "body": "校园助手团队、同事与用户角色、校园资料和试用数据均为教学情境。实验室的模型输出与工具记录由实际运行产生，用于检查本次作品。项目资料不是合作企业材料或线上成效。",
    "showOnce": "项目概览"
  },
  "businessContext": {
    "stage": "已开放试用，改进首次任务体验",
    "currentExperience": "首页只有聊天框和简短欢迎语，缺少高频任务示例；部分输出要求用户自行核对。",
    "userValue": "学生能判断助手是否适合自己的任务，快速找到有效资料，拿到能行动的准备清单。",
    "teamGoal": "下一轮希望首次任务完成率由36%提高到50%；这是待验证的教学目标。",
    "adoptionQuestions": [
      "学生是否理解可以做什么？",
      "选择任务后是否知道提供什么？",
      "结果能否支持下一步行动？",
      "完成后是否愿意再次使用？"
    ],
    "alternatives": [
      {
        "id": "task-entry",
        "title": "高频任务入口",
        "value": "帮助学生识别可用能力",
        "hypothesis": "减少进入页面后的犹豫",
        "cost": "设计1天、研发0.5天",
        "dependency": "确认高频任务与文案"
      },
      {
        "id": "guided-checklist",
        "title": "清单式任务引导",
        "value": "帮助学生补齐对象和材料信息",
        "hypothesis": "减少启动后的缺信息",
        "cost": "设计0.5天、研发1天",
        "dependency": "明确必需信息及异常状态"
      },
      {
        "id": "tool-quality",
        "title": "检索与核对流程",
        "value": "提高结果可信度和可核对性",
        "hypothesis": "减少任务结果错误",
        "cost": "研发1.5天、业务0.5天",
        "dependency": "资料对象与版本可读取"
      }
    ],
    "selectionRule": "比较用户损失、影响环节、证据、投入和依赖；组合方案也要满足本轮资源。"
  },
  "businessMetrics": {
    "id": "trial-week-1",
    "origin": "authored-simulation",
    "period": "教学试用第1周",
    "unit": "去重学生数，每人取首个会话",
    "cohortSize": 200,
    "funnel": [
      {
        "id": "arrival",
        "title": "进入首页",
        "count": 200,
        "denominatorId": "arrival",
        "rate": 1
      },
      {
        "id": "task-start",
        "title": "开始首次任务",
        "count": 120,
        "denominatorId": "arrival",
        "rate": 0.6
      },
      {
        "id": "first-task-complete",
        "title": "完成首次任务",
        "count": 72,
        "denominatorId": "arrival",
        "rate": 0.36
      },
      {
        "id": "verified-result",
        "title": "完成且带来源",
        "count": 54,
        "denominatorId": "first-task-complete",
        "rate": 0.75
      }
    ],
    "definitions": {
      "arrival": "首次进入首页的去重学生。",
      "task-start": "选择任务并发送所需信息。",
      "first-task-complete": "得到可执行清单并确认关键准备项，主指标分母为进入首页人数。",
      "verified-result": "完成任务且关键要求附有来源；沿用既有标识，质量是否通过由独立原文核查记录判定。",
      "sourced": "完成且带来源的学生数；完成者中带来源比例为 sourced÷completed，来源附带情况需与质量核查分别记录。"
    },
    "secondary": [
      {
        "id": "completion-among-starters",
        "title": "启动后的完成率",
        "numerator": 72,
        "denominator": 120,
        "rate": 0.6
      },
      {
        "id": "verified-among-arrivals",
        "title": "首次访问中完成且带来源比例",
        "numerator": 54,
        "denominator": 200,
        "rate": 0.27
      },
      {
        "id": "seven-day-return",
        "title": "七天内再次使用",
        "numerator": 40,
        "denominator": 200,
        "rate": 0.2
      },
      {
        "id": "source-coverage",
        "title": "启动者中完成且带来源比例",
        "numerator": 54,
        "denominator": 120,
        "rate": 0.45
      },
      {
        "id": "source-among-completers",
        "title": "完成者中带来源比例",
        "numerator": 54,
        "denominator": 72,
        "rate": 0.75
      }
    ],
    "feedback": {
      "respondents": 80,
      "unclearCapabilities": 48,
      "rate": 0.6,
      "selection": "自愿反馈，可能有选择偏差；反馈人数不作漏斗分母。"
    },
    "target": {
      "id": "first-task-complete",
      "rate": 0.5,
      "kind": "proposed-target"
    },
    "inferenceRule": "漏斗描述流失位置，反馈提示研究方向；尚未确定原因。任务质量和采用数据分别报告。",
    "groups": [
      {
        "id": "WS-F01",
        "cohort": "本科新生",
        "channel": "首页",
        "visits": 60,
        "asked": 27,
        "completed": 12,
        "sourced": 8
      },
      {
        "id": "WS-F02",
        "cohort": "本科新生",
        "channel": "通知入口",
        "visits": 40,
        "asked": 30,
        "completed": 24,
        "sourced": 18
      },
      {
        "id": "WS-F03",
        "cohort": "研究生新生",
        "channel": "首页",
        "visits": 35,
        "asked": 18,
        "completed": 9,
        "sourced": 7
      },
      {
        "id": "WS-F04",
        "cohort": "研究生新生",
        "channel": "通知入口",
        "visits": 25,
        "asked": 20,
        "completed": 15,
        "sourced": 12
      },
      {
        "id": "WS-F05",
        "cohort": "在校学生",
        "channel": "首页",
        "visits": 25,
        "asked": 12,
        "completed": 5,
        "sourced": 4
      },
      {
        "id": "WS-F06",
        "cohort": "在校学生",
        "channel": "通知入口",
        "visits": 15,
        "asked": 13,
        "completed": 7,
        "sourced": 5
      }
    ],
    "stageOrder": [
      "visits",
      "asked",
      "completed",
      "sourced"
    ]
  },
  "feedbackMaterials": [
    {
      "id": "feedback-1",
      "label": "试用反馈 01",
      "text": "我看到聊天框，但不知道能不能帮我找本院的申请通知。",
      "theme": "入口理解"
    },
    {
      "id": "feedback-2",
      "label": "试用反馈 02",
      "text": "材料整理出来了，不过截止时间还得自己核一下。",
      "theme": "结果可信度"
    },
    {
      "id": "feedback-3",
      "label": "试用反馈 03",
      "text": "我知道要查什么，直接输入就能开始，不太需要首页推荐。",
      "theme": "反例"
    }
  ],
  "teamConstraints": [
    {
      "role": "manager",
      "constraint": "一周内交付范围清楚的改进，优先首次任务完成。"
    },
    {
      "role": "developer",
      "constraint": "研发2个工作日，沿用三项工具。"
    },
    {
      "role": "designer",
      "constraint": "设计1个工作日，覆盖手机关键状态。"
    },
    {
      "role": "business",
      "constraint": "业务1个工作日，通知每周维护，临时更新需明确责任。"
    },
    {
      "role": "operations",
      "constraint": "运营1个工作日，准备能力说明与反馈观察。"
    }
  ],
  "technicalConstraints": [
    "仅使用服务端授权的脱敏教学校园资料。",
    "只开放 search_knowledge、read_notice、build_checklist；清单生成不等于写入日历或替用户报名。",
    "baseline 固定无工具，candidate 使用本人服务端已保存配置。",
    "最多4次模型调用、8次工具调用、总超时60秒，实际错误原样记录。",
    "缺模型或存储服务时保留草稿，不能用规则回复替代真实 Agent 证据。"
  ],
  "brief": "校园助手已经开放试用，首页主要为聊天框，本轮改善新用户的首次任务体验。教学试用第1周200人进入、120人启动、72人完成、54人完成且带来源；首次任务完成率72/200=36%，完成者中带来源比例54/72=75%，启动者中完成且带来源比例54/120=45%，首次访问中完成且带来源比例54/200=27%。质量通过率来自另行原文核查；50%首次任务完成率是待验证目标。本轮研发2天、设计1天、业务与运营各1天，比较任务入口、清单引导和工具流程。",
  "sourceType": "fictional-training",
  "sourceLevel": "D",
  "provenance": {
    "facts": [],
    "adaptations": [
      "借鉴公开方法设计任务分析、资料核对、异常恢复和交付工作；没有对应真实企业事件。"
    ],
    "fiction": [
      "校园助手团队、产品经营情境、同事与教学用户身份",
      "200/120/72/54等试用业务数据、反馈文字及50%目标",
      "校园资料、开发资源、任务原型与故事中的发布决定"
    ],
    "methodSourceIds": [
      "book-1",
      "book-2",
      "book-3",
      "book-4",
      "book-7",
      "forage-tasks",
      "forage-reference",
      "ibm-toolkit",
      "ibm-university"
    ],
    "methodSourceScope": "方法与教学形式参考，非案例事实来源。",
    "runtimeEvidenceOrigin": "server-agent-run"
  },
  "updatedAt": "2026-10-13"
});

// Read-only public research must use a dedicated renderer without a training CTA.
export const PUBLIC_CASE_STUDIES = freeze([
  {
    "id": "shopify-sidekick-public-study",
    "version": "2026-10-11.2",
    "updatedAt": "2026-10-11",
    "title": "Shopify Sidekick：商户怎样复核助手提出的订单修改",
    "company": "Shopify（公开产品研究）",
    "description": "阅读官方公开说明，研究商户如何检查助手提出的修改。该内容是原创案例研究介绍，连续实训尚未建设。",
    "sourceType": "enterprise-public-research",
    "sourceLevel": "B",
    "sourceLabel": "基于企业公开资料的原创案例研究",
    "simulated": true,
    "simulationScope": "公开事实之外的教学问题、资源和练习假设均为平台原创。",
    "trainingStatus": "research-introduction",
    "fullTrainingAvailable": false,
    "canStartTraining": false,
    "entry": null,
    "courseId": null,
    "realEmployerPartnership": false,
    "expectedArtifacts": [
      "事实与练习假设对照表",
      "订单修改复核流程草图"
    ],
    "sources": [
      {
        "id": "shopify-sidekick-overview",
        "publisher": "Shopify Help Center",
        "title": "Sidekick",
        "url": "https://help.shopify.com/en/manual/ai-powered-tools/sidekick",
        "accessedAt": "2026-10-11",
        "kind": "official-product-documentation",
        "verificationStatus": "verified-primary",
        "retrievalMethod": "web-open; legacy path redirects to canonical URL",
        "location": "Sidekick 概述首段",
        "usageScope": "用于概括公开产品定位，未取得企业合作或品牌素材授权。"
      },
      {
        "id": "shopify-sidekick-guidance",
        "publisher": "Shopify Help Center",
        "title": "Getting help and guidance from Sidekick",
        "url": "https://help.shopify.com/en/manual/ai-powered-tools/sidekick/help-and-guidance",
        "accessedAt": "2026-10-11",
        "kind": "official-product-documentation",
        "verificationStatus": "verified-primary",
        "retrievalMethod": "web-click from official Sidekick overview",
        "location": "Editing orders with Sidekick; Creating and editing draft orders with Sidekick",
        "usageScope": "只概括公开复核与确认机制；练习任务和约束独立编写。"
      }
    ],
    "provenance": {
      "facts": [
        {
          "id": "sidekick-fact-1",
          "label": "公开事实",
          "claim": "Sidekick 是 Shopify 商户后台内的 AI 商务助手，可根据店铺上下文处理自然语言任务。",
          "sourceIds": [
            "shopify-sidekick-overview"
          ]
        },
        {
          "id": "sidekick-fact-2",
          "label": "公开事实",
          "claim": "修改现有订单时，Sidekick 先提出变更，商户复核并点击更新后才修改订单。",
          "sourceIds": [
            "shopify-sidekick-guidance"
          ]
        },
        {
          "id": "sidekick-fact-3",
          "label": "公开事实",
          "claim": "创建或修改草稿订单时，商户复核并保存后才存下草稿。",
          "sourceIds": [
            "shopify-sidekick-guidance"
          ]
        }
      ],
      "adaptations": [
        {
          "id": "sidekick-adaptation-1",
          "label": "合理改编",
          "description": "从公开的提出修改、复核、确认流程抽取产品设计问题；练习材料和观察标准为本平台原创。"
        }
      ],
      "fiction": [
        {
          "id": "sidekick-fiction-1",
          "label": "虚构练习假设",
          "description": "假设一个小店团队要设计订单修改预览：只练习数量与运费修改，信息不足时先提问；两天制作原型、三位同学试读。这些资源、参与者和需求不是 Shopify 实际情况。"
        }
      ]
    },
    "readingQuestion": "数量或运费还不明确时，预览应如何呈现待确认信息，商户需要检查哪些项目才能确认修改？",
    "practiceHypothesis": "只设计纸面流程与复核清单，原型不连接商户后台，不执行订单修改。",
    "introductionSections": [
      {
        "label": "事实研究",
        "text": "查看公开事实及其官方来源，记录产品定位与复核机制。"
      },
      {
        "label": "原创练习",
        "text": "在虚构的小店约束下，画出提出修改、补问、预览、确认和异常反馈流程。"
      },
      {
        "label": "建设状态",
        "text": "当前只有案例介绍和讨论任务；没有五天实训、企业数据、作品评分或启动入口。"
      }
    ],
    "review": {
      "status": "ai-content-initial-review",
      "humanReviewStatus": "pending",
      "humanReviewers": [],
      "reviewedAt": "2026-10-11",
      "method": "AI 逐项核对答案、选项适用条件、岗位映射和来源；尚无两位真实专家签审。"
    }
  }
]);
