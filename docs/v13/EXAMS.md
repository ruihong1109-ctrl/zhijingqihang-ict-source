# v13 考试后端交接

## 已确定的教学样例接口（前台可按此接入）

所有路径相对 `/api/platform`。样例独立于正式招聘笔试与能力评价。

- `GET /exams/samples`：游客可读，返回 `{sampleVersion:'v13-samples-1', questions:[...]}`。固定四题，ID 为 `sample-funnel`、`sample-priority`、`sample-logic`、`sample-experiment`。每题有 `id,title,content,type:'single-choice',options:[{id:'A',text},...],answer:'A'|'B'|'C'|'D',explanation,mode:'sample',version:1` 以及来源、作者、岗位能力字段。此入口允许返回标准答案与详细解析。
- `POST /exams/sample-record`：需要登录与主 API 同源/CSRF 校验。请求 `{sampleVersion:'v13-samples-1',answers:{'sample-funnel':'B',...}}`。**answers 是题目 ID 到选项 ID 的 map，不是数组。** 可缺答；未知 ID、非法选项、额外分数字段会被拒绝。版本未知返回 409 `SAMPLE_VERSION_CONFLICT`，应重新获取样例。
- 保存成功返回 `{attempt,result}`；attempt 的 `mode:'sample'`、`status:'submitted'`、`countsForCareer:false`，result 的 `score` 是百分制、`total` 是题数、`points` 是正确题数，并含四题评分和解析。服务器使用该版本答案重算，客户端不能提交分数。记录标为 `selfReported:true`，表示用户自行填写的游客练习答案。
- 每次 sample-record 创建独立学习记录；`GET /exams/history` 可读到本人记录，但样例不加入正式错题本，也不写 diagnostics/reports/enrollments。

本模块仅用 Storage 的 one/all/run/stmt 和 `store.db.batch`；不执行请求时建表。主代理在启动或显式迁移时加载 `platform/exams.sql`，然后调用 `seedExamQuestions(store)`（来自 `platform/question-seeds.mjs`）。生产初始化只写原创草稿与待开放试卷，绝不创建 staff、批准或发布记录。

确定性种子导出已定名：`QUESTION_SEEDS`（24 题原创草稿数组）、`buildExamSeedSQL()`（无参数，返回可直接写入迁移文件的 SQL 字符串）、`seedExamQuestions(store)`（本地初始化便捷函数，执行相同的 INSERT OR IGNORE 语句）。SQL 使用固定初始时间、稳定 ID，不覆盖人工修订；主代理可生成 `hosting/drizzle/0004_question_seeds.sql`，本地启动也可直接执行相同 SQL。`SAMPLE_QUESTIONS` 和 `SAMPLE_VERSION` 单独导出，样例不作为正式题库种子。

## 主代理路由扩展

请将 `GET /exams/samples` 加入游客可读路由，将 `POST /exams/sample-record` 加入登录修改路由；按既有规则读取 body、校验同源和 CSRF，再传给 `handleExams`。

管理员内容保存使用 `PUT /admin/questions {questionId,version,question:{需要修改的字段}}`，与固定审核/发布接口共用题目版本。此入口也需加入主 API 方法表。`POST /exams/start` 继续仅支持 `practice|mock|wrong`，教学样例通过上述专用接口保存。

其他正式接口保持 `docs/v13/IMPLEMENTATION.md` 的路径与请求契约。

申诉闭环已实现两个扩展路由：

- `GET /exams/appeals`：登录用户只读自己的 `{appeals:[...]}`，包含原题版本、本人理由、状态、处理回复和 revision。
- `POST /admin/questions/appeals/resolve {appealId,revision,response}`：仅 admin。response 为至少 10 字的处理意见；条件更新把 open 改为 resolved，revision 加一，并原子写入处理人、时间及审计。并发或重复处理返回 409 `APPEAL_REVISION_CONFLICT`。

前台应使用上述 `/resolve` 路径与 response/revision 字段。处理决定的理由写入 response；本轮处理申诉不自动更改历史评分。需要改题时另走内容修订、双审、发布流程。

## 数据、权限和计分约定

| 接口 | 行为 |
| --- | --- |
| GET /exams/catalog | 游客可读；只列已发布且仍满足质量与真实双审条件的题目元信息，不含题干、选项、标准答案或解析。availability 区分 draft/reviewed/rejected/unpublished/blocked，papers 明示 available 与 pending-review。 |
| POST /exams/start | practice/wrong 按 jobId、competencyId、difficulty 筛选，稳定选取至多 10 题；mock 必须提供 paperId，禁止覆盖卷内题目或时长。无正式可用题返回 409。 |
| GET /exams/attempt?id= | 只读取本人记录；进行中的返回题干、选项与本人已保存答案；交卷后返回 result。超时触发最后保存版本的结算。另返回 serverTime（ISO UTC）。 |
| PUT /exams/attempt | `{id,answers,revision}`；answers 为增量 map，合并到已保存答案；null 显式清空，多选空数组表示未选择。CAS 成功才增加 revision 和存答历史。 |
| POST /exams/submit | `{id,revision}`；只评分数据库已保存答案，不接受客户端答案、分数、时长或所有者。未超时且 revision 过期返回 409；已交卷重试返回相同结果。 |
| GET /exams/history | 本人最近 100 次正式/教学练习摘要，含 mode、状态、revision、截止时间及交卷分数；过期卷会按已保存答案结算。 |
| GET /exams/wrong | 本人未掌握错题，含 recordedVersion、wrongCount、available；不返回答案或解析。当前版本下架的题保留历史元信息，但不能开启正式复训。答对后移出待复训列表。 |
| POST /exams/appeal | 仅本人已提交的正式题目；从原试卷快照取 questionVersion。一个用户同一尝试同一题重复申诉返回原记录，不重复写审计。 |
| GET /admin/questions | teacher/admin 可看完整命题资料与本版本审核；teacher 的 appeals 始终为空，仅获 `{questionId,questionVersion,count}` 汇总；完整私人申诉仅 admin。 |

题型为 `single-choice|multiple-choice|true-false`。选项为 `{id,text}`，单选答案为字符串，多选为去重字符串数组。多选仅在集合完全一致时得 1 分；漏选、多选、未答都为 0。result.score 为四舍五入百分制，points 为正确题数，total 为题数；items 含 questionId、version、provided、answer、correct、score、maxScore、competencyId、explanation。建议仅指出需复习的知识点，不生成心理或职业适配结论。

题目难度为 `easy|medium|hard`，estimatedTime 单位为秒。题库当前有产品判断、数据推理、职场逻辑三种 competency，岗位映射使用 `ai-pm|data-analyst`。种子难度是命题预设，尚无真实试做校准结果。

主 API 必须传当前会话可信的 actor，不能从 body 获得身份。本模块同时核验 actor.role 和环境授权：ADMIN_USER_IDS/TEACHER_USER_IDS，或 Sites 模式下 `auth_identities` 中属于该账号、subject 有效且 verified_at 已验证的 Sites 身份 label 对应的邮件授权。原 users.auth_provider/email 是账号历史锚点，不再用于推导 Sites 邮件权限。邮箱密码登录绑定到同一 Sites 主记录时，如主 API 的 actor.role 为 student，本模块仍拒绝 staff 操作。teacher 的既有班级读取边界不变，此模块不开放全平台学生记录接口。

安全复核 SR-01 已在题库模块修复：邮箱创建后反向绑定 Sites 的账号，以合法 Sites 会话登录可读/审题；同一账号的邮箱会话不会继承 Sites 邮件角色。批准记录也逐次复核该账号当前已验证的 Sites 身份与环境名单，移除授权或撤销 verified_at 后不能继续支撑正式发布/出卷。保持现有 handleExams 入参，主 API 无需新增 trustedIdentity。本模块的两个新增回归经过真实注册、密码验证绑定、Sites 会话、教研双审、目录与授权撤销全链路，全部在内存模拟库执行；本说明不改写安全复核报告中的历史观察。

GET /admin/questions 的 capabilities 分别标注 questionUpdate、questionReview、questionPublish、appealReview；完整审核记录同时位于 reviewer/reviews 两个字段。authorId 为人类作者账号或 null，authorIds 是历次参与修订的账号集合；前台判断能否自审时应检查 authorIds，而不能只比较显示名称。

## 管理员内容与审核

`PUT /admin/questions` 的 question 为需要变更的字段对象。允许字段：title/content/type/options/answer/explanation/competencyId/jobId/difficulty/estimatedTime/sourceType/sourceUrl/sourceNote/licenseId/licenseScope/licenseExpiresAt/author/qualityFlags/qualityEvidence。禁止客户端设置 id/status/version/reviewer/reviews/authorIds 或发布状态。

保存会真正写入新版本与不可变历史快照；当前状态改为 draft，清空 publishedAt。旧版本批准保留用于追溯，但不计入新版本。保存者加入共同作者集合，并且永远不能审核自己参与修改的该题。

来源允许 original/authorized/public-standard。原创可以 sourceUrl:null，但必须有具体 sourceNote、licenseId 与 licenseScope。引用标准或授权题须有无登录信息的 HTTPS 来源；授权题还须有未来的 licenseExpiresAt。原始作者须显式使用 `{id,name,kind:'ai-assisted',userId:null}`，或 `{id:真实账号,userId:同一账号,name,kind:'human'}`；不把 AI 草稿或自动检查写为人工签审。

批准前必须清除所有未解决 qualityFlags，并补齐以下 qualityEvidence，保存后再由两个独立 staff 做真实签审：

```json
{
  "source":"来源和使用范围的实际核验记录",
  "solution":"独立求解、答案计算及核对依据",
  "language":"题干、选项、歧义和难度检查记录",
  "trial":"实际试做的对象、结果和修订依据"
}
```

本模块校验记录结构和权限；记录所述专业工作由真实教研承担。审核 notes 必须有具体意见，不能为空。两个批准必须来自不同的现存授权账号、针对同一当前版本，任何 reject 都阻止发布。管理员发布时再次核验质量、许可、作者隔离与两个批准；撤销 staff 授权后，不合格题目也不会出现在正式目录/新试卷中。已发布题须先下架才能重新审；修订始终撤销发布并要求当前新版本双审。

## 并发、计时与历史

所有截止判断使用 SQLite/D1 数据库 UTC 时间，并在存答 UPDATE 中再次判断 deadlineAt，防止请求在截止前读取、截止后才写入。试卷创建时间和时长由服务端决定；客户端时间仅用于显示倒计时。

试卷快照含题目正文、标准答案、解析、题目版本与完整卷配置，存在服务端 snapshot_json。用户进行中响应只从白名单字段组装。编辑、下架和新发布均不改变既有试卷的评分依据。

交卷使用 status + revision 的条件更新，整批错题变更、存答历史和审计由唯一 mutation token 守卫，失去 CAS 的请求没有副作用。GET/submit 超时结算也必须 CAS；若刚好有截止前存答获胜，读取新的持久化版本再结算。客户端未保存的答案永远不进入评分。客户端收到存答 409 EXAM_EXPIRED 时应重新 GET 记录显示服务端结果。

审核状态更新明确限定外层题目 id/version，并同时检查 token；审核一个题目不会改写其他题的状态。试卷初始化也会在最终 INSERT 前再次限定所有题目仍为同一已发布版本，防止选择后并发修订/下架。

存储依赖 store.db.batch 的原子事务与串行执行语义；模块没有进程内锁，支持多实例通过数据库 CAS 协调。既有 Storage 和本地 D1 adapter 可直接使用。

## 显式迁移、初始化与内容状态

迁移顺序为核心 schema.sql、auth-v13.sql、exams.sql，之后在启动或部署迁移阶段执行 buildExamSeedSQL()。exams.sql 是追加表结构；种子 SQL 是固定时间、稳定 ID 的纯 INSERT OR IGNORE，执行内容与 seedExamQuestions(store) 相同。题库请求不会执行 DDL 或初始化。

表为 exam_questions、exam_question_versions、exam_reviews、exam_papers、exam_attempts、exam_answer_versions、exam_wrong、exam_appeals、exam_events。请保留 exam_appeals 的 response/resolved_by/resolved_at/revision/mutation_id 字段，以支持真实申诉处理。主代理负责托管迁移生成、local-db 启动应用与 hosting 同步。

生产初始化状态：24 原创 AI 辅助草稿、0 审核、0 发布、1 个待开放的 16 题 30 分钟模拟卷；4 个教学样例由专用接口提供。没有商业题源、企业真题、人工签审或心理量表种子。题目首次落盘阶段的内容审查补足了职场逻辑题的“假定全体遵守规则”前提，以及沟通题中已知的确认安排；这些都是草稿修订，不构成人工批准。

生成种子 SQL 后如本地种子源码变化，主代理应重新生成迁移内容；已经初始化的库仍保留旧题，不会被 INSERT OR IGNORE 覆盖。已有人工或已保存草稿的修订需走管理员内容 API，版本与快照才可追溯。被旧缺陷污染的隔离 QA 库建议新建再测试，重跑 seed 本身不会重置已有状态。

## 验证

考试专用测试全部使用 `:memory:` SQLite 与明确标注的模拟 staff；不写生产数据库、不生成生产审批。Node24 执行：

```sh
node --test tests/platform-exams.test.mjs
node scripts/verify.mjs --all
```

当前专用测试为 29 项，覆盖原始草稿门槛、种子保留修订、样例重算和隔离、来源和质量元数据、作者自审、真实双审、双向身份绑定权限与撤销、快照评分、所有者隔离、并发存答/幂等交卷、截止后排队存答、GET 超时 CAS 竞争、事务回滚、错题复训、私人申诉与管理员处理，以及跨题审核状态不污染/16 题整卷发布。通过测试仅表示本地模拟数据库行为已验证；生产题目仍全部待真实教研完成与签审。
