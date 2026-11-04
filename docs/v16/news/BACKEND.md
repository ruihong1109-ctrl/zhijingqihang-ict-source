# AI资讯助手后端与确定性调度

日期：2026-10-14。案例ID `ai-news-assistant`。本模块仅在独立开发工作树和隔离测试库验证，未发布、未访问生产数据库、未向第三方发消息。

## 接线合同

父API完成既有会话、CSRF与同源校验后调用：

```js
import {handleNews} from './news-api.mjs';
return handleNews(request, env, {user: {id: authenticatedUserId}});
```

只取可信 `ctx.user.id`。客户端请求中的用户ID无效。`env.DB` 使用原有 D1/Node24 SQLite `prepare/bind/first/all/run/batch` 合同；父API统一返回JSON错误。迁移须在外部对目标环境显式执行 `platform/news-schema.sql`，处理器和独立调度脚本不迁移生产库。用户、任务、简报关联使用外键，任务软删除保留执行记录和作品证据。

前缀 `/api/platform/news`：

| 方法/路径 | 输入 | 输出 |
| --- | --- | --- |
| GET `/sources` | 无 | `sources,timezone,destination,scheduler` |
| GET `/items` | `?topic=AI&windowHours=24` | `items,trace,window,insufficient` |
| POST `/ask` | `{message,topic?,windowHours?}` | `{brief}`，真实检索/阅读/模型摘要并保存本人站内简报，`trigger:query` |
| POST `/previews` | `{message}` 或 `{config,taskId?}` | `{preview,trace}`；含糊输入 `{clarification,preview:null}` |
| POST `/tasks/confirm` | `{previewId,confirmationToken}` | `{task,duplicate}` |
| GET `/tasks` | 无 | `{tasks}`，不含已删除任务 |
| GET `/tasks/:id` | 无 | `{task,runs}` |
| PATCH `/tasks/:id` | `{action:'pause'\|'resume',revision?}` | `{task}`；旧版本409 |
| DELETE `/tasks/:id` | 可选 `{revision}` | `{deleted:true,id}`；旧版本409 |
| POST `/tasks/:id/run` | `{}` | `{brief,run}`，`trigger:'manual'` |
| GET `/briefs`、`/briefs/:id` | 无 | `{briefs}`、`{brief}`，仅本人记录 |

结构化配置：

```json
{"topic":"AI","time":"08:00","timezone":"Asia/Hong_Kong","frequency":"daily","windowHours":24,"sourceIds":["arxiv-ai","huggingface"],"destination":"in_app","missedPolicy":"skip"}
```

`windowHours` 为1至168小时。第一期只支持每日、香港时区和站内结果；没有邮件、短信、第三方消息或任意URL字段。GUI创建/编辑仍须经过预览和确认，编辑额外绑定原任务版本。preview拥有10分钟有效期与随机确认凭证；重复确认返回原任务；相同本人活跃/暂停配置返回同一任务。LUI明确语句先受时间语义约束，再由真实模型抽取并经服务端规范化，时间和窗口不一致会拒绝；缺时间、近似时间、选择式时间、工作日/周末和取消表达先澄清，不由模型猜时间。模型未配置时明确503，GUI预览仍可运行。

Task字段包括 `id,caseId,status,config,revision,nextRunAt,lastRunAt,lastError,createdAt,updatedAt`。Run含 `trigger:'manual'|'scheduled'` 与 `status:'running'|'succeeded'|'failed'|'skipped'|'cancelled'`。Brief含 `status:'success'|'insufficient_news'`、摘要、原来源列表、时间窗口、tool/model trace与model用量。没有新资讯时生成明确的不足说明，`model:null`、`items:[]`；成功完成检索流程的run为 `succeeded`，不声称模型生成了该说明。

所有模型调用共用既有 `Storage.reserveAI` 日预算；LUI、问答、手工试运行和真实定时模型摘要均传本人owner。默认本人30次/日，全站200次/日，可由既有AI预算环境变量配置。另有资讯feed10次/分钟、preview10次/分钟、ask5次/分钟、手工run5次/分钟；最多保留20个未删除任务。scheduled不会绕过模型日预算。

## 真实公开资讯与Agent

少量固定公开源：

- [arXiv AI RSS](https://rss.arxiv.org/rss/cs.AI)，论文更新；保留原论文链接与条目发布日期。
- [Hugging Face博客RSS](https://huggingface.co/blog/feed.xml)，模型、产品与工程文章；该官方公开渠道亦包含社区作者文章，引用以实际原文为准。

只向这些固定feed及许可发布者的 `/blog/`、`/abs/`、`/html/` 原文地址发HTTPS GET。拒绝用户任意链接、凭据、端口、查询串、片段、IP/仿冒主机和跨源重定向。RSS实体/DOCTYPE拒绝；正文限制大小、12秒读超时；正文清除脚本、样式与导航。Hugging Face优先读取 `<main>`，避免把正文里的推荐模型卡当整篇文章；ID含发布者namespace，避免同slug冲突。

时间窗口由服务端实际执行时刻计算，过滤未来条目、过期条目、同URL重复。检索最多保存20条结果；单次简报最多5条，按最多3条实际读取内容整理。工具trace有真实URL、时间、结果数量、读字符数和内容hash；模型trace只有可见模型标识、调用状态和token用量，不保留隐藏推理或凭据。读取原文失败时明确 `feed_excerpt_only`，不声称阅读成功。模型只返回摘要和完整 citedItemIds；服务端校验ID属于本轮实际读取项，兼容正文中能唯一映射到已列出来源的短别名并规范为完整ID，正文缺少引用时由服务端附加来源ID。未知或有歧义的引用、自创URL仍拒绝。未读取部分不由模型补造。

服务端复用接口：

```js
import {callNewsModel,runNewsAgent} from './news-agent.mjs';
const reply = await callNewsModel({env, messages:[{role:'system',content:system},{role:'user',content:input}], json:true, trace:[], userId});
// reply => {content,model,usage,trace}
const brief = await runNewsAgent({env,userId,message,config,now:new Date()});
import {readNewsEvidence} from './news-store.mjs';
const evidence = await readNewsEvidence({env,userId,limit:30});
// 本人数据库证据 {items,tasks,runs,briefs,actions}，actions为实际confirm/edit/pause/resume/delete。
```

模型使用现有 `DEEPSEEK_API_KEY`、`DEEPSEEK_MODEL`、`DEEPSEEK_BASE_URL`；仅官方HTTPS端点，支持现有 `deepseek-flash`、`deepseek-v4-pro`。最多40秒模型调用，要求完整finish reason、真实model与token usage。不读取本地env文件。教学review已由父API预留预算时可省略adapter的userId，避免双扣。

## 调度与取消

`runNewsScheduler({env,now:new Date(),limit?}) => {claimed,completed,failed,skipped}`。默认一次最多5个due任务，配置最多20个；只领取已经到期的active任务。D1/SQLite事务中的版本、到期时间和claim CAS防并发重复；同任务同scheduled occurrence唯一索引提供第二层保护。下次执行按香港每日时间计算。手工run和scheduled共享120秒持久化租约，手工run不改nextRunAt。暂停、删除、编辑立即取消旧running记录；Agent在外部调用边界检查取消，发布brief事务再次验证状态、版本和claim，晚到结果不能发布。

已完成scheduled简报记录每任务item去重，次日不重发同条资讯；manual试运行允许重看，用trigger区分。失败、错过、取消有持久化run记录。服务重启后超时租约记录 `EXECUTION_INTERRUPTED`，不自动重跑同一次；超过宽限窗口记录 `MISSED_EXECUTION` 并跳到下一正常日，不逐日补发。恢复暂停任务从下一个尚未发生的时间执行。

调度环境配置：

| 变量 | 默认与范围 | 用途 |
| --- | --- | --- |
| `NEWS_SCHEDULER_ENABLED` | 仅字面字符串 `true` | 对外声明已有真实承载器；须承载器实际启用后才设置 |
| `NEWS_SCHEDULER_KIND` | `local-polling` | 真实运行方式标识 |
| `NEWS_SCHEDULER_INTERVAL_MS` | 15000，本地ticker1000至60000 | 本地扫描间隔 |
| `NEWS_SCHEDULER_SCAN_MINUTES` | 默认从interval换算，0以上至180 | 托管实际扫描周期，供UI说明延迟 |
| `NEWS_SCHEDULER_GRACE_MINUTES` | 15，整数15至180 | 允许因扫描造成的延迟，超过才skip |
| `NEWS_SCHEDULER_BATCH_LIMIT` | 5，整数1至20 | 单轮due任务容量 |

`sources.scheduler` 返回configured、kind、scanIntervalMinutes、graceMinutes、capacityPerTick、expectedDelayMinutes、maxDelayMinutes、maxDelayIsEstimate:true、uncongestedEstimateMinutes与中文expectedDelay；兼容字段maxDelayMinutes也仅为无积压估计，延迟估计是扫描周期加约2分钟执行时间，积压会增加等待，不能当分钟准点承诺。Sites最低每小时调度由统筹核实，建议其承载器配置scan60/grace120/batch20。全站多于单轮容量会积压，可能在后续轮次被missed policy跳过；上线前需统筹验证容量与监控。

本地服务启动可以接：

```js
import {startNewsScheduler} from './platform/news-scheduler.mjs';
const stop = startNewsScheduler({env:runtime,intervalMs:15000,onError:safeErrorHandler});
// 停服先await stop()，它drain当前tick，然后才能close owned DB。
```

独立脚本：

```sh
node --use-env-proxy --env-file=.tmp/platform.env scripts/news-scheduler.mjs --db .tmp/platform.sqlite --once
node --use-env-proxy --env-file=.tmp/platform.env scripts/news-scheduler.mjs --db .tmp/platform.sqlite --interval-ms 15000
```

脚本只读取已存在、已迁移的本地SQLite，使用实际wall clock，没有advanceclock。退出signal会等待当前tick收尾后关库；输出安全状态/计数，不打印凭据。不要同时误用独立脚本和服务器ticker来增加扫描量；即便两个进程运行，同一任务仍由DB领取保护。三任务回归夹具让首个模型等待50毫秒，证明后续任务按其实际领取时刻获取完整120秒租约，没有把单轮开始时刻误当全部任务起点。

根据[Cloudflare官方scheduled handler说明](https://developers.cloudflare.com/workers/runtime-apis/handlers/scheduled/)，Cloudflare Workers可由原生scheduled事件调用 `ctx.waitUntil(runNewsScheduler({env}))`，绑定同一D1并显式迁移；任务领取发生在服务端，不依赖浏览器页面打开。Sites需由统筹独立配置其真实云端调度入口与签名授权适配，本模块未改Hosting架构、未注册或发布任务。未接承载器时必须保持configured=false；UI可试运行，但不能说公开定时已启用。

## 验证与证据

开发采用先失败测试后实现。测试代码中的feed/model transport为可控协议边界夹具，SQLite、请求处理器、状态、事务与调度逻辑是真实运行。另执行公开HTTPS和真实DeepSeek核验，证据分开。

后端测试：`node --test tests/platform-news-api.test.mjs tests/platform-news-agent.test.mjs tests/platform-news-cli.test.mjs`。覆盖确认前不激活、token owner/有效期/重复、日期时区、来源URL限制、时间含糊澄清、预算和速率、重复任务、stale编辑/暂停/删除、并发claim、持久化失败、missed/grace120、重启恢复、cancel迟到结果、跨日去重、原文正文选取、namespace ID与CLI已迁移要求。

父线集成：`tests/platform-v16-news-integration.test.mjs`，覆盖原auth/CSRF、旧成果隔离、新案例状态、真实wall-time ticker、作品不可变回执。完整仓库回归使用 `node scripts/verify.mjs --all`。

2026-10-14首次实际RSS HTTPS均200；arXiv当时feed无item，HF过去7天5条。真实模型调用返回 `deepseek-flash`，2423 tokens；发现HF关联卡错误正文选择后用失败测试修复，后续真实结果见当前项目 `.tmp/news-evidence/real-backend-proof.json`。该证据使用隔离内存SQLite和synthetic owner，没有生产数据；scheduled测试仅把此隔离任务due设为当前实际时间，调度本身使用真实Date。父线另做实际创建时间到点的ticker/UI验收，本证据不替代它。


最新核验：后端28/28测试通过。香港时间修复后真实模型复测见 `.tmp/news-evidence/real-timezone-proof.json`（2026-10-14T03:29:03.908Z，香港11:29:03.908），1条资讯、deepseek-flash、3149 tokens，摘要正确使用香港窗口11:29。前一份real-backend-proof保留了初次UTC标签错误的历史输出；其manual/scheduled持久化证据有效，摘要时区以新proof和修复后的代码为准。完整仓库回归最新117/117组通过，日志 `.tmp/news-full-verification.log`。
