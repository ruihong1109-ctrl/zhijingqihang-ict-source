# v16 真实后台定时简报：独立部署可行性审查

审查日期：2026-10-14，Asia/Hong_Kong。范围：hosting 运行结构、Sites 发布契约、云端触发与验收。仅新增本报告；未修改应用、打包资源、启动服务器、创建 schedule 或执行部署，未读取环境文件或密钥内容。

## 1. 关键结论与阻塞

**现有 Sites 站点可承载资讯任务的数据库与执行函数，但当前检出的托管源码和构建产物没有后台定时触发入口。仅交付执行函数、Node ticker 或 run-now，不能宣布线上定时简报开放。**

- 公网运行 Cloudflare Worker + D1；`server-platform.mjs` 是本地 Node 服务，不是 Sites 发布入口。案例线的本地 ticker 不会自动进入公网运行生命周期。[E2–E5]
- Worker 源码仅导出 `fetch`；Vite 托管配置没有 Cron 声明。已有生成配置 `hosting/dist/server/wrangler.json:1` 的 `main=index.js`、`triggers={}`、D1 绑定 `DB`，其数据库 ID 为本地占位值。生成配置不能证明线上已注册触发器。[E3–E5]
- Sites 官方随插件提供的契约明确支持“站点关闭时，由关联云端 automation 调用已授权 writer 更新持久数据”。文档没有承诺 `.openai/hosting.json` 接受 Cron 字段、发布时注册 Worker Cron，或透传 `scheduled` 事件。**当前证据不足以把直接添加 `scheduled` + `triggers.crons` 视为可发布方案。**这是 Sites 契约缺口，不是对 Cloudflare 原生 Cron 能力的否定。[S1–S3，P1]
- 本会话工具目录没有 Sites `get_site`、`create_schedule`、保存/部署版本或运行环境管理工具；无法核验线上关联 automation、可用频率、机器访问或现有触发器。一般 Codex 本地 automation 工具不能替代 Sites 的生产云端 scheduler。[T1]
- 2026-10-14 03:05 UTC，单次 HTTPS HEAD 探测主站 `platform-release.json` 返回 Cloudflare HTTP 403；停止重试。线上版本及外部机器访问本次未核验。该结果不证明网站不可用，也不证明将来的云端调用必然失败。[T2]

**最小方案：保留当前 Sites、D1 和案例模块，新增一个严格授权的服务器扫描入口，接一个全站云端周期触发器。优先核验 Sites 原生关联 schedule；若其频率或无人值守访问不满足要求，改由独立云端 Cron 经 HTTPS 调用同一个扫描入口。两条路径均须取得真实自动发生的执行证据后开放案例。**

## 2. 采用最新交接接口

本次审查采用统筹在本聊天确认的实际交接：

| 项目 | 采用值 | 证据状态 |
| --- | --- | --- |
| 案例 | `caseId=ai-news-assistant` | 用户本轮明确确认；与现有契约案例 ID 一致 |
| 单次扫描 | `runNewsScheduler({env,now,limit})` | 用户本轮明确确认；具体模块路径和 `now` 类型待案例 HANDOFF |
| 本地 ticker | `startNewsScheduler({env,intervalMs,onError}) => stop` | 案例线负责；本报告不开发、不接线 |
| DDL | `platform/news-training.sql` | 用户本轮明确确认；当前检出目录尚无该文件，不虚构 SQL 审查结果 |
| 时区 | `Asia/Hong_Kong` | 用户本轮明确确认；数据库时间按 UTC 保存 |

当前 `docs/v16/CONTRACT.md:45,53,59` 仍写 `Asia/Shanghai`、`runDueNewsSchedules`、`news-schema.sql`。本报告以上述新交接为准；由统筹更新契约并在整合时核对实际导出，不按旧名称猜测接口。[E1]

## 3. 当前实际运行与发布结构

```text
本地开发：server-platform.mjs → platform/api.mjs → 本地 SQLite

Sites 发布：
dist/platform* + platform/*.mjs
  → prepare-platform-hosting.mjs
  → hosting/public + hosting/runtime/platform
  → hosting 的 Vinext / Sites / Cloudflare 构建
  → dist/client + dist/server/index.js + dist/.openai/hosting.json/迁移
  → Sites 原生保存版本、部署
  → 平台 dispatch → Worker fetch → Vinext API route → handlePlatform → D1 DB
```

hosting API route 从 `cloudflare:workers` 获取环境并固定 `AUTH_MODE=sites`；当前传入的上下文为 `{}`。业务 API 的写请求先验同源，再要求登录身份。后台调用不会天然拥有学生 cookie 或 dispatch 用户身份，不能直接调用普通学生 run-now 路径来承担全站扫描。[E3，E6]

`hosting/build/sites-vite-plugin.ts:173–188` 将 manifest 与 Drizzle 迁移复制到发布产物；Sites 存储契约说明线上迁移由原生发布流程应用。新 DDL 应由统筹追加正式迁移及 journal，沿用原 D1；`DB` 逻辑绑定及本地占位 ID 不提供外部 Worker 访问托管 D1 的凭据或权限。[E7，S4]

当前发布入口是 **hosting 中的新站** `appgprj_6acafc00f3888191864b6e27b2ee661d`，根 `.openai/hosting.json` 是旧站身份，不可混用。[E4，E8]

最后一份已记录发布回执为 v15 / Sites 第10版 / 环境修订4 / `succeeded`，主站 [职场前传](https://first-shift-academy.ruihong1109.chatgpt.site/platform.html)，旧 [简历入口](https://first-shift-pm-lab.ruihong1109.chatgpt.site/) 跳转同一主站。该结论来自仓库回执，本次未通过线上原生工具刷新。README 发布小节仍有第9版/v14旧文字，当前版本判断采用 CURRENT 与 v15 回执。[E8–E9]

## 4. 最小线上集成方案

### 4.1 两条触发路径共用的 hosting 扫描入口

由统筹实现独立机器入口，建议形状为 `POST /internal/news-scheduler/tick`，具体路径由整合确定。这是 hosting 接线建议，不是要求案例线重复实现模块。

1. 入口验证专用机器授权，然后调用案例线 `runNewsScheduler({env,now,limit})`。`env` 来自 Worker 绑定；`now` 来自可信服务器时钟，类型按实际导出契约；`limit` 由服务器限制，首次验收取小批量。
2. 全站扫描从 D1 中已由用户确认并启用的任务选取待执行项。调用方不能提交任意 `userId`、覆盖执行时间、模型地址或密钥。案例线已有的唯一执行记录、抢占/租约、暂停/删除与失败策略继续由其模块负责。
3. 公网站点的扫描入口必须自行授权。可采用服务端专用 bearer 或 HMAC，名称例如 `NEWS_SCHEDULER_TOKEN` 仅为建议；通过支持的机密配置通道提供，不进入 manifest、客户端、schedule 提示词或证据。保留普通学生 API 的同源和登录检查。
4. Sites 的 `OAI-Sites-Authorization` 是平台服务访问能力；文档明确其不提供访客身份，也不能替代此公网站点跨用户扫描的应用授权。需要另外验证机器入口权限与合法无交互获取访问方式。[S3]
5. 入口应等待有界批次完成并返回计数、批次关联 ID 与可解释失败；不返回学生简报正文或密钥。不要返回 202 后依靠无限后台计时。若批次超过请求时限，降低批量或另用受支持的持久作业机制；后续周期重扫到期任务。
6. 保存服务器触发时间、来源、批次关联 ID、实际开始/完成时间及状态；任务运行记录能追溯到该批次。手动触发验证记作机器入口预检，学生 run-now 保持 `manual`。

### 4.2 路径 A：Sites 原生关联云端 schedule

这是当前 Sites 文档明确提供的关闭页面后更新路径。[S2]

- 由具备 Sites 工具的统筹读取主站 `get_site`，确认 active、ownership、audience 和 `automations`。复用同用途现有 schedule；缺失/null 元数据需先解决，不能当作没有 schedule。
- 创建或更新一个覆盖全站到期任务的周期扫描，不为每位学生建立站主 ChatGPT schedule。学生时间、时区及启停留在应用 D1，由扫描函数决定哪些任务到期。
- 核验支持的最小间隔、时区、运行时限、重试、并发、运行历史与失效通知。文档没有给出这些数值；不得默认支持每分钟，也不得许诺整点立即完成。
- 新的云端任务必须能独立获得 writer 的合法访问，不能依赖本聊天临时令牌、站主打开的浏览器或本机。若采用 Site MCP 工具，需要新增 `mcp` capability、托管 endpoint、连接与服务端权限校验；当前 manifest 没有 MCP 声明。MCP 是一种访问路径，不是定时器本身。[S2，S5]
- 发布后的 writer 先以实际无人值守访问进行一次预检和持久化读回；再等待一次真实计划触发，补齐本项目要求的后台定时证据。前者验证访问准备，后者验证定时执行，不能互相替代。

**可部署条件：Sites schedule 的已核实运行频率满足产品承诺，并且合法云端调用、持久化和实际计划触发均通过。当前本会话无法核验或创建它。**

### 4.3 路径 B：独立云端 Cron → Sites 机器扫描入口

若 A 无法满足频率或无人值守执行要求，最小工程替代是一个独立 Cloudflare Worker Cron，仅负责定时 HTTPS 调用上面的机器入口，等待响应并记录关联 ID；案例与数据库仍在 Sites。

- Cloudflare 原生方案要求 Worker 的 `scheduled` 处理器和已注册 `triggers.crons`；可用每分钟扫描作为设计起点，实际间隔必须按任务规模与预算确认。Cron 用 UTC，学生计划采用 `Asia/Hong_Kong`，应由应用转换并保存到期时间。[P1]
- 该 Worker 必须部署到统筹有合法控制权的云端账户；需要实际账户、Worker 配置/部署与机密管理能力。本次没有这些可用管理工具或已确认账户授权，不能把方案描述为已经可直接发布。
- 外部 Worker 仅保存最小机器访问授权，不持有模型密钥，不直连 Sites D1，不复制教学业务模块。不需要假设可以给它绑定 Sites 托管数据库。
- 外部云端调用必须实际穿过 Sites dispatch/WAF 并取得应用 JSON 响应。若得到验证页或 403，先解决 Sites 支持的服务访问通道；不复制浏览器 cookie、伪造访客头或绕过 WAF。当前本机 403 使这一项成为必须实测的部署门槛。[T2，S3]
- 对请求超时、非 2xx、批次失败和积压设置记录/告警；重叠调用依赖数据库的幂等与租约。外部 Cron 成功但业务批次失败，应保留两个层次的结果。

**可部署条件：独立云端账户的部署与定时权限、Sites 合法机器访问、应用授权和实际闭页执行全部具备。若无法获得 Sites 机器通道，B 同样不能宣布可用。**

### 4.4 直接给 Sites Worker 加 scheduled：待平台明确支持

如果 Sites 后续确认可以注册/透传 Cloudflare Cron，并能以支持的工具读回触发器，则统筹可在原 Worker 入口增加 `scheduled`，直接调用 `runNewsScheduler`，复用同一 DB 和模型环境，省去 HTTP writer。

需平台明确回答：Cron 声明字段与位置、部署是否保留它、事件如何抵达此 Worker、scheduled 中 DB/服务端机密是否可用、重试/时限/日志、停用和回滚方式。仅在生成的 Wrangler 配置中出现 Cron 不足以证明 Sites 部署采用它；不要手改 `hosting/dist` 后把本地通过当线上成功。

普通 Worker 的 `scheduled` 会等待返回的 Promise，官方也支持 `ctx.waitUntil`；HTTP 请求的 `waitUntil` 在响应/断连后仅延长有限时间，并不提供未来唤醒。Workers 的 `nodejs_compat` 也不能将此部署变成常驻 Node 进程。[P2–P3，E3–E5]

## 5. 主代理需要 hosting / Sites 支持的具体点

| 支持项 | 最小要求 | 本次状态 / 风险 |
| --- | --- | --- |
| 案例运行模块 | 同步后的 hosting runtime 能导入实际 `runNewsScheduler`，无 Node 专用数据库依赖 | 待案例提交与统筹整合；不重复开发 |
| D1 迁移 | 将 `news-training.sql` 追加为正式迁移及 journal，保留 DB 和旧数据 | 当前 journal 到 `0005`；新迁移未见于本次检出 |
| 服务端运行环境 | DB、新闻获取及模型配置在云端执行入口均可用，缺失时如实失败 | 未读取密钥；线上新入口未核验 |
| 无人值守访问 | 新云端任务能合法访问 writer，并通过应用机器授权 | 公网写端点需自己授权；本机探测403 |
| 周期触发 | A 的原生云端 schedule，或 B 的独立托管 Cron，二选一先接通 | Sites 工具不可用；直接 Worker Cron 支持未确认 |
| 时效与容量 | 明示扫描间隔与允许延迟，limit/超时/预算与任务量相容 | 不假定分钟级频率或准点 SLA |
| 运行证据 | schedule/trigger ID、enabled 状态、自然发生的 invocation、D1 执行记录与简报关联 | 尚未取得 |
| 停用/回滚 | 可停止云端触发器；案例任务暂停/删除生效；Worker 回退不撤销已应用迁移 | 待统筹设计并验收 |

静态资源打包由主代理继续处理；本报告没有更改 `prepare-platform-hosting.mjs`、hosting 入口或迁移文件。

## 6. 可执行的验收步骤

以下由统筹在整合、发布后执行。本次未执行这些会写数据库的步骤；仅用隔离测试用户与其已确认任务，不改既有用户任务。

1. **发布与触发配置读回。** 保存原生部署终态、源码 SHA、主站 URL、环境修订和新迁移回执；读取 cloud schedule/trigger 的 ID、enabled 状态、实际间隔与下一次触发时间。新 Cron 配置传播可能需要最多15分钟，验收时间窗应在配置生效后开始。[P1]
2. **机器入口与权限预检。** 用实际云端执行身份调用 writer，读回其测试任务运行记录；未授权/错误授权应拒绝且不创建批次。确认不用学生 cookie、没有伪造身份头，也没有在请求或输出暴露机密。此步骤只能证明访问与执行接线，不能算计划触发验收。
3. **真实关闭浏览器试验。** 隔离测试用户在 UI 主动确认一个未来任务，记录 caseId、任务 ID、Asia/Hong_Kong 展示时间和 UTC 到期时间。关闭案例与平台标签页；停掉本地 ticker/测试服务器，确保窗口期间没有页面刷新、run-now、手工 tick 或浏览器轮询。等待真实云端计划触发。
4. **先看服务器证据，再重新打开页面。** 在重新打开 UI 前取得云端 invocation 与对应 D1 完成记录，包含服务器开始/完成时间、到期时间、触发来源、批次/运行关联 ID。重新登录后同一用户能读到持久化简报、真实来源 URL/日期和运行轨迹；页面 GET 不应导致补跑。需要有在重新打开页面前已提交数据库的完成时间证据。
5. **下一次计划与幂等。** 等待另一次自然周期；同一到期实例只有一份逻辑成功简报。再用受控重复/重叠机器调用验证租约和唯一性，把该项标为幂等测试，不混入自然定时证据。
6. **暂停/删除/改时区或时间。** 用新的隔离任务验证尚未开始的任务在暂停/删除后不再运行；改时间后旧到期实例按案例既定策略处理。对已经抢占执行的任务，明确记录取消策略和实际结果。
7. **失败与恢复。** 在隔离测试环境制造新闻获取/模型失败、超时或机器授权失效，观察失败状态、有限重试与告警；恢复后下一扫描按策略补偿，不能出现伪成功或重复简报。停止扫描再恢复时，验收到期积压处理与预算上限。
8. **用户隔离和历史兼容。** A 用户不能读 B 用户简报或改变其任务；旧校园助手课程、邮箱/ChatGPT 登录、学习恢复与旧简历跳转仍有效。所有写测试限定于隔离用户；不以全库清理结束测试。

验收证据至少形成三组：部署/配置回执、云端自然触发记录、D1 简报/失败记录与 UI 读回。只有三者关联成功，才能将“浏览器关闭仍后台执行”标为通过。单独 schedule 保存成功、Node ticker 测试通过、手动 run-now 成功或本地 simulated scheduled 都不满足此门槛。

## 7. 证据索引与官方来源

仓库行号按本次检出快照记录；以下链接指向实际读取文件。

| 编号 | 证据与行号 | 支持的判断 |
| --- | --- | --- |
| E1 | [v16 CONTRACT](<LOCAL_PROJECT_PATH>)，30–61 | 学生路由鉴权；独立案例；后台调度要求；当前文字与最新交接差异 |
| E2 | [Node 入口](<LOCAL_PROJECT_PATH>)，13–18、62–67 | 本地 DB、AUTH_MODE=local、loopback listen |
| E3 | [Worker 入口](<LOCAL_PROJECT_PATH>)，6–43；[API 适配](<LOCAL_PROJECT_PATH>)，1–8 | fetch-only；Vinext 转发；Cloudflare 环境与 Sites 模式 |
| E4 | [新站 manifest](<LOCAL_PROJECT_PATH>)，1–5；[旧站 manifest](<LOCAL_PROJECT_PATH>)，1–6 | 新站 D1 DB、无 static；旧站身份独立 |
| E5 | [Vite 配置](<LOCAL_PROJECT_PATH>)，19–39、65–109；[已有生成配置](<LOCAL_PROJECT_PATH>)，1 | Worker main、nodejs_compat、local D1 占位；无 Cron；只提取配置结构未输出 vars |
| E6 | [API 权限](<LOCAL_PROJECT_PATH>)，68–69、358–377 | 写请求同源；数据库检查；requireAuth |
| E7 | [构建同步](<LOCAL_PROJECT_PATH>)，25–35；[Sites 构建插件](<LOCAL_PROJECT_PATH>)，173–188；[journal](<LOCAL_PROJECT_PATH>)，40–46 | 业务模块复制与路径改写、部署 metadata/迁移复制、当前到0005 |
| E8 | [hosting README](<LOCAL_PROJECT_PATH>)，3–9、26–47；[部署说明](<LOCAL_PROJECT_PATH>)，19–29 | 官方构建、生成产物、追加迁移；Git推送不自动发布 |
| E9 | [CURRENT](<LOCAL_PROJECT_PATH>)，3、27–37；[v15 回执](<LOCAL_PROJECT_PATH>)，3–7、22–34；[README](<LOCAL_PROJECT_PATH>)，65–70 | 最后记录版本、站点与部署终态；README局部旧文字 |
| E10 | [AGENTS](<LOCAL_PROJECT_PATH>)，14–20 | 范围、协作、保留改动与机密边界；本轮任务限定只写报告 |

Sites 来源是本机官方插件提供的技能与参考文档。审查期间缓存从1.0.1切换到1.0.0，已重新定位并核对以下当前存在的1.0.0文件；影响本结论的定时、服务访问和 manifest 契约一致。

| 编号 | 官方插件文件与行号 | 支持的判断 |
| --- | --- | --- |
| S1 | [Sites SKILL](<LOCAL_PROJECT_PATH>)，72–95、156–158 | manifest 字段契约、Workers运行环境、定时更新参考入口 |
| S2 | [Recurring Updates](<LOCAL_PROJECT_PATH>)，3–28 | 无人值守writer、cloud task、关联automation、get_site/create_schedule、运行读回 |
| S3 | [Identity and Secrets](<LOCAL_PROJECT_PATH>)，23–33 | 平台服务访问与应用授权分别验证；公网站点writer独立授权 |
| S4 | [Storage](<LOCAL_PROJECT_PATH>)，7–20 | D1逻辑绑定由Sites连接；发布应用迁移；追加迁移且应用请求不建表 |
| S5 | [Site MCP server](<LOCAL_PROJECT_PATH>)，7–23 | 托管MCP声明、endpoint、调用方身份、发布连接与实际调用核验 |

仅查阅以下 primary 官方网络来源，未使用二手教程；原生 web 检索成功，未触发502/503/504检索降级。T2是针对实际站点的一次只读HTTPS可达性探测，与搜索服务状态无关。

| 编号 | 官方来源 | 支持的判断 |
| --- | --- | --- |
| P1 | [Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) | scheduled + Cron配置、UTC、分钟字段、传播等待与本地模拟测试 |
| P2 | [Cloudflare Scheduled Handler](https://developers.cloudflare.com/workers/runtime-apis/handlers/scheduled/) | scheduled入口、env绑定、返回Promise/waitUntil与调用状态 |
| P3 | [Cloudflare Workers Limits](https://developers.cloudflare.com/workers/platform/limits/) | CPU与墙钟时间分别受限；HTTP断连后waitUntil有限；具体Sites额度需平台确认 |

- **T1：** 本轮 `ALL_TOOLS` 工具元数据筛选 Sites 原生读站、创建schedule、部署与环境管理工具，匹配结果为空。未调用任何创建/发布/环境变更工具。
- **T2：** 单次 `curl --head --location --connect-timeout 8 --max-time 15` 到主站 `/platform-release.json`，返回 `HTTP/2 403`、`server: cloudflare`、响应日期 `Wed, 14 Oct 2026 03:05:04 GMT`。不在报告保存cookie或验证页；未重试、未绕过。

## 8. 审查交付状态

结构与契约审查已完成；线上scheduler仍未接通/未核验。本报告只给出可实施的接线方案与上线门槛，不代表v16发布成功。下一步由统筹核验 Sites 原生schedule及机器访问能力，据此选择 A 或 B，整合现有案例导出与追加迁移，再完成自然定时验收。
