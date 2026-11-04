# v13 已接线 API 安全复核

复核日期：2026-10-11；初次源码收尾核对时间：08:31:51 UTC（香港16:31）；SR-01 修复复核时间：08:40:02 UTC（香港16:40）。范围：已接入 exams / transfer / diagnostic/skip 的共享 `handlePlatform`、认证模块、考试模块与追加表约束。本报告的创建和更新均未修改源码或测试文件，没有重复全量测试。

结论：本次范围内未发现新的 P0/P1 登录 CSRF、角色提升、未交卷正确答案泄露或跨用户访问缺陷。初次发现的 P2 权限一致性问题 SR-01 已由 Descartes 修复并经针对性主 API 复核关闭，本报告没有待修发现。同账号邮箱登录仍不能继承 Sites 邮箱白名单权限，修复没有恢复旧角色提升漏洞。

## SR-01：P2，合法绑定的 Sites 教研身份被题库拒绝

**状态：已修复，针对性复核通过，已关闭（2026-10-11 08:40:02 UTC）。源码修复由 Descartes 完成；账号复核代理仅更新本报告。**

原触发条件：账号最初通过邮箱注册，原 `users.auth_provider='local'`；显式验证现有密码并绑定一个尚未占用的 Sites subject；该 Sites 身份的可信邮箱位于服务端 `ADMIN_EMAILS` / `TEACHER_EMAILS`。账号没有额外配置用户 ID 白名单。

修复前在本地内存数据库通过已接线的主 API 复现：

1. `POST /auth/register` 创建邮箱账号，`consent:true`。
2. 在原邮箱会话中带正确密码、CSRF及合成可信 Sites 身份头调用 `POST /auth/bind/chatgpt`：200。
3. 使用新的 Sites 客户端调用 `GET /session`：200，`authMode:'sites'`、`authMethod:'chatgpt'`、`user.role:'admin'`；数据库原用户行仍为 `auth_provider:'local'`。
4. `GET /admin/overview`：200；同一 cookie / Sites 身份下 `GET /admin/questions`：403，错误为 `STAFF_REQUIRED`。

原根因（以下考试模块行号属于修复前快照）：`platform/auth-v13.mjs:70` 的 `publicUser` 按本次匹配的可信 Sites 身份授予邮箱白名单角色；`platform/exams.mjs:34` 的 `trustedRole` 先要求原用户行 `auth_provider='sites'`，随后 `platform/exams.mjs:39` 的 `requireStaff` 同时要求该数据库判定和本次 actor 通过。因此即使当前身份已验证为合法 Sites 管理员，也因保留原用户行而被拒绝。主 API 的其他管理员接口使用当前 actor，所以出现同一会话不同结果。

原影响：邮箱创建后合法绑定的 Sites 教研账号无法进入题库审核/发布流程。此问题导致授权不足，不构成越权。

修复实现：`platform/exams.mjs:30` 的 `trustedRole` 改为读取本人 `auth_identities` 中已验证的 Sites subject/label，并校验 subject 与验证时间；`platform/exams.mjs:44` 的 `requireStaff` 继续要求配置授权与本次 `actor.role` 同时满足。原用户行 provider/显示邮箱不再决定 Sites 邮件角色。历史审核批准的角色复核也使用同一身份表判定。主 API 没有为此修改认证边界。

### 修复后的针对性复核

独立 Node 24 stdin 脚本通过完整 `handlePlatform` 运行，使用 `AUTH_MODE=sites` 和独立内存 SQLite；只配置 Sites 邮箱白名单，不配置用户 ID 白名单。创建一个合成管理员、两位合成教师，均先邮箱注册再验证密码绑定新的 Sites subject。

| 路径 | 已取得结果 |
| --- | --- |
| 绑定后以 Sites 登录 | 三个账号均保留原 user_id 和 `users.auth_provider:'local'`；`authMethod:'chatgpt'`；管理员/教师角色正确；`GET /admin/questions` 均200 |
| Sites 管理员编辑与发布 | 管理员编辑200；两位独立教师审核各200；管理员发布200；公开目录出现该内存合成题目 |
| Sites 教师发布限制 | 两位教师即使已审核，发布请求仍403 |
| 同账号以邮箱密码登录 | user_id 与对应 Sites 登录一致；即使每次请求携带同一自动 Sites 头，仍保持 `authMethod:'email'`、`role:'student'` |
| 邮箱登录管理权限限制 | 每个账号的 GET、PUT、review、publish、unpublish、resolve 均403，共18次拒绝；没有继承 Sites 邮箱白名单角色 |

另外只选取现有考试测试中的两项执行，结果2/2通过：

```sh
node --test --test-name-pattern='SR-01 email-first binding|password login to a bound Sites record' tests/platform-exams.test.mjs
```

选中测试为 `SR-01 email-first binding supports verified Sites staff reviews and revocation through the real API` 和 `password login to a bound Sites record cannot inherit Sites-email staff grants`。没有重跑全部29项考试测试、19项认证测试或仓库全量验证。

针对性复核的源码 SHA-256：

```text
platform/api.mjs                   bf933112328e0e8db01be7bb9d3c48539966b91345556aa6e4c46c1a5c20952c
platform/auth-v13.mjs              c5b9c70593b6e8929bc60a37c55eea6ed1e5989183084e1ccc7d482e408ce5ff
platform/exams.mjs                 93d6faa63a5d017ad8df6a4afdc9ac21e871da6a3b4f48caff9fedc72bf761e2
tests/platform-exams.test.mjs       f1e5dd75136cd06c1507c6feee2b82d5dc90cafb66d25bec05312033368df209
```

SR-01 已关闭，无新增主 API 修复需求；公开部署验收仍按主代理打包流程进行。

## 初次已确认的边界（保留当次证据）

| 项目 | 关键证据 | 针对性结果 |
| --- | --- | --- |
| 登录 CSRF | `platform/api.mjs:65` 同源检查在所有修改路由入口执行；`platform/auth-v13.mjs:264` 对已有有效会话再次校验 CSRF | 已登录请求缺 Origin、跨 Origin、`Sec-Fetch-Site:cross-site`、缺 CSRF、错 CSRF均403，原 cookie 未改变；匿名 `text/plain` 登录415 |
| 旧 Sites 行的邮箱登录提权 | `platform/exams.mjs:39` 同时约束配置角色和本次 actor；邮箱登录的 actor 为 student | 原 Sites 账号绑定邮箱后，通过邮箱密码登录；在 `ADMIN_EMAILS` 包含原 Sites 邮箱的情况下，题库 GET、PUT、review、publish、unpublish、resolve 六种管理请求均403 |
| 普通学生与教师权限 | `platform/api.mjs:351` 构造服务端 actor；`platform/exams.mjs:393` 区分教研读/审与管理员写/发布 | 学生读取题库后台403；用户 ID 明确授予的教师发布题目403；合成管理员及两位独立合成教师可通过真实接口编辑、双审和发布内存题目 |
| 未交卷正确答案导出 | `platform/api.mjs:381` 显式选择本人 attempts 的作答/结果字段，不读取 `snapshot_json`；`platform/exams.sql:59` 约束未交卷 `result_json IS NULL` | 本人 `in_progress` 记录可导出用户作答，`result:null`；隐藏答案解析标记未出现在导出或试卷响应中。交卷后该解析才出现在 result 导出中 |
| 试卷读取 | `platform/exams.mjs:104` 的题目白名单与 `attemptJSON` 交卷状态分支 | 未交卷 questions 无 `answer` / `explanation`，不返回结果；来源与题干为允许公开字段 |
| 跨用户试卷读写/提交/申诉 | `platform/exams.mjs:118` 以 `id AND user_id` 查询，主 API 的 actor 来自当前会话 | Bob 对 Alice 的 attempt GET、PUT、submit、appeal 全部404；未造成交卷或保存副作用 |
| 历史、申诉与导出所有权 | 查询固定使用当前 actor/userId | Bob 的历史、申诉与导出不包含 Alice 试卷；`GET /export?userId=Alice` 仍导出 Bob 的记录 |
| transfer 与 skip 所有权 | `platform/api.mjs:353` / `:354` 仅传会话 userId；`platform/transfer.mjs:7` 查本人 enrollment，`:10` 拒绝额外字段 | Bob GET transfer 加 Alice 的 userId 参数仍返回自己的空记录；POST transfer / skip 自报 userId 返回422；Bob 的合法 skip 不改 Alice 的状态；Bob 导出不含 Alice 私有迁移答案 |
| 认证敏感字段导出 | 用户展示对象和显式选择列 | 导出不含 `password_hash`、`token_hash`、`csrf_token`、`csrfToken`、`snapshot_json` |

`GET /exams/samples` 有意返回独立教学样例的答案与解析；该入口不提供正式试卷题目，也不把样例记录计入职业能力评分，因此不列为未交卷正式答案泄露。

## 证据方法与范围

运行用户指定的 Node 24（v24.19.0），使用 `openLocalDatabase(':memory:')` 加载当前基础表、追加迁移与种子。运行两个一次性 stdin 脚本：第一个对上述主 API 边界执行断言；第二个专门复现 SR-01。两个脚本均退出0，未执行原19项认证套件或仓库全检，未写入持久化数据库。

测试中所有账号、可信 Sites 头、员工白名单、题目修订及双审记录均为独立内存数据库中的合成夹具，不连接真实用户、密钥或公开网站。验证入口为完整 `handlePlatform`，不是仅直接调用考试处理器。结果证明当前共享处理器在 `AUTH_MODE=sites` 下的行为；托管 dispatch 的头清除及禁止 Worker 绕过仍由主代理按部署接线验收。

初次源码收尾 SHA-256（修复前快照）：

```text
platform/api.mjs       bf933112328e0e8db01be7bb9d3c48539966b91345556aa6e4c46c1a5c20952c
platform/auth-v13.mjs  c5b9c70593b6e8929bc60a37c55eea6ed1e5989183084e1ccc7d482e408ce5ff
platform/exams.mjs     4eafc3eca80d195c27e606a22b9a1d1f68d74257e1ade915e6a135ddc4f5f2a5
platform/transfer.mjs  88a5b10fc9a74eb3300a1626d888ddfbaee718e430c181f681ba91d4e35763fe
platform/exams.sql     2c3cf9a3ef79189c1d2f4629379a42c8fc217d1ab4346ab8565e1a36dc028e0f
```

初次复核期间考试模块由其负责人继续编辑，第一组请求运行时其摘要为 `2353648b26c73fb04b2089eaf7fa2aa24cd11b81b81ac471d14af79e57e0cb2a`；当次收尾重新读取了角色门槛、答案裁剪、所有权查询及申诉代码，确认当时 SR-01 条件仍存在。该历史来源保留；当前修复状态及新快照以上述修复复核为准。
