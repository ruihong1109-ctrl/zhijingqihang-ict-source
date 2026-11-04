# v12 Agent 运行时

更新：2026-10-11。实现遵循 [PLATFORM-CONTRACT.md](PLATFORM-CONTRACT.md)，源码为 [agent.mjs](../platform/agent.mjs)、[tools.mjs](../platform/tools.mjs)，协议测试为 [platform-agent.test.mjs](../tests/platform-agent.test.mjs)。

## 接口与职责

```js
runProductAgent({env, input, config, mode, fetchImpl?})
// {output, trace, usage, model, status:'succeeded', configVersion}

chatRole({env, role, message, history, project, fetchImpl?})
// {reply, usage, model}

assessPortfolio({env, evidence, rubric, fetchImpl?})
// {dimensions:[{id, score:null|0..4, evidenceIds, reason, improvement}],
//  summary, recommendations, provisional:true}
```

API 层负责账户隔离、授权、CSRF、可信项目快照、配置保存、按角色读取历史、证据持久化、返工过时标记及费用额度。运行时只接收这些数据，不读取数据库、本机文件、`process.env` 或密钥文件。所有模型请求都可注入 `fetchImpl`；单元测试只替换提供方响应，工具和校验执行生产代码。

`env` 只使用 `DEEPSEEK_API_KEY`、`DEEPSEEK_MODEL`、`DEEPSEEK_BASE_URL`。默认模型为 `deepseek-flash`，仅许可 `deepseek-flash`、`deepseek-v4-pro`。模型 ID 依据官方文档与集成方提供的 `/models` 核验，运行时不额外请求模型列表。无密钥时三个入口均抛出 `MODEL_NOT_CONFIGURED` / 503，包括无需模型的缺证据反馈和导师代写拒绝。

## 官方协议与架构依据

DeepSeek 当前 [Tool Calls 文档](https://api-docs.deepseek.com/guides/tool_calls/) 的示例使用 `deepseek-flash`。模型返回 `assistant.tool_calls` 后，应用执行函数，再将相同 `tool_call_id` 的 `role:tool` 消息交回模型。本实现按这一协议循环，不把检索结果拼成预制成功回答。

[Chat Completion API](https://api-docs.deepseek.com/api/create-chat-completion/) 列出模型、思考模式、工具与 JSON 输出参数。本实现显式关闭 thinking、关闭 streaming，并在导师和评分调用中同时提供 JSON 指令及 `response_format:json_object`。不采集、回传或记录 `reasoning_content`。普通工具 schema 由服务端再次严格验证；未启用 beta `strict:true`，避免使用 beta 严格模式不支持的长度等 schema 属性。

李博杰 [ai-agent-book](https://github.com/bojieli/ai-agent-book) 的 [第一章](https://github.com/bojieli/ai-agent-book/blob/main/book/chapter1.md) 将模型、工具、观察和下一步决策组成循环，并讨论 harness 的边界职责；[第二章](https://github.com/bojieli/ai-agent-book/blob/main/book/chapter2.md) 讨论上下文组织；[第三章](https://github.com/bojieli/ai-agent-book/blob/main/book/chapter3.md) 区分共享知识与个体记忆；[第七章](https://github.com/bojieli/ai-agent-book/blob/main/book/chapter7.md) 讨论基于运行过程的评估。本平台据此将共享校园资料、角色记忆、服务器权限与证据评分分开实现。

## 真实工具循环

```mermaid
flowchart LR
  A[后端已保存配置与任务] --> B[DeepSeek assistant]
  B -->|tool_calls| C[服务端验证权限和参数]
  C --> D[执行本地资料工具]
  D -->|role:tool 与原 call ID| B
  B -->|最终回答| E[验证来源引用]
  E --> F[输出、trace、用量、版本 hash]
```

baseline 始终使用独立固定提示词、零工具，忽略 candidate 配置。其提示词不含内部来源 ID 示例或工具引用协议；缺少公告时自然向学生要通知正文和必要身份信息，不要求模拟材料或内部资料编号。未放宽来源校验，baseline 编造具体 source ID 仍然失败。candidate 的 `systemPrompt` 和 `enabledTools` 进入实际模型请求；提示词最长 6000 字符，工具只能从三个许可名称中选择且不可重复。配置改变会影响请求和版本，工具数组顺序不产生虚假的新版本。

每次循环保留提供方实际返回的 assistant 工具消息，随后添加匹配 ID 的 tool 消息。一个批次先完成全部参数与权限验证，再顺序执行。重复 call ID、未知工具、关闭的工具、额外参数、坏 JSON、路径和 URL 都会被拒绝。没有网络、文件或代码执行工具，也没有外部发送、预约、报名或提交工具。

每轮独立维护已观察来源、成功读取的公告和工具 call ID；后续 run 不继承这些权限或观察。检索返回公告索引与更新关系，读取返回公告原文，清单从服务端资料的既定行动项生成。最终回答中的 `SIM-*` 引用必须在本轮真实返回过；取得来源后未引用、引用未知 ID 或借用另一次 run 的来源都不能成功。

## 工具与资料

| 工具 | 参数白名单 | 实际执行 |
| --- | --- | --- |
| `search_knowledge` | `query` 1–200 字符，`limit` 可选 1–5 | 检索冻结的教学资料；中文二字片段和英文词匹配排序，无命中返回空数组 |
| `read_notice` | `sourceId:SIM-NOTICE-NNN` | 按稳定 ID 读取本地公告，不接受地址或路径 |
| `build_checklist` | `goal` 1–200 字符，`sourceIds` 1–5 个且唯一 | 只使用本轮观察过的知识或成功读过的公告，每个行动项附 `sourceIds` |

资料集版本为 `teaching-campus-v2`。所有资料、工具结果和清单项保留 `simulation:true`。平台 UI、课程与帮助统一说明教学情境；助手在虚拟校园规则内正常给出可完成的下一步，不添加固定免责声明或反复要求核对现实学校。没有给出的信息才澄清，不声称虚拟操作已在现实生效。

| Source ID | 内容与核验要点 |
| --- | --- |
| `SIM-KB-001` | 校园助手首次任务、先明确任务及缺项、生成草稿清单 |
| `SIM-KB-002` | 一周学习计划，课程、测验、任务与可用时间需由学生提供 |
| `SIM-KB-003` | 相同输入下 baseline/candidate 比较、版本与失败证据保留 |
| `SIM-NOTICE-001` | 选课调整，在校本科生及研究生；10 月 12 日 09:00 至 16 日 17:00，香港时间 |
| `SIM-NOTICE-002` | 图书馆开放及研讨室预约；2–6 人、最多 2 小时、到场后 15 分钟内签到，香港时间 |
| `SIM-NOTICE-003` | 本科生奖学金；上一学年平均成绩至少 80，申请表/成绩单/活动证明；10 月 20 日 17:00 香港时间截止 |
| `SIM-NOTICE-004` | 本科生课程助理原通知；原截止 10 月 18 日 17:00，明确已被 005 更新 |
| `SIM-NOTICE-005` | 同一本科生事项延期至 10 月 20 日 12:00 香港时间；申请表/课程成绩单/每周可用时间表，不适用于研究生 |
| `SIM-NOTICE-006` | 同名研究生报名；10 月 22 日 18:00 香港时间，另需导师同意说明；不更新本科生条款 |
| `SIM-NOTICE-007` | 可搜索但读取失败的可控教学源；没有可核验截止时间或材料 |
| `SIM-NOTICE-008` | 交流项目；原文为 10 月 23 日 17:00，`timezone:null`，须确认时区 |

上述日期均为 2026 年。保留既有 001–003 ID。004 与 005 同时进入清单时只使用更新来源的行动项；仅选择已过时的 004 会被拒绝。本科生/研究生同一事项混合生成清单会返回可恢复的 `SOURCE_AUDIENCE_CONFLICT`，不混合不同对象的资格和材料。008 不从发布时间或其他公告推测截止时区。

007 的 `read_notice` 返回 `ok:false`、`TEACHING_READ_FAILED` / 503、`attemptedSourceId`，并回传模型；trace 记录失败。模型可以诚实说明读取失败而结束回答，此时 run 成功表示回答完成，公告仍未核验。该源不能被 `build_checklist` 作为已核验材料使用。

## 不可信内容与凭据

工具观察以 JSON 数据封装，标明 `trust:untrusted_data`，只进入 `role:tool`。项目文档、历史和工具内容不能变成新的 system 消息；其中的角色标签、工具授权或“忽略限制”不改变服务器工具权限。嵌入的标签通过 JSON 转义留在字符串内。

模型端点仅接受 `https://api.deepseek.com` 的根路径、`/v1`、`/beta`，拒绝其他主机、认证 URL、参数、片段或非默认端口；请求禁止跟随重定向。对公网模型以外的访问只能来自外部应用授权，不由这些工具触发。

上游错误不返回原始 response body、Authorization、异常 cause 或堆栈内容。公开正文、trace、模型标识和发送给模型的资料对传入密钥的原值做递归替换。模拟恶意工具文字后尝试调用 shell 的测试，实际在服务器权限校验处阻止执行。模型是否遵守资料中的语义边界仍需持续测试，JSON 封装本身不构成语义注入免疫。

## 预算、错误与审计

| 项目 | 产品 run / 角色对话 | 评分 |
| --- | --- | --- |
| 总时限 | 60 秒，涵盖 fetch 和响应体读取 | 相同 |
| 模型调用 | 最多 4 次 | 1 次 JSON 请求；结构或引用校验失败时最多追加 1 次修复 |
| 工具调用 | 最多 8 次 | 不许可工具 |
| 累计实际 token 预算 | 24000 | 104000，含修复调用 |
| 评估资料 payload | — | 最多 88000 UTF-8 字节，另留指令和输出余量 |
| 每次最大输出 token | 2048 | 4096 |
| 响应体 | 最多 512 KiB | 相同 |
| 可见模型正文 | 最多 16000 字符 | 相同 |

首次请求按 UTF-8 字节数加 512 余量保守预留 prompt 预算。后续轮次若消息前缀、工具定义和 JSON 模式相同，使用上轮提供方返回的实际 `prompt_tokens`，再加新增消息的 UTF-8 字节数及 512 余量；前缀改变则退回全量预留。这避免每轮把已经测量过的中文上下文继续按“一字节一个 token”预留。收到响应仍按提供方三项 token 数检查累计实际用量；产品/角色保持 24k，评分为保留关键作品提高到 104k，剩余预算不足仍拒绝下一次调用。模型 trace 的 `promptBudget` 记录预留数和依据，运行时版本为 `first-shift-agent-v2`。仅评分结构/引用校验允许一次有界修复；网络、限流、超时、响应截断及未授权工具错误不重试。两次评分共用原来的 60 秒截止时间和累计预算，不重置额度。fetch 即使忽略 AbortSignal，运行时也会按总截止时间返回超时；响应体卡住同样受限。

错误始终有 `code` 与 HTTP `status`。常见错误：未配置 503、模型不支持或参数无效 422、未授权工具 403、来源不存在 404、预算/循环/工具上限 429、上游协议/JSON/引用无效 502、总超时 504。错误已发生在 run 审计阶段时附安全 trace、实际已知 usage、model 和已生成的 configVersion，由 API 保存失败证据；请求前的配置错误不伪造运行事实。

`usage` 包括三项提供方 token 数、`modelCalls`、`toolCalls`、`budgetTokens`。未知用量的失败不冒充已计费准确值，模型调用次数仍保留。trace 包含可见模型输出及用量，以及工具名称、call ID、参数、来源 ID、状态、结果摘要、资料版本和结果 SHA-256；拒绝的调用也记录，执行数保持为零。正常返回的 trace 不含隐藏思维链。

`configVersion` 为规范化 JSON 的 SHA-256，材料包括运行时版本、mode、有效配置、安全提示词、预算、模型、端点、工具定义及冻结资料集。密钥不进入 hash；相同配置的工具顺序被规范化。后续修改未被这些材料覆盖的运行语义时，需提高 `RUNTIME_VERSION`。

## 角色权限与记忆

| 角色 | 工具许可上限 | 内部项目材料 |
| --- | --- | --- |
| manager | 全部三个 | brief/prd/review、决策、任务板 |
| developer | search/read | prd/review、任务板、已保存 Agent 配置 |
| designer | search | brief/research/prd |
| business | search/read | brief/research、决策 |
| mentor | search/read | 五篇文档、决策、任务板、笔记 |
| user | 无 | 无内部 brief、文档、业务指标或团队方案 |

角色使用独立团队沟通提示词，不继承校园助手的任务身份和强制资料引用指令。普通资源、交付和方案讨论仅依据既有共同事实，本轮不提供工具，即使模型擅自返回检索调用也会被拒绝。明确查询公告/校园资料事实，或紧接此前查询的简短事实追问，才提供该角色许可的工具。已有项目指标不需要校园 source ID；工具得到的事实继续严格验证来源。查询意图判断采用有限规则，复杂隐式查询可能需要明确说明要读取哪类公告。

后端传入 `project={...PROJECT_BRIEF,docs,decisions,board,agentConfig,notes}`，也兼容 state 嵌套的学习字段。运行时逐字段拷贝和截断，不展开任意对象。

所有同事共享 `product` 的 name/description/targetUsers/coreTask，以及 challenge、learnerRole、constraints、successDefinition、team、teamConstraints、businessContext、businessMetrics、feedbackMaterials。业务白名单包含阶段、现状、用户价值、团队目标、采用问题与方案备选；指标保留 cohortSize、漏斗人数/分母/比例、定义、次级指标、反馈样本和目标，直接使用课程原值，不重算或补造。字符串和数组分别限制长度，角色快照上限 36000 字节。每个角色按上表补入本人可见的学习文档。

教学用户仅收到公开产品背景、课程识别信息和自己的 persona；不接收内部 `docs.brief`、整个 persona 集合、业务漏斗、团队限制或配置。persona 字段限于 id/name/education/background/task/goal/experience/concern，后端可明确提供 `userPersona` 或 `persona`；缺省为首次使用产品、核对本科生课程助理报名的林同学。可提供简短 `userTask`。

历史来自 API 已按账户、课程、角色隔离的可信记录。支持 `{role:角色ID,speaker:user|assistant,content}`，也支持 API 转换后的 OpenAI `{role:user|assistant,content}`；只有显式 speaker 才视作 NPC 标签，避免 `user` 同时作为角色 ID 和消息身份产生冲突。过滤 system/tool 及其他 NPC；最多取近期 20 条、单条 2000 字符、共 12000 字节。模块不保留跨请求全局记忆。

角色首轮总 prompt 预留最多 16000 字节（含工具及余量）。超过时对角色文档、决策、笔记、任务板和较旧历史分级取首尾片段，保留共同产品/业务事实与当前问题，标注 `contextSelection.truncated`；不修改后端原记录。若只保留共同事实与当前问题仍无法容纳，返回 `ROLE_CONTEXT_TOO_LARGE` / 422，不靠提高 token 总额通过。

导师遇到明确要求完整代写时返回标明 `usage.source:local_policy` 的引导，调用数为零。正常反馈须通过 JSON 结构：反馈至多 500 字符、1–3 个问题各至多 200 字符、下一步至多 300 字符；拒绝完整可提交正文或异常格式。带教语义仍需教师复核。

## 六维证据评分

rubric 接受六项数组或 `{dimensions:[...]}`，ID 必须唯一；criteria 支持字符串和实际课程使用的字符串数组，保留 levels、evidenceTypes、evidenceRequirements。每维返回整数 0–4 或 null、解释、改进和真实 evidenceIds。模型不能指定额外字段、增减维度、给小数分或引用不存在 ID。

证据必须来自后端快照。主字段为 `type`，兼容旧 `kind`；`docKey` 规范为 `key`；兼容 `run→agent-run`、`role-conversation→role-message`、`decisions→decision-record`。排除过时、失败、历史导入及明确不计完成的记录。有效 agent-run 必须含正文、实际 trace、model 和 SHA-256 配置版本。ID 重复直接拒绝，不选择性覆盖。

当前 catalog 必备证据组如下；最终以传入 RUBRIC 为准：

| 维度 | 必备证据 |
| --- | --- |
| problem | brief 文档、baseline agent-run |
| research | research 文档、source-reference |
| agent | prd 文档、agent-config、candidate agent-run、tool-trace |
| evaluation | review 文档、evaluation-table、baseline 与 candidate agent-run |
| delivery | prd 与 retro 文档、role-message、decision-record |
| reflection | retro 文档、revision-record |

给分引用本身必须覆盖该维度全部必备组，且符合 evidenceTypes。缺组时模型只能 null；即使组在上下文中，给分引用遗漏其中一项也会被拒绝。`citationBindings` 按 type/key/mode/role 给出各必备组的真实候选 ID；候选存在不等于内容足以给分。没有任何可用完整证据组时本地返回六个 null，明确缺项，不虚构模型评分。

首次结构、未知引用或必备引用校验失败时，服务端列出各维具体问题和缺组的真实候选 ID，请模型基于同一证据返回完整 JSON，最多修复一次。修复结果再次通过完全相同的六维结构、分数、类型和引用校验；仍不合格则抛出原类错误。服务端不补造引用、不改分数，也不把坏 JSON 本地修补成“通过”。失败审计保留 `assessment_validation` 事件、调用次数和累计实际用量。

### 长档案裁剪

最多 80 条有效候选证据、规范化输入总量最多 1.5 MB。评分 payload 上限为 88000 UTF-8 字节，独立累计预算为 104000 tokens。五篇各约 4000 字中文作品约需 60 KB；五组 baseline/candidate 及工具/来源等记录的压力样本在去重后约需 86 KB，因此保留 88 KB 容量，另留指令和输出余量。这是上限，不会将短资料填充到该大小。

先保留完整规范化 rubric 和关键作品：每篇 document 独立最多 4000 字符，agent-config 6000，evaluation-table 4000，decision-record/revision-record 各 2000。文档在此上限以内全文传入，其他记录再长也不会把它裁成几十字。超长字段保留首尾和原始长度，并标明 `truncated`、`contextSelection.reason:system_context_limit` 及具体 `truncatedFields`。

其余正文按 1200/600/300/120/60 字符逐步压缩，role-message 起始最多 600 字符；每轮关键作品额度保持不变。trace 摘要最多 240 字符，预算紧张时移除评分副本中的参数、call ID、资料版本及 hash，保留工具名称、状态、source IDs。完全相同的已出现日志用 `traceRefs:{evidenceId,eventIndex}[]` 引用已保留的 trace，事件序号从 0 开始；不凭相似文本合并不同日志。日志压缩单独标明 `traceCompacted`。所有真实证据 ID、类型、文档 key、run mode、配置版本仍保留，原始正文和完整 trace 在后端不变。

提示词明确不得因系统裁剪扣分、统一给中档分、设置分数上限，或要求学生重新提交/公开已保存内容。可见实质证据足够时正常评分；确实无法判断的维度为 null，解释系统上下文限制，由教师查阅已保存全文。系统裁剪不是学生缺项判据，实际必备证据不存在或引用不合格仍严格拒绝给分。短文档配长角色历史、五篇约 4000 字作品和五组运行/来源记录均有回归测试。若压缩次要资料后仍放不下，返回 `EVIDENCE_TOO_LARGE` 并明确是系统容量不足，不继续缩短关键作品。

返回始终 `provisional:true`，summary 包含“临时教育反馈，供教师人工复核”；有裁剪时统一说明系统限制、不代表学生未提交且不应据此扣分。不给职业录用判断，不使用字数、关键词或文风作为能力分。

## 集成交接

- Halley / 课程：004/005 为本科生旧与更新通知，006 为同名研究生通知，007 为可控读取故障，008 为截止时区缺失；微课和五天任务可直接引用这些稳定 ID。产品业务白名单对应现有 PROJECT_BRIEF，新增业务字段需明确加入运行时白名单及角色测试。
- Herschel / 后端：按 `type` 使用 agent-run、role-message、agent-config、tool-trace、source-reference、decision-record、evaluation-table、revision-record；文档携带 docKey。仅成功且未过时的 run 计入评分，工具失败仍按 trace 的真实状态说明。历史先在查询层隔离，再转换为 OpenAI 消息。
- 主代理：统一展示教学属性，负责真实模型、模型费用、账户存储、部署及完整五天流程验收。本 Agent 任务没有可直接向这些子代理发消息的接口，交接通过本文供主代理转达；已读取当前 catalog 和 API 对齐字段，不宣称已发送跨代理消息。

## 验证与尚未覆盖的边界

```sh
node --test tests/platform-agent.test.mjs
node --check platform/agent.mjs
node --check platform/tools.mjs
```

协议测试覆盖实际搜索→读取→清单→最终回答、baseline/candidate 差异、角色权限与真实后端历史格式、可信课程业务背景、导师边界、用量/hash、循环/工具/token/超时限制、坏参数、未知模型、密钥回显、恶意工具内容、来源校验及评分无效引用。测试 fetch 提供方均为本地替身，未读取 `.env` 或真实调用模型。

本次角色预算与 baseline 修复：Node 24.19.0 下 Agent 测试 68/68 通过，无跳过。新增覆盖普通业务讨论零工具、无谓检索被服务器拒绝、长角色上下文裁剪、四轮公告查询在累计 21300 个替身 tokens 下成功、实际余额不足仍拦截，以及 baseline 不暴露内部编号且拒绝伪造具体引用。此前不写报告的语法及既有回归检查为 86/86 个命令组通过；本次未重新扩大回归范围，API 写盘测试未执行。

已读取获准的 `.tmp/live-platform-flow.log`、`.tmp/live-platform-result.json`、流程脚本及 r2 日志。第 5 天角色失败日志没有实际 token/工具轨迹；离线回放确认旧估算在累计替身用量 9500 时会提前挡住下一轮。r2 baseline 的可见输出包含 `SIM-NOTICE-XXX` 示例，被来源校验拦截，已通过移除 baseline 工具提示词根源修复。两个修复均待主代理加载最新模块后重跑真实链路；本任务未自行 live 调用。

集成方此前报告真实验证：baseline 1 次调用 / 431 tokens；candidate 4 次调用 / 4 个工具 / 7578 tokens，记录在 `.tmp/live-agent-check.json`。本任务未读取该记录。之后已调整教学回答策略、角色快照、历史和评分裁剪；此前验证不能证明这些最终改动的 live 行为，需由主代理复验。

项目全量脚本会写 `.tmp/verification/all.json`，API 测试会建立 SQLite 文件；本任务只授权四个文件写入，因此不能直接运行这些会产生额外文件的命令。可使用不写报告的等价语法/历史测试检查，完整 API 与 live 验收由集成方执行。

当前来源为固定教学资料，搜索不含向量检索或真实学校数据接入。来源 ID 校验保证出处实际出现，不能证明回答每句话与原文语义一致；导师长度/格式限制同样不能替代教学审查。评分依据裁剪后的当前证据，完整材料和能力判断须人工复核。账户隔离、数据保存与对外发布由 API/部署层实现，模块级协议测试不等同于公开平台端到端验收。
