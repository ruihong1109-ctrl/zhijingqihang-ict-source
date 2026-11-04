# v16 Sites scheduler MCP 交接

日期：2026-10-14。本任务在 `codex/platform-v16-integration` 主仓库编辑以下四个新增文件；未提交、未发布、未读取环境文件或密钥、未访问模型或线上数据库。并行线的现有改动保留。

| 文件 | 职责 |
| --- | --- |
| `platform/news-scheduler-mcp.mjs` | 受保护的 stateless JSON-RPC handler、工具参数验证、计数投影、固定聚合 SQL |
| `hosting/app/mcp/route.ts` | `/mcp` 路由，从 `cloudflare:workers` 取环境，强制 `AUTH_MODE=sites` |
| `tests/platform-v16-scheduler-mcp.test.mjs` | 行为测试、内存 SQLite 聚合、hosting 路由边界测试 |
| `docs/v16/SCHEDULER-MCP-HANDOFF.md` | 本交接和待整合/发布验收步骤 |

## 1. 接口与信任边界

导出 `handleNewsSchedulerMcp(request, env, dependencies?) => Promise<Response>`；`dependencies` 仅有服务器测试注入点 `runNewsScheduler`，HTTP 请求不能设置它。

仅接受 JSON `POST /mcp`。单个请求 body 最多 8192 UTF-8 字节，按流实际字节数限制，不相信 `Content-Length`。拒绝非 JSON 和压缩 body。JSON-RPC ID 为 null、安全整数或最多128字符的字符串；拒绝 batch、未知 envelope 字段和未知参数。无 ID 的 notification 返回204空响应并忽略，不执行无法确认结果的扫描。

| RPC 方法 / 工具 | 参数 | 权限 | 返回 |
| --- | --- | --- | --- |
| `server/discover` | 省略或 `{}` | 不触发业务 | `supportedVersions:["2026-07-28"]`、`capabilities:{tools:{}}` |
| `tools/list` | 省略或 `{}` | 不触发业务 | 仅列出下面三个固定工具和严格 inputSchema |
| `news_scheduler_identity` | arguments省略或 `{}` | `AUTH_MODE=sites` 且有有效的注入 subject | 仅调用者自己的 `{subject}` |
| `news_scheduler_tick` | arguments省略、`{}` 或 `{limit:整数1..5}` | 有效 Sites subject 且精确命中服务端 owner 白名单 | `{claimed,completed,failed,skipped,serverTime}` |
| `news_scheduler_status` | arguments省略或 `{}` | 同上 | `{runs:{total,running,succeeded,failed,skipped,cancelled},serverTime}` |

`tools/call` 的 params 只允许 `name` 和 `arguments`。`userId/user_id/now/model/env/sql` 和其他多余参数均拒绝；没有任意工具执行、查询或 SQL 接口。所有工具结果包含一个 JSON text content block、相同的 `structuredContent` 和 `isError`。

`NEWS_SCHEDULER_OWNER_IDS` 为服务端逗号分隔的精确 Site-scoped subject；去掉配置项两端空白后逐项验证，匹配区分大小写。空配置、非法项、通配符、邮箱或非字符串配置全部拒绝敏感调用。不按 email、站点可访问权限、staff角色、平台数据库用户ID、`account_user_id` 或前缀匹配放行。身份工具不注册 owner，也不改变白名单。

**部署前必须保持现有 Sites dispatch 信任边界：直接绕过 dispatch 的公开 Worker 入口不能接收调用者自设的 `oai-authenticated-*` 头。** handler只在明确的sites模式解释注入subject；hosting始终强制该模式，不能用未认证的直连入口替代dispatch。identity返回的subject应在已核实owner的原发布聊天中经官方插件取得；普通访客取得自己的subject不构成调度权限。

## 2. 调度模块和状态读回

已只读核对案例 worktree 的 `platform/news-training.sql`、`platform/news-scheduler.mjs`，并追踪到实际定义 `news_runs` 的 `platform/news-schema.sql`。训练DDL仅定义训练状态、评审与提交表。status使用固定 `SELECT COUNT/SUM ... FROM news_runs WHERE trigger='scheduled'`；不读个人简报、任务配置、身份字段、异常、轨迹、模型结果，不写数据库，也不加载scheduler。空表返回零计数；缺迁移或数据库异常返回安全工具错误。

tick在参数校验和owner授权后才动态导入 `./news-scheduler.mjs`，调用真实导出 `runNewsScheduler({env,now:new Date(),limit})`。传入原服务端env并等待批次完成；不复制案例实现、不另建ticker或共享锁。`serverTime` 是该次服务器扫描时钟，status是查询开始时钟。tick只投影四个非负整数计数，并检查每项不超过limit及 `claimed=completed+failed+skipped`；其他结果字段一律丢弃。失败不回显原异常。

计数用于未来云端任务执行前后的聚合核验；status汇总是全体scheduled运行的累计数量，不能单独将某次增量归因于一个调用。单次tick中的 `failed>0` 或 `skipped>0` 是实际业务结果，云端任务需要据此报告，不因RPC成功而视为全部完成。

案例模块当前尚未整合进本主仓库。主代理需先整合完整案例模块及依赖，再运行既有 `scripts/prepare-platform-hosting.mjs`；该脚本会把本adapter及案例模块同步到 `hosting/runtime/platform/`。路由采用与既有API相同的runtime导入方式。未同步runtime前不声称hosting已构建；本任务未运行会改写共享runtime/public的prepare或build。

## 3. 错误约定

| 情形 | HTTP / RPC |
| --- | --- |
| 不是POST | 405、Allow:POST、`-32600`，id:null |
| 非JSON或压缩body | 415、`-32600`，id:null |
| body超过上限或非法Content-Length | 413、`-32000`，id:null |
| JSON/UTF-8/流读取失败 | 400、`-32700`，id:null |
| 非法envelope / batch / ID | 400、`-32600`，id:null |
| 未知RPC方法 | 200、`-32601` |
| 未知工具 / 非法参数 / limit超限 | 200、`-32602` |
| Sites模式未启用 / owner配置不可用 | 503、`-32002` |
| 未注入有效身份 | 401、`-32001` |
| 有效身份未命中owner | 403、`-32003` |
| 执行或计数验证失败 | 200、MCP `isError:true`，`{code:"SCHEDULER_FAILED",serverTime}` |
| status缺存储/迁移或读取失败 | 200、MCP `isError:true`，`{code:"STATUS_UNAVAILABLE",serverTime}` |

JSON-RPC错误不带原异常data；所有响应no-store，不添加跨域开放头。identity是唯一返回精确身份字段的工具，只返回本人subject。tick/status不返回个人内容、用户ID、owner名单、环境值或机密。

## 4. 两次部署与身份引导（主代理执行）

用户提供的最新只读云端证据：Sites schedule最小粒度是每小时，`linked automations=[]`；native get_site只可读取owner角色和account_user_id，不能由它推导Site subject。本任务未再次访问云端或创建任务。

1. **第一次发布，owner白名单保持空。** 整合案例及追加D1迁移、同步runtime，在当前hosting manifest保留原字段并加入 `capabilities:["mcp"]`。主代理发布后核验deployment成功及官方私有插件连接，发现/list可用。此时tick/status必须因空白名单拒绝。
2. **从原发布聊天读取本人身份。** 仅在已核实owner上下文，经Sites官方MCP插件调用 `news_scheduler_identity`，arguments为 `{}`。取得的subject仅保留在聊天工具运行内存；不写证据文件、manifest、源码、schedule提示词或测试。工具只给调用者本人subject，发布方据owner上下文判断应配置谁。
3. **配置后部署同一源码版本的新env revision。** 主代理通过官方secret env工具配置 `NEWS_SCHEDULER_OWNER_IDS`，再将第一次的同一版本部署到新envrevision，读回部署终态与修订号。无需第二次源码版本；这一环境部署完成后才进行owner tick/status预检。部署记录保存版本/修订/状态，不保存subject或secret值。
4. **先预检，再建立每小时关联云端任务。** 先用status读取聚合基线，再经受保护tick执行小批次，读status核对持久化变化；仅用获授权的隔离任务并与案例独有运行记录核对。真正后台定时验收必须来自关联任务自然触发：闭页、停本地ticker，取得云端invocation、D1已完成记录及随后本人页面读回，按 `SCHEDULER-DEPLOYMENT-REVIEW.md` 的验收步骤执行。

建议云端任务指令：每小时调用已连接的本Site工具，读取news_scheduler_status，调用news_scheduler_tick（limit最多5），随后再次读取status；核验持久化变化，报告failed/skipped或调用失败。不要调用identity获取其他用户或修改owner配置，不传用户/时间/模型/环境参数，不输出个人简报或机密。该任务尚未创建。

**频率与案例策略尚需协调：** 只读案例代码有15分钟过期宽限和单批limit5；Sites每小时触发可能让普通任意分钟任务在下次扫描时变为skipped，积压也可能过期。主代理与案例线需确定可兑现的时间选项、过期处理及容量承诺，再验收真实闭页定时；本adapter没有修改这些业务策略。

## 5. 验证与剩余工作

先写行为测试，缺导出时确认失败，再以最小边界实现确认25项行为失败，随后实现并通过全部行为。追加取消流异常回归先得到400≠413失败，再修复并通过。

命令：`node --test --test-reporter=spec tests/platform-v16-scheduler-mcp.test.mjs`。当前28/28通过，覆盖匿名/普通用户/禁用认证/空或非法配置/精确匹配、identity本人只读、恶意参数、方法、超限body与limit、可信时钟与原env、结果投影、错误脱敏、真实SQLite聚合与空表、路由强制Sites模式。测试未读取机密或访问模型。

仓库必需的 `node scripts/verify.mjs --all` 已完成，109/109命令组通过，包含本任务28项测试且无跳过；本轮使用Codex自带Node 24.19.0。常规验证报告位于忽略的 `.tmp/verification/all.json`。主代理仍需完整案例整合、hosting同步/构建、manifest和secret配置、两次环境部署、官方插件实际调用、云端任务创建与自然定时验收。

参考：Sites官方插件 `references/site-mcp-server.md`（2026-07-28 discovery/list/call及注入身份）；[JSON-RPC 2.0](https://www.jsonrpc.org/specification)（错误码、ID、notification）；[Cloudflare bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/)（cloudflare:workers env）；[Workers最佳实践](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/)（流读取与错误处理）。
