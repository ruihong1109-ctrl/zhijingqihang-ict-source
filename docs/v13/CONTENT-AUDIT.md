# v13 课程与案例内容审计

审计日期：2026-10-11。内容版本：`2026-10-11.2`。范围：`dist/platform-catalog.js`。本轮由 AI 辅助逐项审阅、改写和技术核验，属于内容初审；尚无两位真实教研专家签审、学习者试做或难度等值验证。

原目录 SHA256：`6f8e0fefa3c8bf8ebdf00cb9340e7f2ee33084f4e0879789b95dcff8bb026ac4`。依据：仓库 `AGENTS.md`、`docs/v13/IMPLEMENTATION.md` 和 `.tmp/partner-prd-20261011/extracted.txt`。原始需求的网页反馈用于核对问题，不作为“现有登录与真实 Agent 不存在”的判断依据；现有账户、真实运行及错误记录保留。

## 实际清点与覆盖

| 内容 | 改前实际数量 | 本轮覆盖与改后数量 |
| --- | ---: | --- |
| `DIAGNOSTIC` 学习前测 A | 6题 | 全部6题逐题核对，仍为6题 |
| `POSTTEST` 学习后测 B | 6题 | 全部6题逐题核对，仍为6题 |
| `LESSONS[*].check` 微课理解检查 | 4题 | 全部4题逐题核对，仍为4题 |
| 选择题总数 | 16题 | 16/16，未补造“50题抽样” |
| `LESSONS[*].practice` 开放练习 | 4项 | 全部检查，保留4项 |
| `CASES` 教学案例 | 4项 | 全部检查，保留原4个 ID |
| `PUBLIC_CASE_STUDIES` 公开企业研究介绍 | 0项 | 新增1项只读介绍，尚非完整实训 |
| `TRANSFER_TASK` 新场景开放式自检 | 0项 | 新增1项短答、3项观察标准 |
| 岗位 / 分类 / 课程条目 | 18 / 6 / 18 | 数量与映射保留；仅 `ai-pm` 开放 |
| 微课 / 项目日 / 作品维度 | 4 / 5 / 6 | 原 ID、日依赖与证据绑定保留 |

本清点不包含由题库代理维护的招聘笔试种子，也不把案例、项目日、开放练习和评分维度计为选择题。

## 前后测逐题记录

答案标为现有选项 ID；全部为原创教学情境中的最佳工作方案。统一主岗位映射为 `jobIds:['ai-pm']`，知识与作品维度通过 `competencyId` / 原 `dimension` 对应，不将这12题扩展解释为18个岗位的考试。

| 题目 ID | 答案及理由 | 歧义核对与本轮处理 | 岗位工作 / 维度 |
| --- | --- | --- | --- |
| `pre-problem` | **b**：先回放首次任务，区分入口理解与执行障碍 | 两段流失不能单独确定原因；明确200名学生与自愿反馈。a/c/d各能改善某一环节，但仍缺原因证据 | AI产品经理：问题研究和优先级 / problem |
| `pre-research` | **c**：核对适用对象和更新关系，再确认用户类别 | 明确两份原文可读取、群体不同。a默认更新适用；b把可澄清条件交给用户；d尚未读取已有规则便升级业务 | AI产品经理：需求资料核对 / research |
| `pre-agent` | **a**：询问本科生或研究生类别，补参数后执行并核对 | 将笼统“身份”具体化为必要类别。b/c可作草稿，但没有满足按群体区分的需求；d未解决缺失输入 | AI产品经理：工具输入与任务流程 / agent |
| `pre-evaluation` | **b**：相同输入、资料、判据和运行次数配对检查 | 修正“盲评只回答表达”的过窄解释：盲评能减少知情偏差，但最佳输出选择与输入差异仍在。c/d没有消除这些差异 | AI产品经理：方案评估 / evaluation |
| `pre-delivery` | **d**：修复失败状态并复测，写清范围、责任和回退 | 原题未说明半天能否修复，c暂缓也可能合理。补充已确认可修复及重点复测、无人工支持，a/b/c不再具有同等优先性 | AI产品经理：交付决策与协作 / delivery |
| `pre-reflection` | **a**：引用修订前后观察，解释证据和资源如何改变选择 | 改为具体的“修订前后观察”。b是操作交接、c是研究归纳、d是意见排序，单独均没有解释判断变化 | AI产品经理：产品判断复盘 / reflection |
| `post-problem` | **c**：回放填写过程，核对退出原因后比较引导 | 明确“已完成任务”的结果多数正确，避免将完成者结果外推为全体质量。a/b/d未回应已观察到的填写退出 | AI产品经理：问题研究和优先级 / problem |
| `post-research` | **a**：核对院系、资料范围与缺失时间条件 | 明确同一活动和原文可读取；特定院系附件有完整格式仍未确认适用。b/c/d跳过可取得的对象信息 | AI产品经理：需求资料核对 / research |
| `post-agent` | **d**：额度内重试，仍失败则请用户补原文并保留未核验项 | 原题恢复能力不完整；补充一次重试、可补原文、无后台或人工支持。a/c不能完成原文核对；b承诺不可用的后台交付 | AI产品经理：工具失败恢复 / agent |
| `post-evaluation` | **d**：同组通知、输入、判据及运行次数比较 | 原答案 **d** 保留。a检查理解、b检查特定场景稳定性、c检查耗时，都无法消除样本类型差异 | AI产品经理：方案评估 / evaluation |
| `post-delivery` | **a**：限定范围，落实修复复测、采用验证和回退 | 原题未说明能否隔离时区缺陷，d全量暂缓也可能合理。补充可以排除未确认任务且有修复排期，使限定验证具可行条件 | AI产品经理：交付决策与协作 / delivery |
| `post-reflection` | **c**：说明修订依据，区分可复用方法和新条件 | a模板、b文案、d旧问题可以参考，但均需重新核对社团申请的条件；保留不同于前测的迁移取舍 | AI产品经理：产品判断迁移 / reflection |

对应知识点、每个选项的理由、来源属性、时间和审核状态已写入单题数据。已修订题目未发现剩余的同等最佳选项；真实教研复核仍待完成。

## 微课检查与开放练习

微课检查原来没有独立题 ID，以下用稳定的父微课 ID 与 `.check` 路径定位；不改微课 ID。

| 检查路径 | 答案及理由 | 歧义与改良 | 岗位映射 |
| --- | --- | --- | --- |
| `problem-to-task.check` | **b**：任务回放连接漏斗和行为 | a/c/d分别作用于入口、检索及持续使用，均未先区分原因；保留题干，补各选项解释 | AI产品经理 / problem |
| `evidence-and-context.check` | **c**：核对原文对象及有效更新关系 | 原题“两个时间不同”也可能直接采用新通知；补充原文可读取、对象和更新关系尚未确认 | AI产品经理 / research |
| `tool-contract.check` | **d**：受限重试或补原文，并保留未核验状态 | 原题没有人工通道条件，b线下核对也可能合理；补充一次重试、可补原文、无人工支持 | AI产品经理 / agent |
| `evaluation-and-decision.check` | **a**：保留质量结果，补入口观察与采用验证 | 原题未给本轮目标，b纯质量验收也可能适用；明确目标为首次任务完成 | AI产品经理 / evaluation |

| 微课开放练习 | 内容初审结论 |
| --- | --- |
| `problem-to-task.practice` | 提出两个原因假设、比较证据、选择本轮任务；有实际简报产出。漏斗算例200/120/72对应60%、36%、60%，保留不同分母；反馈80份中48份为自愿样本 |
| `evidence-and-context.practice` | 本科生准备清单及研究生条件核对；10月18日/20日为原创通知情境，来源和顺序可检查 |
| `tool-contract.practice` | 任务卡或对话引导的取舍、资源及恢复流程；不要求编程，也不暗示一次运行证明入口采用改善 |
| `evaluation-and-decision.practice` | 对象混淆和采用未观察下的交付建议；“五条任务2/5与4/5”为示范算例，学习者应引用自己的实际记录 |

微课已经采用概念、示范、动手与评审说明的结构；本轮补 `teachingMethods` 和版本信息，不把开放练习改成单一标准答案。

## 前后测可比性与成绩兼容

两卷均按 problem、research、agent、evaluation、delivery、reflection 顺序各出1题，四选一，每题1分。对应题设相同预测难度 `introductory`、认知要求 `apply`，预计作答时间为120秒；evaluation为150秒，每卷合计750秒。课程30分钟前测安排还包括说明和不确定处记录，不等于纯答题时间。

两卷题干和选项不同；前测聚焦当前问题，后测换用填写退出、交换生、奖学金、样本类型差异与社团申请。难度近似是编辑判断，`difficulty.calibrated=false`；尚无学习者样本等值、信效度或因果教学效果证据。

12个题 ID、选项 a/b/c/d、答案键、`pairId`、`dimension`、`courseId`、分值及4道微课答案均保留。原测试中的后测 evaluation 答 **b** 是错答，原预期83分仍应保持；没有为“修复测试”而改答案。旧成绩与解释快照继续留在服务器，目录更新不回写历史结果。已有报告不能仅凭新题干重新计算；前后版本比较须带内容版本。

五天的 day ID、文档键、上游日、微课、案例、决策及真实证据门槛未修改。前测跳过的 API 与 UI 逻辑由主代理实现，本轮未改门槛或伪造前测结果。

## 课程字段与开放状态

保留6类18岗位的分类及课程映射，没有新增空课程。`ai-pm` 继续 active；其余17个保留 planned/development，`entry:null`、无任务与微课。

| 字段 | AI产品经理课程 | 未开放课程 |
| --- | --- | --- |
| `targetAudience`、`audience` | 大学生、应届毕业生、跨专业求职者；不要求编程 | 对应岗位探索人群，明确尚未开放 |
| `prerequisites` | 阅读中文资料、写简短文档、用本人账户保存 | 原空列表保留，`prerequisiteStatus:'pending-design'` |
| `durationMinutes`、`durationBreakdown` | 740分钟：25+30+100+75+450+60；五天项目包含其中 | null / 空列表，时长待设计 |
| `difficulty` | 入门，仍需独立文档与任务检查；编辑预测、未校准 | level=null，标签“待教学设计” |
| `version`、`updatedAt` | 2026-10-11.2 / 2026-10-11 | 同日元数据版本，不代表课程上线 |
| `sources` | 原方法来源保留，追加本地原创内容记录 | 平台岗位规划来源，专业教学依据待补 |
| `teachingMethods` | 岗位认知、微课、示范、独立练习、连续项目、证据反馈、可选新场景自检 | 空列表，教学设计待完成 |
| `review` | AI内容初审、humanReviewStatus=pending、无签审人 | 同为初审，不声称专家通过 |

新增 `durationBasis` 说明740分钟为建议时长，尚未经试做校准。新场景自检另计约20分钟、不占用五天提交门槛。

## 案例事实与来源审计

| 案例 | 来源等级与内容属性 | 完整实训状态 |
| --- | --- | --- |
| `campus-main` | D / fictional-training。团队、用户、通知、试用数字、资源和发布情节为原创虚构；公开方法仅作教学参考 | 对应现有 ai-pm 五天课程；运行与错误记录由真实服务端产生 |
| `notice-conflict` | D。通知、时间与更新关系为原创练习，没有合作企业事实 | 课程关联练习，teaching-text-only |
| `tool-recovery` | D。异常与恢复条件为练习设定，示范不是实际运行日志 | 课程关联练习，teaching-text-only |
| `release-evidence` | D。缺记录、对象混淆、采用状态为练习设定 | 课程关联练习，teaching-text-only |
| `shopify-sidekick-public-study` | B / enterprise-public-research。官方文档支持产品定位与订单复核机制；小店任务、两天原型及三位同学试读为虚构练习假设 | research-introduction；没有连续实训或启动入口 |

四个原案例和 `PROJECT_BRIEF` 均增加 `sourceType`、`sourceLevel`、`provenance.facts/adaptations/fiction`。校园助手的 facts 为空；方法改编不指向真实企业事件。真实运行证据另以 `runtimeEvidenceOrigin:'server-agent-run'` 标注，教学业务数据与实际模型运行可以分别追溯。

新增公开企业研究通过独立 `PUBLIC_CASE_STUDIES` 导出，没有并入旧 `CASES`。旧详情组件会给任意未知案例套上 release-evidence 示范和“查看完整项目”入口，因此不能复用它呈现本研究。前台应使用只读介绍组件，显示事实、合理改编、虚构、出处和建设状态。`fullTrainingAvailable:false`、`canStartTraining:false`、`entry:null`、`courseId:null`、`realEmployerPartnership:false`；不使用logo、员工姓名、内部资料，不声称与企业合作。官方事实与具体来源见 [CONTENT-SOURCES.md](./CONTENT-SOURCES.md)。

## 前台与主 API 最终接口交接

### TRANSFER_TASK

导出单个对象，字段为 `{id,version,title,scenario,prompt,criteria:[{id,label,description}],sourceType:'original-teaching',simulation:true}`。

- id：`community-tool-pickup-v13`；version：`2026-10-11.2`。
- title：`新场景自检：帮社区成员安排工具站取件`。
- scenario：新的社区电钻借取场景，包含TR-R01、TR-R02两份原创练习材料，以及会员本人借取、培训有效性、库存预约未知等条件。
- prompt：建议120—300字开放式短答，写澄清信息、准备确认步骤和未确定项。建议字数不是评分规则。
- criteria IDs：`conditions`（适用条件有依据）、`action-plan`（下一步可以执行）、`uncertainty`（已知与待确认分清）。描述均为公开观察标准。
- 无隐藏标准答案、示范答卷、score、points或心理画像；不按某个固定答句判职业能力。

最新主API契约为 `GET /courses/ai-pm/transfer` 读取任务、保存结果和revision；`POST /courses/ai-pm/transfer {response,revision}` 保存短答。结果在 `enrollment.state.transfer` 保存，可更新后回看；409时保留输入并重新读取记录。提交文本范围为80—6000字，内容题干建议120—300字。

当前 `platform/transfer.mjs` 返回 `feedback.type:'self-check'`、`scored:false`以及本任务的3项观察标准，供学习者回看检查；没有自动判定完整度等级。内容侧只提供题材、版本和公开标准，端到端提交验收由主代理完成。UI称“新场景自检”，反馈说明对应证据是否齐备；不称AI评分、能力量表得分或职业适合性测试，不计入前后测或课程完成门槛。

### PUBLIC_CASE_STUDIES

数组现有1个对象，ID为 `shopify-sidekick-public-study`。基础字段：id/version/updatedAt/title/company/description/sourceType/sourceLevel/sourceLabel/simulated/simulationScope；状态字段：trainingStatus/fullTrainingAvailable/canStartTraining/entry/courseId/realEmployerPartnership；阅读字段：expectedArtifacts/readingQuestion/practiceHypothesis/introductionSections；证据字段：sources/provenance/review。

`provenance.facts` 的项为 `{id,label,claim,sourceIds}`，adaptations/fiction 的项为 `{id,label,description}`。来源项包含 URL、publisher、title、accessedAt、location、verificationStatus、retrievalMethod 和 usageScope。前台可渲染 `introductionSections:[{label,text}]`，不能套用现有案例的启动按钮。

Rawls 已通过定向消息收到上述两个导出的最终结构与展示约束；无需修改本目录的题目映射。

## 验证记录

运行时：用户指定 Node 路径，版本 `v24.19.0`。本轮先写检查，再运行原目录：兼容检查2项通过，新增元数据/条件/案例/迁移检查7项失败；修改后 `node --test tests/platform-content-v13.test.mjs` **9/9通过**。主代理也独立报告同一9项全部通过。覆盖原答案与映射、五天证据门槛、16题初审标记、前后测预测工作量、明确条件、18课程状态、虚构与实际运行分开、企业介绍只读及短答无隐藏答案。

仓库 `node scripts/verify.mjs --all` 于2026-10-11 08:19 UTC返回 **86/92组通过**。当时 `platform/local-db.mjs` 已导入尚未落地的 `platform/question-seeds.mjs`，导致以下6组未通过：`platform-api`、`platform-auth-v13`、`platform-exams`、`platform-hosting-migrations`、`platform-transfer`、`platform-v13-integration`。其中旧API测试捕获模块导入失败后显示“missing Node24 SQLite adapter”，其余组直接显示 ERR_MODULE_NOT_FOUND；不能据此判断 Node24 或真实服务功能不存在。内容与Agent测试通过，整体验收需在题库模块落地后由主代理重跑。

在 `platform/question-seeds.mjs` 落地后再次运行同一全量命令，新增前台考试脚本也被纳入语法检查，结果 **91/93组通过**。内容、Agent、旧API20项、账号、托管迁移及迁移短答测试均通过。剩余两组：`tests/platform-exams.test.mjs`（当时handler/seed导入未就绪，报missing v13 exams handler及buildExamSeedSQL未定义）和 `tests/platform-v13-integration.test.mjs`（前测跳过接口返回404，预期200）。这些集成项由题库及主代理负责，本轮没有跨范围修改。

08:25 UTC读取并行更新的共享全量报告为 **92/93组通过**，仅诊断跳过集成未通过。随后本轮直接重跑上述两个失败文件，得到 **18/19项通过**：exams的18项现已全部通过，v13-integration的1项仍为跳过接口404/预期200。此结果为交接时最新失败状态，前两次全量结果保留用于说明并行落地过程。内容9项及16/16文档覆盖、目录语法和diff格式检查均通过；没有运行浏览器、未将测试库结果写成线上验收。

本轮源码及文档修改仅在指定四个文件；未改API/存储/工作台、未提交或部署、未读取密钥。后续教研任务：真实双人复核、学习者小样本试做、难度近似核验与争议修订。本报告记录的是本地内容与测试状态，发布版本由主代理验收。
