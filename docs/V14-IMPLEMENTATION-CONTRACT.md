# v14 双路径、沉浸式项目与可靠交付：实施契约

2026-10-13。依据 `DEMO-REVISION-PLAN-20261013.md` 及其最新补充。除实施者明确协调外，以下所有权不交叉。

## 文件所有权

- A后端：`platform/api.mjs`、`storage.mjs`、`agent.mjs`、必要的新增后端模块与迁移；自己的`tests/platform-v14-backend.test.mjs`。不改前台、catalog、旧测试。
- B课程：`dist/platform-catalog.js`及新增纯数据`dist/platform-journey.js`；自己的`tests/platform-v14-content.test.mjs`。不改平台或工作台页面。
- C平台：`dist/platform.js`、`platform.css`、必要的新平台专用前端模块；自己的`tests/platform-v14-journey.test.mjs`。不改catalog/workspace/API。
- D工作台：`dist/platform-workspace.js`、`platform-workspace.css`、必要的新工作台专用模块；自己的`tests/platform-v14-workspace.test.mjs`。不改平台/API/catalog。
- 主代理：集成、构建同步脚本、托管包装、文档、旧回归测试适配、部署、浏览器验收与必要冲突修正。所有人均不修改他人未提交文件、不直接提交/推送/合并/发布，不读取或回显密钥。

## 统一数据契约

保留state.schemaVersion=1及现有键，追加可选字段。旧记录缺省为空。均通过现有revision乐观锁保存，不以客户端写入生成完成/评分事实。

`state.journey`: `{intent:'explore'|'improve', orientationSeen:boolean, sceneSeen:string[], exploration:{observation:string,question:string,proposal:string,reflection:string}, activities:{[lessonId]:{draft:string,revised:string,merged:boolean}}, portfolio:string}`。未提供子字段保留原值。文本逐项限长，数组/键限定，禁止任意JSON。sceneSeen仅为展示偏好，绝不代表完成任务。探索练习可以访客sessionStorage暂存，登录后明确确认导入，不能覆盖已有稿件。

`state.chatDrafts`: 六角色键→字符串（每项最多6000字符），成功发送才清除；草稿不计证据。

`state.evaluationCases`: 最多10项，`{id,input,expected,baselineRunId,candidateRunId,verdict:'pending'|'pass'|'revise'|'blocked',notes}`；字段限长。五类固定id由B导出，服务器只信任实际run记录的输入、状态、配置与归属；自填verdict不替代真实运行事实。

`state.feedbackItems`: 最多30项，`{id,messageId,docKey,disposition:'open'|'accepted'|'deferred'|'disagreed',reason,resolution}`，引用必须属于该用户/课程，docKey保持原有键；允许合理不同意AI。不直接计算能力分。

`state.entryPrototype`: `{title,description,example,resultHint}`，短文案限长；预览使用这些真实编辑值，不编造转化率。

GET课程状态追加`reportJob`（在顶层，不在可写state）：`{status:'pending'|'running'|'failed'|'ready',errorCode?,message?,reportId?}`或null。第5天/后测先持久化，再尝试评分；评分失败仍返回提交成功+reportJob，不丢用户作答。`POST /courses/ai-pm/report/retry` body `{revision}`，针对当前版本重评；幂等提交与重评分开，完成期间变化不能被旧报告覆盖。现有state/report保留。

## 诊断与微课

诊断权威来源为服务端`state.pretest.items`。以下映射使用原有题ID：
- problem-to-task: pre-problem、pre-research
- evidence-and-context: pre-research
- tool-contract: pre-agent
- evaluation-and-decision: pre-evaluation、pre-delivery

某课所映射题全正确时满足该课入项目条件，但不加入lessonIds（免修不等于已读）。跳过前测不自动免修，仍可先进入项目看任务并按需补当前日方法。平台可使用相同映射推荐，但服务端独立验证。探索路径先岗位介绍再短体验；提升路径先诊断建议再项目入场。

## B导出的纯数据模块 `platform-journey.js`

必须无DOM、无副作用，使用命名导出：
- `LESSON_DIAGNOSTIC_MAP`：上述映射。
- `DOCUMENT_TEMPLATES`：键brief/research/prd/review/retro；每项`{title,outline}`，outline为字符串。
- `EVALUATION_CASES`：五项`{id,title,input,expected,materialHint}`，id依次normal/audience/update/timezone/unreadable。输入在现有工具/教学资料中可运行，预期可查证，不指向不存在材料。
- `PROJECT_SCENES`：introduction/day1/day2/day3/day4/day5，数组项`{id,title,eyebrow,background,portrait,speaker,role,lines:string[],actionLabel}`；资源路径`./assets/narrative/...`，复用现有图片。
- `EXPLORATION_TASK`：`{title,roleIntro:string[],productIntro,scenario,observationPrompt,questionPrompt,proposalPrompt,reflectionPrompt,exampleTrace:string[]}`，回放标明教学样例。

其他追加导出可用，但先通知主代理/C/D。A可以在服务端直接导入此模块，托管路径由主代理同步重写。

## C与D对接

平台工作台挂载传入`initialDay`（1–5）及`initialView`、`initialDoc`（白名单）和现有api/notify回调；D保持旧参数兼容。目标路由`#/workspace?day=3&view=docs&doc=prd`。

C实现职业探索短体验页面、诊断推荐、项目入场介绍、微课活动合并、学习中心、报告重试/作品页；D实现工作台日间过场、资料/操作分层、自由对话/草稿、反馈处置、五类评估与入口原型。项目入场场景由C承担，day1–5由D承担，已看过可回看，避免连放两段相同介绍。

C需把report/retry纳入模型请求长超时。D保存新增state字段应合并服务器当前值，避免全量初始值覆盖C的journey；journey.sceneSeen等局部更新也应保留其他子字段。

## 验收与边界

测试使用各自命名的隔离临时数据库/夹具；不访问生产用户记录或生产密钥。保留模型/工具的真实运行机制；教师/管理员权限不下降。引用错误、评分容量和保存失败优先修复。阶段名及业务指标以catalog为准。成熟平台视觉沿用暖白/深绿，项目入场增强人物与场景、动效支持reduce motion；不以夸张动效或选择题代替工作。

无源码更改前先读既有AGENTS/README/CURRENT及审查报告。新功能用有意义的行为测试，旧回归失败报告主代理调整；不为凑通过弱化安全校验。完成报告列变更文件、验证命令、未实现点和集成事项。
