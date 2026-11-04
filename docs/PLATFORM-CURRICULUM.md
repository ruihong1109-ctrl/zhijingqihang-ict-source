# 职场前传：课程与教育设计

版本：2026-10-11.1。教学数据模块为 `dist/platform-catalog.js`，接口以本文件和 `docs/PLATFORM-CONTRACT.md` 为准。

本版提供六类、十八个岗位的探索资料。只有 `ai-pm` 为 active，配齐六个学习阶段、四篇原创微课、五天连续项目、前后测和六维作品评价。其余课程标为 development 或 planned，尚不可入学。active 指教学内容可用；服务、持久化及正式发布由主代理按实施契约核验。

## 1. 产品背景与学习目标

校园助手已经开放试用，帮助大学生检索校园资料、核对截止时间并生成准备清单。现有首页主要是聊天框，缺少具体任务示例。部分学生不知道助手能完成什么；开始任务之后，也可能因为信息不足、结果不便核对或下一步不清楚而退出。

学习者担任校园助手团队的 AI 产品经理。项目问题是首次任务完成率偏低。学习者需要把业务数据和任务观察连接，比较高频任务入口、清单式引导与工具流程，在资源约束下决定本轮范围，再用实际任务检验方案，安排采用验证和交接。

课程目标包括用户价值与采用分析、需求取舍、Agent 产品设计、评估改进和跨部门协作。工具校验是完成任务的一部分；课程评价同时检查为什么选择这个问题、方案怎样帮助用户、团队能否实施，以及怎样验证采用。

### 项目资料统一说明

校园助手团队、同事与用户角色、校园资料和试用数据均为教学情境。实验室的模型输出与工具记录由实际运行产生，用于检查本次作品。项目资料不是合作企业材料或线上成效。

前端在项目概览展示 `PROJECT_BRIEF.dataNotice` 一次，后续可从资料说明入口查阅。正文围绕工作目标与操作；技术字段、证据规则和服务状态放在展开信息或出现问题的位置。

### 统一业务口径

数据唯一来源为 `PROJECT_BRIEF.businessMetrics`。统计窗口为教学试用第1周，单位为去重学生，每人取首次会话。分组明细与当前工作台 `WS-F01` 至 `WS-F06` 的数值一致。

| 事件或指标 | 分子 / 分母 | 结果 | 含义 |
| --- | --- | --- | --- |
| 进入首页 | 200人 | 200 | 首次访问队列 |
| 任务启动率 | 120 / 200 | 60% | 选择任务并发送必要信息 |
| 首次任务完成率 | 72 / 200 | 36% | 获得可执行清单并确认关键准备项；本次主指标 |
| 启动后的完成率 | 72 / 120 | 60% | 检查启动后的障碍 |
| 来源覆盖率 | 54 / 120 | 45% | 已启动任务中完成且附来源的比例 |
| 完成者中带来源比例 | 54 / 72 | 75% | 完成任务的子集 |
| 全体首次访问中完成且带来源 | 54 / 200 | 27% | 全队列视角 |
| 七天内再次使用 | 40 / 200 | 20% | 独立的返回指标，不作为漏斗下一层 |

“带来源”表示结果附有出处；事实是否正确另行核对。数据逐层满足 `visits ≥ asked ≥ completed ≥ sourced`。不能将顺序写成“提问→获得来源→完成”，因为本资料的带来源人数小于完成人数。

80份自愿反馈中，48份提到不清楚产品能力，占反馈者60%。这份反馈提示研究方向，分母是80份反馈，不是200名首次访问者。分组比较先合计分子和分母，不平均各组百分比。首页与通知入口的用户组成不同，渠道差异需要结合任务观察解释。

团队提出下一轮首次任务完成率50%的目标。目录将其记录为 `proposed-target`。工具样本的通过情况和这个采用目标分别报告，后续需要观察或对照验证。

### 团队约束与可比较方案

本轮研发2个工作日、设计1个工作日，业务和运营各1个工作日。校园资料按周维护，临时变更需约定责任；设计需覆盖手机关键状态。学习者可以组合方案，但必须核对资源和依赖。

| 方案 | 主要价值 | 假设 | 教学投入估计 | 依赖 |
| --- | --- | --- | --- | --- |
| 高频任务入口 | 帮助学生识别可用能力 | 减少首页犹豫 | 设计1天、研发0.5天 | 高频任务和文案已有依据 |
| 清单式任务引导 | 补齐对象、材料和结果要求 | 减少启动后的信息缺口 | 设计0.5天、研发1天 | 必要信息与异常状态明确 |
| 检索与核对流程 | 提高结果可核对性 | 减少任务结果错误 | 研发1.5天、业务0.5天 | 资料对象及版本可读取 |

这些投入用于教学取舍练习。需求评审应讨论用户损失、证据、影响环节、投入和依赖，不能直接套用一个固定优先级答案。

## 2. 一手来源及设计依据

原书正文通过 GitHub 读取，并以提交 `dbc046eb896ac4e39aa19c7774c8bf49583b89a6` 固定版本；读取日期为2026-10-11。下表区分来源呈现的方法与本平台采用的教学设计。微课文字、校园案例、题目、指标和评分锚点均由本平台原创编写。

| 来源 | 已查阅的内容 | 本平台的设计采用 |
| --- | --- | --- |
| [李博杰：第1章《AI Agent 入门》](https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter1.md) | 模型、上下文与工具；行动和观察循环；运行约束、验证与纠正 | 学习者将产品任务映射到工具流程，并检查实际行动与结果 |
| [第2章《上下文工程》](https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter2.md) | 上下文的组成、工具定义及外部资料处理 | 把对象、时间、资料和已知缺口组织为任务上下文，参数细节在技术说明呈现 |
| [第3章《用户记忆和知识库》](https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter3.md) | 检索与生成、知识组织与更新 | 让学习者核对原文、版本和适用性，再组织准备清单 |
| [第4章《工具》](https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter4.md) | 使用条件、参数和返回说明，执行限制与结果验证 | 需求同时说明正常流程、异常恢复和用户反馈 |
| [第7章《评估》](https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter7.md) | 固定评估任务、明确判据、重复表现、评分量表、失败归因和可观测性 | 采用同条件任务比较，保留失败和复测；开放作品按六维审阅并人工复核 |
| [Forage：HPE Software Engineering](https://www.theforage.com/simulations/hewlett-packard-enterprise/software-engineering-pcij) | 工作任务、辅助材料、自主节奏及任务后的示范答案 | 每天明确背景、输入、操作、产出与下一步；示范用于比较和修订 |
| [Forage 官方使用与经历说明](https://www.theforage.com/blog/basics/ways-to-leverage-forage) | 职业探索与项目经历的表述 | 学习记录注明项目性质，作品说明使用本人完成的材料 |
| [IBM SkillsBuild：Career Readiness Teacher Toolkit](https://skillsbuild.org/career-readiness-teacher-toolkit.pdf) | 学习目标、活动、学生材料、职业路径探索和信息访谈；原工具包主要面向9–12年级 | 将“了解岗位→活动→产出→反思”的结构改编为大学生项目；不称该工具包为本课程官方认证 |
| [IBM SkillsBuild：University Students](https://skillsbuild.org/university/students) | 灵活学习、职业相关能力与作品材料 | 学习中心分别记录课程进度、测验理解和作品反馈 |
| [Forage：Pearson Marketing Explorer](https://www.theforage.com/simulations/pearson/marketing-oxce) | 内容、绩效数据、客户洞察及营销技术的不同角色任务 | 职业介绍覆盖营销分析与内容工作，避免把营销缩小为写文案 |
| [Forage：Project Management](https://www.theforage.com/blog/careers/project-management) | 项目价值、范围、成本、时间及协调角色 | 项目岗位介绍和实训评审涉及依赖、资源、变化与交接 |

研究范围为上述公开正文和官方页面，未进入付费或需登录的任务内容。GitHub 原始 Markdown 用于补充读取正文；IBM 旧目录链接重定向后采用当前大学生页及官方 PDF。一次 IBM 页面直取返回403，因此相关设计依据来自已成功读取的官方 PDF 和网页，未把直取限制解释为网站不可用。

Forage 和 IBM 是公开教学方法的参考来源。本平台未建立与它们或其项目企业的合作，也不发行它们的凭证。原书用于解释 Agent 工程方法，校园产品教学和评分设计是本平台对方法的改编。

## 3. 职业探索目录

岗位介绍包括职责、能力和成长路径。它们是平台编写的学习画像，路径描述能力承担的变化，不承诺年限、晋升或招聘资格。已有岗位与课程 ID 保留；分组扩展为以下六类。

| 类别 | 岗位与稳定 ID | 课程状态 |
| --- | --- | --- |
| 产品与技术 | AI 产品经理 `ai-pm`；平台产品经理 `platform-pm`；体验设计师 `ux-designer`；Agent 应用工程师 `agent-engineer`；前端工程师 `frontend-engineer` | AI PM active；体验设计和 Agent 工程 development；其余 planned |
| 数据与研究 | 用户研究员 `user-researcher`；数据分析师 `data-analyst`；AI 评估分析师 `ai-evaluation-analyst` | 数据分析 development；其余 planned |
| 市场与运营 | 产品运营 `product-operations`；客户成功 `customer-success`；市场分析 `marketing-analyst`；品牌与内容营销 `brand-marketer` | planned |
| 财务与金融 | 财务分析 `financial-analyst`；金融业务分析 `banking-business-analyst` | planned |
| 人力与组织 | 招聘与人才发展 `talent-specialist` | planned |
| 项目与业务管理 | 业务分析 `business-analyst`；项目协调 `project-coordinator`；项目经理 `project-manager` | planned |

每个岗位均配置职责数组、能力数组和三层成长路径，前端按类别展示，再进入岗位详情。planned 和 development 可浏览介绍，入学入口为空，任务和微课均为空，时长写“待教学试运行后确定”。

## 4. 六个学习阶段

顺序与 `COURSES.find(c => c.id === 'ai-pm').phases` 一致。总计约740分钟，其中五天项目450分钟。五天表示连续的项目任务，不用设备日期强制锁定，允许保存、暂停和返工。

| 阶段 | ID / 分钟 | 学习内容 | 产出及反馈 |
| --- | --- | --- | --- |
| 1 认识岗位与产品 | `orientation` / 25 | 产品价值、试用漏斗、角色和资源 | 学习目标与需要核验的问题 |
| 2 学习前测 | `diagnostic` / 30 | 六个产品判断情境 | 前测 A 的概念理解记录 |
| 3 四篇微课 | `foundations` / 100 | 问题、资料、入口与工具、评估 | 四项理解检查与工作练习 |
| 4 针对练习 | `practice` / 75 | 入口取舍、来源冲突、判据 | 三项短练习及修订 |
| 5 连续项目 | `project` / 450 | 问题到方案、评估和交接 | 五份关联文档、任务与工具记录 |
| 6 后测与作品说明 | `reflection` / 60 | 新情境迁移与产品复盘 | 后测 B、作品说明、待复核反馈 |

课程提供示范、材料、提问和反馈。学习者负责填写自己的判断、运行方案及修订作品。带教通过指出证据和提出下一步问题提供支持。

## 5. 四篇原创微课

正文全部放在 `LESSONS.sections`，无需再抓取外部文章。每篇包含关键概念、可操作示范、动手步骤、工作应用和短练习。章节参考记录在各课 `sources`，示范不是原书例子的复制。

| 稳定 ID | 标题 / 分钟 | 工作应用 |
| --- | --- | --- |
| `problem-to-task` | 从试用漏斗定位首次任务问题 / 20 | 算清36%的分母，比较入口和执行问题，形成简报与优先级 |
| `evidence-and-context` | 把资料核对转成学生能行动的清单 / 25 | 核对对象、更新和时区，安排准备顺序，分析信任与采用 |
| `tool-contract` | 设计任务入口与有工具的完成流程 / 25 | 入口承诺连接工具，协调资源，形成需求和恢复流程 |
| `evaluation-and-decision` | 用任务质量与采用指标形成迭代判断 / 30 | 同条件比较任务结果，设计入口验证，形成交付及复盘 |

每课检查题使用有实际适用条件的备选方案，解释本题为什么优先选择其中一项，以及其他方案在什么条件下更适合。检查题用于复习；学习者仍需在工作练习和项目中说明自己的取舍。

## 6. 五天连续项目

五天沿用同一用户任务和产品。每一天的目录数据包括背景、目标、输入、操作、交付、完成证据和下一步，前端一次展示当天目标及必要材料。

| 天 | 核心问题 | 文档键 | 操作与交付 |
| --- | --- | --- | --- |
| 1 | 主要障碍在入口还是执行？ | `brief` | 算漏斗、回放任务、运行现有无工具基线，提出范围与指标 |
| 2 | 用户为什么开始、犹豫或放弃？ | `research` | 任务访谈、反馈与事实区分、来源核对、反例与采用分析 |
| 3 | 有限资源下先做什么？ | `prd` | 比较入口、引导和工具方案，与研发讨论，保存候选配置并运行，排列待办 |
| 4 | 任务是否更好，采用怎样验证？ | `review` | 固定样本、配对检查、归因复测，形成采用观察或对照计划 |
| 5 | 怎样交接并安排下一轮？ | `retro` | 与业务核对责任，提出范围、发布条件及回退，解释两次判断变化 |

第1天保存 `scope` 和 `rationale`；第3天保存 `priority` 和 `rationale`，至少一个带优先级的待办，并记录研发讨论；第5天保存 `release` 和 `rationale`，记录业务讨论。相应字段通过 `requiredDecisions`、`requireBoard` 及 `evidenceRequirements` 指定，交付文字保持面向学生的自然表述。

项目的三项工具是 `search_knowledge`、`read_notice` 和 `build_checklist`。具体参数以 `platform/tools.mjs` 的实际接口为准，目录描述使用目的和核对要求。baseline 固定无工具，candidate 使用已保存配置。清单工具生成准备结果，不执行外部报名或日历写入。

第4天至少覆盖正常资料、同名对象、通知更新、时区缺失和不可读取五类样本。先写输入和判据，再取得配对结果；未执行的样本留为未运行。作品还应包括采用验证：受众、首次任务事件、分母、观察期、失败原因收集及责任人。实际部署或用户测试的完成情况由主代理验收，课程目录只提出工作要求。

## 7. 为什么不能把选项或关键词命中当作职业能力

选择题主要观察学习者能否在给定材料和备选方案中识别合适的判断。工作还要求主动发现信息缺口、选择方法、生成可实施方案、协调不同意见、处理错误并修订。题目分数不能覆盖这些行为。

关键词命中只证明作品包含某个词。“用户价值”“RAG”或“评估”可以出现在没有依据的文档里；正确的工作也可以用其他表达完成。词语数量和篇幅都不能证明来源适用、优先级合理或任务真的执行。原书第7章将可确定验证的结果检查和需要评分量表的开放任务分开，并讨论评分偏差及失败归因，支持采用不同的证据检查方式。[原书第7章](https://github.com/bojieli/ai-agent-book/blob/dbc046eb896ac4e39aa19c7774c8bf49583b89a6/book/chapter7.md)

平台分别展示三类信息：课程完成事实、概念理解结果、作品六维反馈。保存文档或最低提交检查可作为流程门槛，不能给职业能力加分。前端不使用字数、关键词、按钮点击或阅读次数推算 Rubric 分数。

## 8. 前后测设计与解释

`DIAGNOSTIC` 为前测 A，`POSTTEST` 为后测 B；各六道四选一情境题，每题1分。两卷按同一能力蓝图出题，保留相同 `pairId` 便于教师比较，但情境、措辞与正确位置不同。每个选项都有合理使用条件，题目要求判断当前目标和信息下的优先动作。

| 维度 | 前测情境 | 后测平行情境 |
| --- | --- | --- |
| `problem` | 首页启动和完成均流失 | 推荐任务后填写退出 |
| `research` | 通知更新与群体差异 | 院系范围和时间条件不足 |
| `agent` | 缺身份导致清单参数错误 | 读取超时且需要原文依据 |
| `evaluation` | 输入与最佳结果筛选不同 | 两方案测试通知类型不同 |
| `delivery` | 剩余半天与错误完成状态 | 扩大试用、缺时区和入口未观察 |
| `reflection` | 解释入口方案变更 | 把方法迁移到申请资格 |

所有题目包含总解释和逐选项解释。解释说明选项的价值与适用条件，避免把错误项写成荒谬行为。微课检查题不复用这两卷题干。

答案字段公开，模块用于教学展示。API 独立接收题目 ID 与选项 ID、验证选项并保存前后测结果，客户端不提交总分。这不构成考试防作弊机制。两卷还未经过样本等值、信度或难度校准；前后变化用于学习讨论，不据此报告教学因果效果。六题中的单维一题也不能形成可靠的单维能力量表。

## 9. 六维 Rubric 与证据

每维使用0–4五级锚点。`null` 表示证据不足；0表示已有可读取证据，但表现未达到基本要求。二者必须区分。各维提供 `criteria`、`levels`、`evidenceTypes` 和必需的 `evidenceRequirements`。

| ID | 评价对象 | 必需证据 | 重点检查 |
| --- | --- | --- | --- |
| `problem` | 用户价值、问题与优先级 | 简报、baseline 记录 | 漏斗和分母、任务观察、范围与取舍 |
| `research` | 用户任务与采用分析 | 研究文档、资料引用 | 采用障碍、原文及对象、反例和缺口 |
| `agent` | 产品方案与 Agent 设计 | PRD、保存配置、candidate、工具记录 | 入口承诺、流程、异常、资源和结果 |
| `evaluation` | 产品评估与改进 | 评审文档、比较表、两种运行 | 同条件、失败及复测、采用验证 |
| `delivery` | 跨部门协作与交付 | PRD、复盘、讨论与决定 | 投入、依赖、责任、范围和回退 |
| `reflection` | 产品判断与学习迁移 | 复盘、修订前后记录 | 证据如何改变取舍、新条件需怎样核验 |

共同锚点为：0有证据但未形成可支持的工作；1部分成立、关键联系缺失；2形成完整基本工作；3比较、处理反例并修订；4解释复杂取舍、适用边界及迁移。各维的具体锚点以目录 `levels` 为准，不根据术语或篇幅匹配等级。

评分前检查证据归属、版本、有效性和可读取性。必需项缺失则该维为 null，返回缺项与补证动作；不要把其他维度或测验成绩搬来填空。所有维度证据齐全前不计算总分或排名，报告优先呈现维度、引用、理由与改进。

模型可以提取证据并提出评分建议。API 保存报告，标为 `provisional: true`、`pending-review`。授权教师需要回看原文和实际记录，按锚点复核，保存分数、引用、理由、复核人和时间。争议可由另一授权教师复核，学习者可补证。报告用于教学反馈，不给出招聘适任或雇佣结论。

上游作品、配置发生变化时，旧提交与报告保留并标过时，重新核验受影响的下游结果。历史 v11 导入不填补本课程运行或能力证据。

## 10. 前后端稳定数据接口

模块为无依赖 ES Module，只有以下八个命名导出，无默认导出、评分函数、浏览器副作用或网络请求。目录对象递归冻结；保存用户状态时复制需要的对象，不直接修改目录。

```js
import {
  CAREERS, COURSES, LESSONS, CASES,
  RUBRIC, DIAGNOSTIC, POSTTEST, PROJECT_BRIEF
} from './platform-catalog.js';

const course = COURSES.find(item => item.id === 'ai-pm');
const career = CAREERS.find(item => item.id === course.careerId);
const lessons = LESSONS.filter(item => item.courseId === course.id);
const task = course.tasks.find(item => item.day === activeDay);
const dimensions = new Map(RUBRIC.map(item => [item.id, item]));
```

### 必需字段

| 导出 | 类型与字段 |
| --- | --- |
| `CAREERS` | 数组：`{id, category, title, summary, responsibilities: string[], skills: string[], path: string[]}` |
| `COURSES` | 数组：`{id, careerId, title, status, description, audience, objectives: string[], duration: string, prerequisites: string[], tasks: Task[], assessment: object}` |
| `LESSONS` | 数组：`{id, courseId, title, duration: number, sections: [{title, body, example?}], check: {question, options: [{id,text}], answer, explanation}}`；数字时长单位为分钟 |
| `CASES` | 数组：`{id, title, company: string, simulated: true, description, courseId, sources: Source[]}` |
| `RUBRIC` | 数组：`{id, title, description, criteria: string[], evidenceTypes: string[]}` |
| `DIAGNOSTIC` / `POSTTEST` | 数组：`{id, dimension, question, options: [{id,text}], answer, explanation}` |
| `PROJECT_BRIEF` | 对象：`{id, courseId, version, title, company, simulated, product, challenge, dataNotice, businessContext, businessMetrics, teamConstraints, phases, days, documentTemplates, tools, runtimeContract, evidencePolicy, assessmentPolicy, legacy, sources, ...}` |

`Task` 包括 `id`、`day: 1..5`、`title`、`duration: 90`、`background`、`objective`、`inputs: string[]`、`actions: string[]`、`deliverables: string[]`、`documentKey`、`requiredDocKeys`、`dependsOnDays`、`evidenceRequirements`、`requiredDecisions?`、`requireBoard?`、`acceptance`、`lessonIds`、`caseIds`、`next`。

`Source` 为对象：`{id, publisher, title, url, accessedAt, kind, revision?, location?}`。不是 URL 字符串数组。正文为纯文本，换行按段落显示；渲染需按普通用户资料处理转义，不将 body 或 example 当成 HTML。

### 补充字段及状态

- `categoryId` 用于稳定分类：`product`、`data`、`operations`、`finance`、`organization`、`business`；类别中文名用于显示。
- `phases` 含六阶段及活动、产出、时长；`PROJECT_BRIEF.days` 与 active 课程 `tasks` 的数据一致，不要求对象引用相同。
- 每课增加 `summary`、`objectives`、`practice`、`sources`、`original: true`；检查题只在复习中使用。
- 每维增加 `levels: [{score, description}]`、`scale`、`evidenceRequirements`、`missingEvidencePolicy`、`humanReviewRequired`。证据类型为 `document`、`agent-run`、`agent-config`、`tool-trace`、`source-reference`、`role-message`、`evaluation-table`、`decision-record`、`revision-record`、`submission`、`assessment-response`。
- 测验增加 `pairId`、`form`、`phase`、`type`、`points: 1`、`optionExplanations` 和 `answerVisibility: 'teaching-visible'`；选项 ID 固定为 a、b、c、d。
- `businessMetrics.groups` 保存六行分组。`funnel` 的 `denominatorId` 与 `secondary` 的分子分母用于正确汇总。`verified-result` 为兼容保留的指标 ID，显示含义是“完成且带来源”，不代表真实性评分。
- `availability` 是目录说明，服务状态以 `GET /api/platform/status` 为准；只有 active 可以入学。planned/development 的 `entry` 为 null，不生成作品完成按钮。

### 与实施契约的绑定

前端将选项映射为 `{questionId: optionId}`，调用 `/courses/ai-pm/diagnostic`，phase 为 pre 或 post，使用 API 返回结果。不要读取公开答案自行写入学习档案。微课是否已学使用 `state.lessonIds`；理解检查不会写 Rubric 分数。

五份文档对应 `state.docs.brief/research/prd/review/retro`；任务范围及决定对应 `state.decisions`；待办对应 `state.board`；候选配置对应 `state.agentConfig`。目录只配置材料和要求，实际保存、提交、重入与版本冲突由 API 负责。

文档证据中的 `docKey` 与 Rubric 要求的 `key` 由 Agent 证据规范化对齐。实际记录 ID、配置版本、模型和状态从 API 返回，不从目录示范创建。基线和候选的配对检查优先匹配同一输入；更完整的样本和版本比较记录在评审文档。

`PROJECT_BRIEF.brief` 是简短项目快照，包含主要指标、目标及资源，供角色 Agent 的既有白名单使用；详细数据仍以 `businessMetrics` 为准。`constraints` 为产品资源约束，技术运行限制保留在 `technicalConstraints` 与 `runtimeContract`。

## 11. 界面与代理交接

已有职业、课程、微课、测验和六维 ID 保留，八个导出及必需字段未改。新增六个岗位及同 ID 的 planned 课程。岗位类别重组为六类，前端不要固化旧类别枚举。

工作台继续读取 `course.tasks` 的标题、目标、背景、输入与交付。第4天的评审材料同时包含产品质量与跨部门取舍，避免只展示技术测试。第3天明确研发讨论和待办门槛，第5天明确业务讨论；门槛采用结构字段，不从面向学生的交付文字推断。

当前工作台分组数值已与目录对齐。工作台代理应采用 `businessMetrics` 为数据来源或核对六行一致，并将知识说明中的漏斗顺序对齐为访问→启动→完成→带来源。界面中的研发“三天窗口”需要与本版“研发两天、设计一天”统一；角色提示的标量约束已在目录简报中给出。

学生页面采用“任务记录”“候选方案”“保存状态”“来源”等名称；run ID、configVersion、调用参数和接口状态放在展开技术信息。资料性质集中显示，错误发生时提供当前原因及下一步。

目录更新后重启本地 API 服务并重新加载页面，使服务端模块缓存与浏览器都使用本版题库和任务要求。

## 12. v11 兼容与验证范围

`/apprentice.html` 保留为 v11 历史入口。课程的 `legacyEntry` 和项目的 `legacy` 标明版本、性质和导入规则。经本人确认导入的历史作品记为 `legacy-simulation`，不计入 v12 五天完成、前后测或当前配置能力证据。

本次课程代理只写本文件和 `dist/platform-catalog.js`。数据验证覆盖导出字段、唯一 active 状态、分类和引用、阶段与时长、五天依赖、平行题、评分证据、业务口径与历史标记。全平台界面、账号持久化、真实模型调用、部署及人工复核流程由各负责代理集成验证，课程目录不替代这些结果。

2026-10-11 已执行的核验：

- Node.js 24.19.0 下模块语法与导入通过。
- 16项目录一致性检查全部通过，包括十八岗位、六类、唯一 active、引用、时长、五天依赖、题库及业务分母。
- 将既有 `scripts/verify.mjs --all` 以只读方式在内存执行，移除报告落盘并排除创建 SQLite 文件的 `tests/platform-api.test.mjs`；其余84/84命令组通过，包括历史流程和现有 Agent 测试。
- 使用本版 Rubric 调用 Agent 的空证据路径，六维均返回 null，报告为待复核建议，模型请求次数为0。
- 微课与测验正文中原有的荒谬干扰项已替换，前后题的正确位置均不同。没有执行真实模型、账号或线上发布测试。
